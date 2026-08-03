-- =========================================================
-- KartaPay configuration (admin only, single row)
-- =========================================================
CREATE TABLE public.kartapay_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id text NOT NULL DEFAULT '',
  merchant_name text NOT NULL DEFAULT '',
  token_url text NOT NULL DEFAULT '',
  client_id text NOT NULL DEFAULT '',
  client_secret text NOT NULL DEFAULT '',
  grant_type text NOT NULL DEFAULT 'client_credentials',
  api_base_url text NOT NULL DEFAULT '',
  webhook_url text NOT NULL DEFAULT '',
  webhook_secret text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.kartapay_config TO service_role;
ALTER TABLE public.kartapay_config ENABLE ROW LEVEL SECURITY;
-- No SELECT/INSERT/UPDATE grants to anon/authenticated on purpose:
-- secrets are only ever read by trusted server code (service role).

-- =========================================================
-- KartaPay payments
-- =========================================================
CREATE TABLE public.kartapay_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reference text NOT NULL UNIQUE,
  provider_payment_id text,
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  currency text NOT NULL DEFAULT 'EUR',
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','processing','succeeded','failed','cancelled','refunded')),
  customer_email text,
  checkout_url text,
  raw_response jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.kartapay_payments TO authenticated;
GRANT ALL ON public.kartapay_payments TO service_role;
ALTER TABLE public.kartapay_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own payments readable"
  ON public.kartapay_payments FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR app_private.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "own payments insertable"
  ON public.kartapay_payments FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "admins update payments"
  ON public.kartapay_payments FOR UPDATE TO authenticated
  USING (app_private.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (app_private.has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX kartapay_payments_user_idx ON public.kartapay_payments (user_id, created_at DESC);

-- =========================================================
-- Moderation audit log
-- =========================================================
CREATE TABLE public.moderation_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_label text NOT NULL DEFAULT '',
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text NOT NULL,
  target_label text,
  reason text,
  previous_status text,
  new_status text,
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.moderation_audit_log TO authenticated;
GRANT ALL ON public.moderation_audit_log TO service_role;
ALTER TABLE public.moderation_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admins read audit log"
  ON public.moderation_audit_log FOR SELECT TO authenticated
  USING (app_private.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "admins write audit log"
  ON public.moderation_audit_log FOR INSERT TO authenticated
  WITH CHECK (app_private.has_role(auth.uid(), 'admin'::app_role) AND actor_id = auth.uid());

CREATE INDEX moderation_audit_log_created_idx ON public.moderation_audit_log (created_at DESC);

-- =========================================================
-- updated_at triggers
-- =========================================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER kartapay_config_updated_at
  BEFORE UPDATE ON public.kartapay_config
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER kartapay_payments_updated_at
  BEFORE UPDATE ON public.kartapay_payments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();