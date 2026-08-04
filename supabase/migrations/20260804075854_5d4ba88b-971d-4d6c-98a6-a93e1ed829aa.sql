-- =========================================================
-- 1. Remove wave-1 KartaPay artifacts
-- =========================================================
DROP TABLE IF EXISTS public.kartapay_payments CASCADE;
DROP TABLE IF EXISTS public.kartapay_config CASCADE;

-- =========================================================
-- 2. Profile type + 7-day trial
-- =========================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS profile_type text
    CHECK (profile_type IN ('slameur','chanteur','fan')),
  ADD COLUMN IF NOT EXISTS onboarded boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS trial_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS trial_ends_at timestamptz;

CREATE OR REPLACE FUNCTION public.complete_onboarding(_profile_type text)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _row public.profiles;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF _profile_type NOT IN ('slameur','chanteur','fan') THEN
    RAISE EXCEPTION 'invalid profile type';
  END IF;

  SELECT * INTO _row FROM public.profiles WHERE id = _uid;
  IF _row.onboarded THEN
    RETURN _row;
  END IF;

  UPDATE public.profiles
     SET profile_type = _profile_type,
         onboarded = true,
         trial_started_at = now(),
         trial_ends_at = now() + interval '7 days'
   WHERE id = _uid
   RETURNING * INTO _row;

  DELETE FROM public.user_roles
   WHERE user_id = _uid AND role <> 'admin';

  INSERT INTO public.user_roles (user_id, role)
  VALUES (_uid, CASE WHEN _profile_type = 'fan' THEN 'fan'::public.app_role
                     ELSE 'artist'::public.app_role END)
  ON CONFLICT DO NOTHING;

  RETURN _row;
END $$;

REVOKE ALL ON FUNCTION public.complete_onboarding(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_onboarding(text) TO authenticated;

-- New signups no longer get an implicit role: onboarding assigns it.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _username text;
  _display text;
  _type text;
BEGIN
  _username := COALESCE(NEW.raw_user_meta_data->>'username',
                        NEW.raw_user_meta_data->>'name',
                        split_part(NEW.email,'@',1));
  _display  := COALESCE(NEW.raw_user_meta_data->>'display_name',
                        NEW.raw_user_meta_data->>'full_name', _username);
  _type := NULLIF(NEW.raw_user_meta_data->>'profile_type','');
  IF _type NOT IN ('slameur','chanteur','fan') THEN _type := NULL; END IF;

  INSERT INTO public.profiles (id, username, display_name, avatar_url,
                               profile_type, onboarded, trial_started_at, trial_ends_at)
  VALUES (NEW.id, _username, _display,
          COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture'),
          _type, _type IS NOT NULL,
          CASE WHEN _type IS NOT NULL THEN now() END,
          CASE WHEN _type IS NOT NULL THEN now() + interval '7 days' END)
  ON CONFLICT (id) DO NOTHING;

  IF _type IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, CASE WHEN _type = 'fan' THEN 'fan'::public.app_role
                         ELSE 'artist'::public.app_role END)
    ON CONFLICT DO NOTHING;
  END IF;

  IF lower(NEW.email) IN ('nidhoimiadjilani@gmail.com','verslam11@gmail.com') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin')
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END $$;

-- =========================================================
-- 3. Realtime private messaging
-- =========================================================
CREATE TABLE IF NOT EXISTS public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_b uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  last_message_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (user_a < user_b),
  UNIQUE (user_a, user_b)
);
GRANT SELECT, INSERT, UPDATE ON public.conversations TO authenticated;
GRANT ALL ON public.conversations TO service_role;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "participants read conversations" ON public.conversations
  FOR SELECT TO authenticated USING (auth.uid() IN (user_a, user_b));
CREATE POLICY "participants create conversations" ON public.conversations
  FOR INSERT TO authenticated WITH CHECK (auth.uid() IN (user_a, user_b));
CREATE POLICY "participants touch conversations" ON public.conversations
  FOR UPDATE TO authenticated USING (auth.uid() IN (user_a, user_b))
  WITH CHECK (auth.uid() IN (user_a, user_b));

CREATE TRIGGER conversations_updated_at BEFORE UPDATE ON public.conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS messages_conversation_idx ON public.messages(conversation_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "participants read messages" ON public.messages
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.conversations c
             WHERE c.id = conversation_id AND auth.uid() IN (c.user_a, c.user_b))
  );
CREATE POLICY "participants send messages" ON public.messages
  FOR INSERT TO authenticated WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.conversations c
                 WHERE c.id = conversation_id AND auth.uid() IN (c.user_a, c.user_b))
  );
CREATE POLICY "recipient marks read" ON public.messages
  FOR UPDATE TO authenticated USING (
    sender_id <> auth.uid()
    AND EXISTS (SELECT 1 FROM public.conversations c
                 WHERE c.id = conversation_id AND auth.uid() IN (c.user_a, c.user_b))
  ) WITH CHECK (true);

ALTER TABLE public.messages REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;

