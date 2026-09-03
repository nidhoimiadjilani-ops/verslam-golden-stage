DROP FUNCTION IF EXISTS public.list_members();

-- Row access: any signed-in member can see other member cards.
DROP POLICY IF EXISTS profiles_select_directory ON public.profiles;
CREATE POLICY profiles_select_directory ON public.profiles
  FOR SELECT TO authenticated USING (true);

-- Column access: everything except the private wallet balance.
REVOKE SELECT ON public.profiles FROM authenticated;
GRANT SELECT (id, username, display_name, bio, avatar_emoji, avatar_url,
              preferred_currency, is_premium_artist, premium_artist_since,
              is_premium_fan, premium_fan_since, profile_type, onboarded,
              trial_started_at, trial_ends_at, created_at, updated_at)
  ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;