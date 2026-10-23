ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS price_eur numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS capacity integer NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS ends_at timestamptz,
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT true;

GRANT SELECT ON public.events TO anon, authenticated;
DROP POLICY IF EXISTS "events_public_read_published" ON public.events;
CREATE POLICY "events_public_read_published" ON public.events FOR SELECT TO anon, authenticated USING (is_published = true);

CREATE TABLE IF NOT EXISTS public.event_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text,
  seats integer NOT NULL DEFAULT 1 CHECK (seats BETWEEN 1 AND 10),
  message text,
  status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled','attended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, user_id)
);
GRANT SELECT ON public.event_registrations TO authenticated;
GRANT ALL ON public.event_registrations TO service_role;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "registrations_select_own" ON public.event_registrations;
CREATE POLICY "registrations_select_own" ON public.event_registrations FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.course_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('chanteur','atelier')),
  title text NOT NULL,
  description text,
  level text NOT NULL DEFAULT 'Débutant',
  starts_at timestamptz NOT NULL,
  duration_minutes integer NOT NULL DEFAULT 60 CHECK (duration_minutes BETWEEN 5 AND 600),
  location text,
  is_published boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.course_sessions TO anon, authenticated;
GRANT ALL ON public.course_sessions TO service_role;
ALTER TABLE public.course_sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "course_sessions_public_read" ON public.course_sessions;
CREATE POLICY "course_sessions_public_read" ON public.course_sessions FOR SELECT TO anon, authenticated USING (is_published = true);

CREATE OR REPLACE FUNCTION public.touch_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
DROP TRIGGER IF EXISTS trg_regs_updated ON public.event_registrations;
CREATE TRIGGER trg_regs_updated BEFORE UPDATE ON public.event_registrations FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
DROP TRIGGER IF EXISTS trg_courses_updated ON public.course_sessions;
CREATE TRIGGER trg_courses_updated BEFORE UPDATE ON public.course_sessions FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();