
-- 1) Annuaire des profils sans données financières
DROP POLICY IF EXISTS profiles_select_directory ON public.profiles;

CREATE OR REPLACE VIEW public.directory_profiles AS
SELECT id, username, display_name, bio, avatar_emoji, avatar_url,
       profile_type, is_premium_artist, is_premium_fan, created_at
FROM public.profiles;

GRANT SELECT ON public.directory_profiles TO authenticated;
GRANT SELECT ON public.directory_profiles TO service_role;

-- 2) resolve_price : usage interne uniquement (appelé par checkout_start)
REVOKE EXECUTE ON FUNCTION public.resolve_price(text, uuid, integer) FROM authenticated, anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_price(text, uuid, integer) TO service_role;

-- 3) checkout_start / checkout_confirm : identifiant passé par le serveur, exécution réservée au rôle service
DROP FUNCTION public.checkout_start(text, uuid, integer, text, text);
DROP FUNCTION public.checkout_confirm(uuid, text);

CREATE OR REPLACE FUNCTION public.checkout_start(_user_id uuid, _kind text, _target_id uuid, _qty integer DEFAULT 1, _provider text DEFAULT 'card'::text, _currency text DEFAULT 'EUR'::text)
RETURNS TABLE(payment_id uuid, amount_eur numeric)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE amt numeric; pid uuid;
BEGIN
  IF _user_id IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
  amt := public.resolve_price(_kind, _target_id, _qty);
  INSERT INTO public.payments (user_id, kind, target_id, provider, currency, amount_eur, status, metadata)
  VALUES (_user_id, _kind, _target_id, coalesce(_provider,'card'), coalesce(_currency,'EUR'), amt, 'pending',
          jsonb_build_object('qty', _qty))
  RETURNING id INTO pid;
  RETURN QUERY SELECT pid, amt;
END;
$function$;

CREATE OR REPLACE FUNCTION public.checkout_confirm(_user_id uuid, _payment_id uuid, _provider_ref text DEFAULT NULL::text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  pay public.payments%ROWTYPE;
  qty int;
  evt uuid;
  unit numeric;
  sold int;
  cap int;
  i int;
  codes text[] := '{}';
BEGIN
  IF _user_id IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
  SELECT * INTO pay FROM public.payments WHERE id = _payment_id AND user_id = _user_id FOR UPDATE;
  IF pay.id IS NULL THEN RAISE EXCEPTION 'Paiement introuvable'; END IF;

  IF pay.status <> 'paid' THEN
    UPDATE public.payments
      SET status = 'paid', provider_ref = coalesce(_provider_ref, provider_ref), updated_at = now()
      WHERE id = pay.id;
  END IF;

  qty := coalesce((pay.metadata->>'qty')::int, 1);

  IF pay.kind = 'post' THEN
    INSERT INTO public.post_unlocks (post_id, user_id) VALUES (pay.target_id, _user_id)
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
      VALUES (evt, pay.target_id, _user_id, 'valid', unit, pay.id);
    END LOOP;
    SELECT array_agg(code) INTO codes FROM public.tickets WHERE payment_id = pay.id;
    RETURN jsonb_build_object('kind','ticket','event_id',evt,'codes',to_jsonb(codes));

  ELSIF pay.kind = 'premium_artist' THEN
    UPDATE public.profiles SET is_premium_artist = true,
      premium_artist_since = coalesce(premium_artist_since, now()) WHERE id = _user_id;
    RETURN jsonb_build_object('kind','premium_artist');

  ELSIF pay.kind = 'premium_fan' THEN
    UPDATE public.profiles SET is_premium_fan = true,
      premium_fan_since = coalesce(premium_fan_since, now()) WHERE id = _user_id;
    RETURN jsonb_build_object('kind','premium_fan');

  ELSIF pay.kind = 'book' THEN
    INSERT INTO public.book_purchases (book_id, user_id) VALUES (pay.target_id, _user_id)
      ON CONFLICT DO NOTHING;
    RETURN jsonb_build_object('kind','book','book_id',pay.target_id);
  END IF;

  RETURN jsonb_build_object('kind', pay.kind);
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.checkout_start(uuid, text, uuid, integer, text, text) FROM authenticated, anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.checkout_confirm(uuid, uuid, text) FROM authenticated, anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.checkout_start(uuid, text, uuid, integer, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.checkout_confirm(uuid, uuid, text) TO service_role;

-- 4) has_post_access : la logique privilégiée part dans le schéma privé,
--    le point d'entrée public devient SECURITY INVOKER (simple relais)
CREATE OR REPLACE FUNCTION app_private.has_post_access(_post_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
$function$;

REVOKE EXECUTE ON FUNCTION app_private.has_post_access(uuid) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION app_private.has_post_access(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.has_post_access(_post_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY INVOKER
SET search_path TO 'public'
AS $function$
  SELECT app_private.has_post_access(_post_id)
$function$;