-- =========================================================
-- 4. Ticketing
-- =========================================================
CREATE TABLE IF NOT EXISTS public.ticket_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  price_eur numeric NOT NULL DEFAULT 0 CHECK (price_eur >= 0),
  quota integer NOT NULL DEFAULT 100 CHECK (quota >= 0),
  sales_start timestamptz,
  sales_end timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ticket_types TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.ticket_types TO authenticated;
GRANT ALL ON public.ticket_types TO service_role;
ALTER TABLE public.ticket_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ticket types are public" ON public.ticket_types
  FOR SELECT USING (true);
CREATE POLICY "organizer manages ticket types" ON public.ticket_types
  FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.author_id = auth.uid())
    OR app_private.has_role(auth.uid(),'admin')
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.author_id = auth.uid())
    OR app_private.has_role(auth.uid(),'admin')
  );

CREATE TRIGGER ticket_types_updated_at BEFORE UPDATE ON public.ticket_types
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  ticket_type_id uuid REFERENCES public.ticket_types(id) ON DELETE SET NULL,
  buyer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  holder_name text,
  code text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(12),'hex'),
  status text NOT NULL DEFAULT 'valid'
    CHECK (status IN ('pending','valid','used','refunded','transferred','cancelled')),
  amount_eur numeric NOT NULL DEFAULT 0,
  payment_id uuid,
  used_at timestamptz,
  validated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS tickets_event_idx ON public.tickets(event_id);
CREATE INDEX IF NOT EXISTS tickets_buyer_idx ON public.tickets(buyer_id);
GRANT SELECT, INSERT, UPDATE ON public.tickets TO authenticated;
GRANT ALL ON public.tickets TO service_role;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "buyer or organizer reads tickets" ON public.tickets
  FOR SELECT TO authenticated USING (
    buyer_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.author_id = auth.uid())
    OR app_private.has_role(auth.uid(),'admin')
  );
CREATE POLICY "buyer creates own ticket" ON public.tickets
  FOR INSERT TO authenticated WITH CHECK (buyer_id = auth.uid());
CREATE POLICY "organizer validates tickets" ON public.tickets
  FOR UPDATE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.author_id = auth.uid())
    OR app_private.has_role(auth.uid(),'admin')
  ) WITH CHECK (true);

CREATE TRIGGER tickets_updated_at BEFORE UPDATE ON public.tickets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========================================================
-- 5. Books (PDF) and watermark-protected downloads
-- =========================================================
CREATE TABLE IF NOT EXISTS public.books (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  file_path text NOT NULL,
  cover_path text,
  price_eur numeric NOT NULL DEFAULT 0 CHECK (price_eur >= 0),
  max_downloads integer NOT NULL DEFAULT 5 CHECK (max_downloads > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.books TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.books TO authenticated;
GRANT ALL ON public.books TO service_role;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;

CREATE POLICY "books catalog is public" ON public.books FOR SELECT USING (true);
CREATE POLICY "owner manages books" ON public.books
  FOR ALL TO authenticated
  USING (owner_id = auth.uid() OR app_private.has_role(auth.uid(),'admin'))
  WITH CHECK (owner_id = auth.uid() OR app_private.has_role(auth.uid(),'admin'));

CREATE TRIGGER books_updated_at BEFORE UPDATE ON public.books
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.book_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  buyer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount_eur numeric NOT NULL DEFAULT 0,
  downloads_used integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (book_id, buyer_id)
);
GRANT SELECT ON public.book_purchases TO authenticated;
GRANT ALL ON public.book_purchases TO service_role;
ALTER TABLE public.book_purchases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "buyer reads own purchases" ON public.book_purchases
  FOR SELECT TO authenticated
  USING (buyer_id = auth.uid() OR app_private.has_role(auth.uid(),'admin'));

CREATE TABLE IF NOT EXISTS public.book_downloads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  buyer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ip text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.book_downloads TO authenticated;
GRANT ALL ON public.book_downloads TO service_role;
ALTER TABLE public.book_downloads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "buyer reads own download log" ON public.book_downloads
  FOR SELECT TO authenticated
  USING (buyer_id = auth.uid() OR app_private.has_role(auth.uid(),'admin'));

-- =========================================================
-- 6. Unified payments ledger
-- =========================================================
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  provider text NOT NULL DEFAULT 'stripe' CHECK (provider IN ('stripe','paypal')),
  provider_ref text,
  kind text NOT NULL CHECK (kind IN ('subscription','ticket','post','album','book','fanclub')),
  target_id text,
  amount_eur numeric NOT NULL CHECK (amount_eur >= 0),
  currency text NOT NULL DEFAULT 'EUR',
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','paid','failed','refunded','cancelled')),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS payments_provider_ref_idx
  ON public.payments(provider, provider_ref) WHERE provider_ref IS NOT NULL;
GRANT SELECT ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user reads own payments" ON public.payments
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR app_private.has_role(auth.uid(),'admin'));

CREATE TRIGGER payments_updated_at BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();