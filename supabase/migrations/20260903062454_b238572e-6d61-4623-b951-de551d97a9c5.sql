CREATE OR REPLACE FUNCTION public.list_members()
RETURNS TABLE (
  id uuid,
  username text,
  display_name text,
  bio text,
  avatar_emoji text,
  avatar_url text,
  profile_type text,
  is_premium_artist boolean,
  is_premium_fan boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.username, p.display_name, p.bio, p.avatar_emoji, p.avatar_url,
         p.profile_type, p.is_premium_artist, p.is_premium_fan
  FROM public.profiles p
  WHERE auth.uid() IS NOT NULL
  ORDER BY p.display_name
  LIMIT 500
$$;

REVOKE ALL ON FUNCTION public.list_members() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_members() TO authenticated;