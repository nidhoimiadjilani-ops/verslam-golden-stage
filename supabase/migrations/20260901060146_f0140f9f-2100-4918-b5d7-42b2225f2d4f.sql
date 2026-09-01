-- =========================================================
-- 1. PREMIUM POST BODY (server-side gating)
-- =========================================================
CREATE TABLE IF NOT EXISTS public.post_premium_body (
  post_id uuid PRIMARY KEY REFERENCES public.posts(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.post_premium_body TO authenticated;
GRANT ALL ON public.post_premium_body TO service_role;
ALTER TABLE public.post_premium_body ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_post_access(_post_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.posts p
    WHERE p.id = _post_id
      AND (
        p.premium = false
        OR p.price_eur = 0
        OR p.author_id = auth.uid()
        OR app_private.has_role(auth.uid(), 'admin'::public.app_role)
        OR EXISTS (SELECT 1 FROM public.post_unlocks u WHERE u.post_id = p.id AND u.user_id = auth.uid())
      )
  )
$$;
REVOKE EXECUTE ON FUNCTION public.has_post_access(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_post_access(uuid) TO authenticated;

DROP POLICY IF EXISTS premium_body_entitled_read ON public.post_premium_body;
CREATE POLICY premium_body_entitled_read ON public.post_premium_body
  FOR SELECT TO authenticated USING (public.has_post_access(post_id));

-- Move full text of paid posts out of the publicly readable column.
CREATE OR REPLACE FUNCTION public.split_premium_body()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  full_text text;
  preview text;
  cut int;
BEGIN
  IF NEW.premium IS TRUE AND NEW.price_eur > 0 AND NEW.content IS NOT NULL AND length(NEW.content) > 0 THEN
    full_text := NEW.content;
    cut := position(E'\n\n' in full_text);
    IF cut > 0 THEN
      preview := left(full_text, cut - 1);
    ELSE
      preview := left(full_text, 220);
    END IF;
    INSERT INTO public.post_premium_body (post_id, body)
      VALUES (NEW.id, full_text)
      ON CONFLICT (post_id) DO UPDATE SET body = EXCLUDED.body, updated_at = now();
    NEW.content := preview;
  ELSIF (NEW.premium IS NOT TRUE OR NEW.price_eur = 0) THEN
    DELETE FROM public.post_premium_body WHERE post_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS posts_split_premium_body ON public.posts;
CREATE TRIGGER posts_split_premium_body
  BEFORE INSERT OR UPDATE OF content, premium, price_eur ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.split_premium_body();

-- Backfill existing paid posts.
DO $$
DECLARE r record; cut int; BEGIN
  FOR r IN SELECT id, content, price_eur FROM public.posts WHERE premium AND price_eur > 0 AND content IS NOT NULL LOOP
    IF NOT EXISTS (SELECT 1 FROM public.post_premium_body b WHERE b.post_id = r.id) THEN
      INSERT INTO public.post_premium_body (post_id, body) VALUES (r.id, r.content);
      cut := position(E'\n\n' in r.content);
      UPDATE public.posts SET content = CASE WHEN cut > 0 THEN left(r.content, cut - 1) ELSE left(r.content, 220) END WHERE id = r.id;
    END IF;
  END LOOP;
END $$;

-- Entitlements are never written directly by clients.
REVOKE INSERT, UPDATE, DELETE ON public.post_unlocks FROM authenticated, anon;

-- =========================================================
-- 2. PAYMENTS: amounts computed by the database
-- =========================================================
DO $$
DECLARE p record; BEGIN
  FOR p IN SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename='payments' LOOP
    EXECUTE format('DROP POLICY %I ON public.payments', p.policyname);
  END LOOP;
END $$;

REVOKE INSERT, UPDATE, DELETE ON public.payments FROM authenticated, anon;
GRANT SELECT ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY payments_read_own ON public.payments
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR app_private.has_role(auth.uid(), 'admin'::public.app_role));

-- Server-side price resolution for every purchasable kind.
CREATE OR REPLACE FUNCTION public.resolve_price(_kind text, _target_id uuid, _qty int)
RETURNS numeric LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE unit numeric;
BEGIN
  IF _qty IS NULL OR _qty < 1 OR _qty > 20 THEN RAISE EXCEPTION 'Quantité invalide'; END IF;
  IF _kind = 'post' THEN
    SELECT price_eur INTO unit FROM public.posts WHERE id = _target_id AND premium;
  ELSIF _kind = 'ticket' THEN
    SELECT price_eur INTO unit FROM public.ticket_types WHERE id = _target_id;
  ELSIF _kind = 'album' THEN
    SELECT price_eur INTO unit FROM public.albums WHERE id = _target_id;
  ELSIF _kind = 'book' THEN
    SELECT price_eur INTO unit FROM public.books WHERE id = _target_id;
  ELSIF _kind = 'premium_artist' THEN
    unit := 10;
  ELSIF _kind = 'premium_fan' THEN
    unit := 5;
  ELSE
    RAISE EXCEPTION 'Type d''achat inconnu';
  END IF;
  IF unit IS NULL THEN RAISE EXCEPTION 'Article introuvable'; END IF;
  RETURN round(unit * _qty, 2);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.resolve_price(text, uuid, int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.resolve_price(text, uuid, int) TO authenticated;

-- Step 1: open a payment. The client never supplies the amount.
CREATE OR REPLACE FUNCTION public.checkout_start(
  _kind text, _target_id uuid, _qty int DEFAULT 1,
  _provider text DEFAULT 'card', _currency text DEFAULT 'EUR'
) RETURNS TABLE (payment_id uuid, amount_eur numeric)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); amt numeric; pid uuid;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
  amt := public.resolve_price(_kind, _target_id, _qty);
  INSERT INTO public.payments (user_id, kind, target_id, provider, currency, amount_eur, status, metadata)
  VALUES (uid, _kind, _target_id, coalesce(_provider,'card'), coalesce(_currency,'EUR'), amt, 'pending',
          jsonb_build_object('qty', _qty))
  RETURNING id INTO pid;
  RETURN QUERY SELECT pid, amt;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.checkout_start(text, uuid, int, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.checkout_start(text, uuid, int, text, text) TO authenticated;

-- Step 2: confirm and grant entitlements. Idempotent.
CREATE OR REPLACE FUNCTION public.checkout_confirm(_payment_id uuid, _provider_ref text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  pay public.payments%ROWTYPE;
  qty int;
  evt uuid;
  unit numeric;
  sold int;
  cap int;
  i int;
  codes text[] := '{}';
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
  SELECT * INTO pay FROM public.payments WHERE id = _payment_id AND user_id = uid FOR UPDATE;
  IF pay.id IS NULL THEN RAISE EXCEPTION 'Paiement introuvable'; END IF;

  IF pay.status <> 'paid' THEN
    UPDATE public.payments
      SET status = 'paid', provider_ref = coalesce(_provider_ref, provider_ref), updated_at = now()
      WHERE id = pay.id;
  END IF;

  qty := coalesce((pay.metadata->>'qty')::int, 1);

  IF pay.kind = 'post' THEN
    INSERT INTO public.post_unlocks (post_id, user_id) VALUES (pay.target_id, uid)
      ON CONFLICT DO NOTHING;
    RETURN jsonb_build_object('kind','post','post_id',pay.target_id);

  ELSIF pay.kind = 'ticket' THEN
    SELECT event_id, price_eur, quota INTO evt, unit, cap
      FROM public.ticket_types WHERE id = pay.target_id;
    IF evt IS NULL THEN RAISE EXCEPTION 'Catégorie de billet introuvable'; END IF;
    IF pay.amount_eur < round(unit * qty, 2) THEN RAISE EXCEPTION 'Montant insuffisant'; END IF;
    IF EXISTS (SELECT 1 FROM public.tickets WHERE payment_id = pay.id) THEN
      SELECT array_agg(code) INTO codes FROM public.tickets WHERE payment_id = pay.id;
      RETURN jsonb_build_object('kind','ticket','event_id',evt,'codes',to_jsonb(codes));
    END IF;
    SELECT count(*) INTO sold FROM public.tickets
      WHERE ticket_type_id = pay.target_id AND status IN ('valid','used');
    IF sold + qty > cap THEN RAISE EXCEPTION 'Quota de billets épuisé'; END IF;
    FOR i IN 1..qty LOOP
      INSERT INTO public.tickets (event_id, ticket_type_id, buyer_id, status, amount_eur, payment_id)
      VALUES (evt, pay.target_id, uid, 'valid', unit, pay.id);
    END LOOP;
    SELECT array_agg(code) INTO codes FROM public.tickets WHERE payment_id = pay.id;
    RETURN jsonb_build_object('kind','ticket','event_id',evt,'codes',to_jsonb(codes));

  ELSIF pay.kind = 'premium_artist' THEN
    UPDATE public.profiles SET is_premium_artist = true,
      premium_artist_since = coalesce(premium_artist_since, now()) WHERE id = uid;
    RETURN jsonb_build_object('kind','premium_artist');

  ELSIF pay.kind = 'premium_fan' THEN
    UPDATE public.profiles SET is_premium_fan = true,
      premium_fan_since = coalesce(premium_fan_since, now()) WHERE id = uid;
    RETURN jsonb_build_object('kind','premium_fan');

  ELSIF pay.kind = 'book' THEN
    INSERT INTO public.book_purchases (book_id, user_id) VALUES (pay.target_id, uid)
      ON CONFLICT DO NOTHING;
    RETURN jsonb_build_object('kind','book','book_id',pay.target_id);
  END IF;

  RETURN jsonb_build_object('kind', pay.kind);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.checkout_confirm(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.checkout_confirm(uuid, text) TO authenticated;

-- =========================================================
-- 3. TICKETS: no self-issued free tickets
-- =========================================================
DROP POLICY IF EXISTS "buyer creates own ticket" ON public.tickets;
REVOKE INSERT ON public.tickets FROM authenticated, anon;

CREATE OR REPLACE FUNCTION public.enforce_ticket_price()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE official numeric; paid_ok boolean;
BEGIN
  SELECT price_eur INTO official FROM public.ticket_types WHERE id = NEW.ticket_type_id;
  IF official IS NULL THEN RAISE EXCEPTION 'Catégorie de billet requise'; END IF;
  IF NEW.amount_eur IS DISTINCT FROM official THEN
    RAISE EXCEPTION 'Prix du billet non conforme au tarif officiel';
  END IF;
  IF official > 0 THEN
    SELECT EXISTS (SELECT 1 FROM public.payments p
      WHERE p.id = NEW.payment_id AND p.status = 'paid' AND p.user_id = NEW.buyer_id)
      INTO paid_ok;
    IF NOT paid_ok THEN RAISE EXCEPTION 'Paiement validé requis pour ce billet'; END IF;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS tickets_price_guard ON public.tickets;
CREATE TRIGGER tickets_price_guard BEFORE INSERT ON public.tickets
  FOR EACH ROW EXECUTE FUNCTION public.enforce_ticket_price();

DROP POLICY IF EXISTS "organizer validates tickets" ON public.tickets;
CREATE POLICY "organizer validates tickets" ON public.tickets
  FOR UPDATE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.author_id = auth.uid())
    OR app_private.has_role(auth.uid(),'admin'::public.app_role)
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.author_id = auth.uid())
    OR app_private.has_role(auth.uid(),'admin'::public.app_role)
  );

CREATE OR REPLACE FUNCTION public.guard_ticket_update()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.amount_eur IS DISTINCT FROM OLD.amount_eur
     OR NEW.buyer_id IS DISTINCT FROM OLD.buyer_id
     OR NEW.event_id IS DISTINCT FROM OLD.event_id
     OR NEW.ticket_type_id IS DISTINCT FROM OLD.ticket_type_id
     OR NEW.payment_id IS DISTINCT FROM OLD.payment_id THEN
    RAISE EXCEPTION 'Modification interdite sur un billet émis';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS tickets_update_guard ON public.tickets;
CREATE TRIGGER tickets_update_guard BEFORE UPDATE ON public.tickets
  FOR EACH ROW EXECUTE FUNCTION public.guard_ticket_update();

DROP TRIGGER IF EXISTS post_premium_body_updated_at ON public.post_premium_body;
CREATE TRIGGER post_premium_body_updated_at BEFORE UPDATE ON public.post_premium_body
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();