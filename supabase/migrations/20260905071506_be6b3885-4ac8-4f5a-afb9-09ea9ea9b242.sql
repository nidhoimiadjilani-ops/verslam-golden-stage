CREATE OR REPLACE FUNCTION public.svc_complete_onboarding(_user_id uuid, _profile_type text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE _row public.profiles;
BEGIN
  IF _user_id IS NULL THEN RAISE EXCEPTION 'missing user id'; END IF;
  IF _profile_type NOT IN ('slameur','chanteur','fan') THEN RAISE EXCEPTION 'invalid profile type'; END IF;

  UPDATE public.profiles
  SET profile_type = _profile_type,
      onboarded = true,
      trial_started_at = COALESCE(trial_started_at, now()),
      trial_ends_at = COALESCE(trial_ends_at, now() + interval '7 days')
  WHERE id = _user_id
  RETURNING * INTO _row;

  IF _row.id IS NULL THEN
    INSERT INTO public.profiles (id, display_name, profile_type, onboarded, trial_started_at, trial_ends_at)
    VALUES (_user_id, 'Artiste', _profile_type, true, now(), now() + interval '7 days')
    RETURNING * INTO _row;
  END IF;

  DELETE FROM public.user_roles WHERE user_id = _user_id AND role <> 'admin'::public.app_role;
  INSERT INTO public.user_roles (user_id, role)
  VALUES (_user_id, _profile_type::public.app_role)
  ON CONFLICT DO NOTHING;

  RETURN jsonb_build_object('ok', true, 'profile_type', _row.profile_type, 'trial_ends_at', _row.trial_ends_at);
END $$;

REVOKE ALL ON FUNCTION public.svc_complete_onboarding(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.svc_complete_onboarding(uuid, text) TO service_role;

CREATE OR REPLACE FUNCTION public.svc_delete_user_account(_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _user_id IS NULL THEN RAISE EXCEPTION 'missing user id'; END IF;
  PERFORM app_private.delete_user_account(_user_id);
  RETURN jsonb_build_object('ok', true);
END $$;

REVOKE ALL ON FUNCTION public.svc_delete_user_account(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.svc_delete_user_account(uuid) TO service_role;