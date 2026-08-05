-- 1) Books storage: only owner, admins, buyers, or free books
DROP POLICY IF EXISTS "books authenticated read" ON storage.objects;

CREATE POLICY "books restricted read"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'books'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR app_private.has_role(auth.uid(), 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.books b
      WHERE b.file_path = storage.objects.name
        AND (
          b.price_eur <= 0
          OR EXISTS (
            SELECT 1 FROM public.book_purchases bp
            WHERE bp.book_id = b.id AND bp.buyer_id = auth.uid()
          )
        )
    )
  )
);

-- 2) Move privileged SECURITY DEFINER functions out of the exposed API schema
DROP FUNCTION IF EXISTS public.delete_own_account();
DROP FUNCTION IF EXISTS public.complete_onboarding(text);

CREATE OR REPLACE FUNCTION app_private.delete_user_account(_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'missing user id';
  END IF;
  DELETE FROM auth.users WHERE id = _user_id;
END $$;

CREATE OR REPLACE FUNCTION app_private.complete_onboarding(_user_id uuid, _profile_type text)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _row public.profiles;
BEGIN
  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'missing user id';
  END IF;
  IF _profile_type NOT IN ('slameur','chanteur','fan') THEN
    RAISE EXCEPTION 'invalid profile type';
  END IF;

  UPDATE public.profiles
  SET profile_type = _profile_type,
      onboarded = true,
      trial_started_at = COALESCE(trial_started_at, now()),
      trial_ends_at = COALESCE(trial_ends_at, now() + interval '7 days')
  WHERE id = _user_id
  RETURNING * INTO _row;

  DELETE FROM public.user_roles
  WHERE user_id = _user_id AND role <> 'admin'::public.app_role;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (_user_id, _profile_type::public.app_role)
  ON CONFLICT DO NOTHING;

  RETURN _row;
END $$;

REVOKE ALL ON FUNCTION app_private.delete_user_account(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app_private.complete_onboarding(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION app_private.delete_user_account(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION app_private.complete_onboarding(uuid, text) TO service_role;