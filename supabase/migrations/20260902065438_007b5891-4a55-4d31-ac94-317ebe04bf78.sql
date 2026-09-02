CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _username text;
  _display text;
  _type text;
  _role public.app_role;
BEGIN
  BEGIN
    _username := COALESCE(NEW.raw_user_meta_data->>'username',
                          NEW.raw_user_meta_data->>'name',
                          split_part(NEW.email,'@',1));
    _display  := COALESCE(NEW.raw_user_meta_data->>'display_name',
                          NEW.raw_user_meta_data->>'full_name', _username);
    _type := NULLIF(COALESCE(NEW.raw_user_meta_data->>'profile_type',
                             NEW.raw_user_meta_data->>'role'),'');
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
      _role := _type::public.app_role;
      INSERT INTO public.user_roles (user_id, role)
      VALUES (NEW.id, _role)
      ON CONFLICT DO NOTHING;
    END IF;

    IF lower(NEW.email) IN ('nidhoimiadjilani@gmail.com','verslam11@gmail.com') THEN
      INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin')
      ON CONFLICT DO NOTHING;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'handle_new_user failed for %: %', NEW.id, SQLERRM;
  END;

  RETURN NEW;
END $function$;