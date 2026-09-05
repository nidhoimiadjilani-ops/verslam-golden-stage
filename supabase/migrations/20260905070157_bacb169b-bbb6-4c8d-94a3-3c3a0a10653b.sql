
DROP VIEW IF EXISTS public.directory_profiles;

CREATE TABLE public.directory_profiles (
  id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  username text,
  display_name text,
  bio text,
  avatar_emoji text,
  avatar_url text,
  profile_type text,
  is_premium_artist boolean NOT NULL DEFAULT false,
  is_premium_fan boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.directory_profiles TO authenticated;
GRANT ALL ON public.directory_profiles TO service_role;

ALTER TABLE public.directory_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "directory_profiles_select_members"
ON public.directory_profiles
FOR SELECT
TO authenticated
USING (true);

CREATE OR REPLACE FUNCTION app_private.sync_directory_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.directory_profiles (id, username, display_name, bio, avatar_emoji, avatar_url, profile_type, is_premium_artist, is_premium_fan, created_at)
  VALUES (NEW.id, NEW.username, NEW.display_name, NEW.bio, NEW.avatar_emoji, NEW.avatar_url, NEW.profile_type, NEW.is_premium_artist, NEW.is_premium_fan, NEW.created_at)
  ON CONFLICT (id) DO UPDATE SET
    username = EXCLUDED.username,
    display_name = EXCLUDED.display_name,
    bio = EXCLUDED.bio,
    avatar_emoji = EXCLUDED.avatar_emoji,
    avatar_url = EXCLUDED.avatar_url,
    profile_type = EXCLUDED.profile_type,
    is_premium_artist = EXCLUDED.is_premium_artist,
    is_premium_fan = EXCLUDED.is_premium_fan;
  RETURN NEW;
END;
$function$;

REVOKE EXECUTE ON FUNCTION app_private.sync_directory_profile() FROM authenticated, anon, PUBLIC;
GRANT EXECUTE ON FUNCTION app_private.sync_directory_profile() TO service_role;

CREATE TRIGGER profiles_sync_directory
AFTER INSERT OR UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION app_private.sync_directory_profile();

INSERT INTO public.directory_profiles (id, username, display_name, bio, avatar_emoji, avatar_url, profile_type, is_premium_artist, is_premium_fan, created_at)
SELECT id, username, display_name, bio, avatar_emoji, avatar_url, profile_type, is_premium_artist, is_premium_fan, created_at
FROM public.profiles
ON CONFLICT (id) DO NOTHING;
