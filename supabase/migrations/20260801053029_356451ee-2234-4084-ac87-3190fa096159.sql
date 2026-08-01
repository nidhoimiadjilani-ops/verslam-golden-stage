CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _username text;
  _display text;
  _role public.app_role;
BEGIN
  _username := COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email,'@',1));
  _display  := COALESCE(NEW.raw_user_meta_data->>'display_name', _username);
  _role := COALESCE(NULLIF(NEW.raw_user_meta_data->>'role','')::public.app_role, 'fan');

  INSERT INTO public.profiles (id, username, display_name, avatar_url)
  VALUES (NEW.id, _username, _display, NEW.raw_user_meta_data->>'avatar_url')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, _role)
  ON CONFLICT DO NOTHING;

  IF lower(NEW.email) IN ('nidhoimiadjilani@gmail.com','verslam11@gmail.com') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin')
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END $$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;

CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  DELETE FROM auth.users WHERE id = _uid;
END $$;

REVOKE ALL ON FUNCTION public.delete_own_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_own_account() TO authenticated;

DELETE FROM public.atelier_messages;
DELETE FROM public.reel_likes;
DELETE FROM public.reels;
DELETE FROM public.transactions;
DELETE FROM public.post_unlocks;
DELETE FROM public.favorites;
DELETE FROM public.post_likes;
DELETE FROM public.comments;
DELETE FROM public.albums;
DELETE FROM public.events;
DELETE FROM public.posts;
DELETE FROM public.user_roles;
DELETE FROM public.profiles;
DELETE FROM auth.users;