
-- 1) Move role helpers to a private schema so PostgREST cannot expose them
CREATE SCHEMA IF NOT EXISTS app_private;
GRANT USAGE ON SCHEMA app_private TO authenticated, anon, service_role;

CREATE OR REPLACE FUNCTION app_private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;

CREATE OR REPLACE FUNCTION app_private.get_primary_role(_user_id uuid)
RETURNS public.app_role
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT role FROM public.user_roles WHERE user_id = _user_id
  ORDER BY CASE role WHEN 'admin' THEN 1 WHEN 'slameur' THEN 2 WHEN 'chanteur' THEN 3 WHEN 'fan' THEN 4 END
  LIMIT 1
$$;

REVOKE ALL ON FUNCTION app_private.has_role(uuid, public.app_role) FROM PUBLIC;
REVOKE ALL ON FUNCTION app_private.get_primary_role(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app_private.has_role(uuid, public.app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION app_private.get_primary_role(uuid) TO authenticated, service_role;

-- 2) Rewrite all policies that referenced public.has_role to use app_private.has_role
-- profiles
DROP POLICY IF EXISTS profiles_select_all ON public.profiles;
CREATE POLICY profiles_select_self_or_admin ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR app_private.has_role(auth.uid(), 'admin'::public.app_role));

-- Public-safe view for shareable profile fields (no wallet/premium)
CREATE OR REPLACE VIEW public.public_profiles
WITH (security_invoker = true) AS
SELECT id, username, display_name, avatar_url, avatar_emoji, bio, created_at
FROM public.profiles;
GRANT SELECT ON public.public_profiles TO anon, authenticated;

-- user_roles
DROP POLICY IF EXISTS user_roles_select_self_or_admin ON public.user_roles;
DROP POLICY IF EXISTS user_roles_admin_all ON public.user_roles;
CREATE POLICY user_roles_select_self_or_admin ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR app_private.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY user_roles_admin_all ON public.user_roles
  FOR ALL TO authenticated
  USING (app_private.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (app_private.has_role(auth.uid(), 'admin'::public.app_role));
-- Restrictive: only admins may write to user_roles (defense-in-depth against privilege escalation)
CREATE POLICY user_roles_only_admins_write ON public.user_roles
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (app_private.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (app_private.has_role(auth.uid(), 'admin'::public.app_role));

-- posts
DROP POLICY IF EXISTS posts_select_visible ON public.posts;
DROP POLICY IF EXISTS posts_insert_by_role ON public.posts;
DROP POLICY IF EXISTS posts_update_own_or_admin ON public.posts;
DROP POLICY IF EXISTS posts_delete_own_or_admin ON public.posts;
CREATE POLICY posts_select_visible ON public.posts
  FOR SELECT USING (hidden = false OR author_id = auth.uid() OR app_private.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY posts_insert_by_role ON public.posts
  FOR INSERT TO authenticated WITH CHECK (
    author_id = auth.uid()
    AND NOT app_private.has_role(auth.uid(), 'fan'::public.app_role)
    AND (
      app_private.has_role(auth.uid(), 'admin'::public.app_role)
      OR app_private.has_role(auth.uid(), 'slameur'::public.app_role)
      OR (app_private.has_role(auth.uid(), 'chanteur'::public.app_role) AND type = ANY (ARRAY['audio'::public.media_type, 'video'::public.media_type]))
    )
  );
CREATE POLICY posts_update_own_or_admin ON public.posts
  FOR UPDATE TO authenticated
  USING (author_id = auth.uid() OR app_private.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (author_id = auth.uid() OR app_private.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY posts_delete_own_or_admin ON public.posts
  FOR DELETE TO authenticated USING (author_id = auth.uid() OR app_private.has_role(auth.uid(), 'admin'::public.app_role));

-- comments
DROP POLICY IF EXISTS comments_delete_own_or_admin ON public.comments;
CREATE POLICY comments_delete_own_or_admin ON public.comments
  FOR DELETE TO authenticated USING (author_id = auth.uid() OR app_private.has_role(auth.uid(), 'admin'::public.app_role));

-- post_unlocks
DROP POLICY IF EXISTS unlocks_select_self_or_admin ON public.post_unlocks;
CREATE POLICY unlocks_select_self_or_admin ON public.post_unlocks
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR app_private.has_role(auth.uid(), 'admin'::public.app_role));

-- events
DROP POLICY IF EXISTS events_insert_artists ON public.events;
DROP POLICY IF EXISTS events_update_own_or_admin ON public.events;
DROP POLICY IF EXISTS events_delete_own_or_admin ON public.events;
CREATE POLICY events_insert_artists ON public.events
  FOR INSERT TO authenticated WITH CHECK (author_id = auth.uid() AND NOT app_private.has_role(auth.uid(), 'fan'::public.app_role));
CREATE POLICY events_update_own_or_admin ON public.events
  FOR UPDATE TO authenticated
  USING (author_id = auth.uid() OR app_private.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (author_id = auth.uid() OR app_private.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY events_delete_own_or_admin ON public.events
  FOR DELETE TO authenticated USING (author_id = auth.uid() OR app_private.has_role(auth.uid(), 'admin'::public.app_role));

-- albums
DROP POLICY IF EXISTS albums_insert_artists ON public.albums;
DROP POLICY IF EXISTS albums_update_own_or_admin ON public.albums;
DROP POLICY IF EXISTS albums_delete_own_or_admin ON public.albums;
CREATE POLICY albums_insert_artists ON public.albums
  FOR INSERT TO authenticated WITH CHECK (author_id = auth.uid() AND NOT app_private.has_role(auth.uid(), 'fan'::public.app_role));
CREATE POLICY albums_update_own_or_admin ON public.albums
  FOR UPDATE TO authenticated
  USING (author_id = auth.uid() OR app_private.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (author_id = auth.uid() OR app_private.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY albums_delete_own_or_admin ON public.albums
  FOR DELETE TO authenticated USING (author_id = auth.uid() OR app_private.has_role(auth.uid(), 'admin'::public.app_role));

-- transactions
DROP POLICY IF EXISTS tx_select_concerned_or_admin ON public.transactions;
CREATE POLICY tx_select_concerned_or_admin ON public.transactions
  FOR SELECT TO authenticated USING (payer_id = auth.uid() OR artist_id = auth.uid() OR app_private.has_role(auth.uid(), 'admin'::public.app_role));

-- atelier_messages
DROP POLICY IF EXISTS atelier_select_self_or_admin ON public.atelier_messages;
DROP POLICY IF EXISTS atelier_delete_self_or_admin ON public.atelier_messages;
CREATE POLICY atelier_select_self_or_admin ON public.atelier_messages
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR app_private.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY atelier_delete_self_or_admin ON public.atelier_messages
  FOR DELETE TO authenticated USING (user_id = auth.uid() OR app_private.has_role(auth.uid(), 'admin'::public.app_role));

-- 3) Now safe to remove EXECUTE from public.has_role / public.get_primary_role
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_primary_role(uuid) FROM PUBLIC, anon, authenticated;

-- 4) Remove atelier_messages from realtime publication (was leaking to all subscribers)
ALTER PUBLICATION supabase_realtime DROP TABLE public.atelier_messages;

-- 5) Storage: restrict premium post-media reads
DROP POLICY IF EXISTS post_media_read ON storage.objects;
CREATE POLICY post_media_read ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'post-media'
    AND (
      (storage.foldername(name))[1] = (auth.uid())::text
      OR app_private.has_role(auth.uid(), 'admin'::public.app_role)
      OR EXISTS (
        SELECT 1 FROM public.posts p
        WHERE p.media_path = storage.objects.name
          AND (
            p.premium = false
            OR EXISTS (
              SELECT 1 FROM public.post_unlocks u
              WHERE u.post_id = p.id AND u.user_id = auth.uid()
            )
          )
      )
    )
  );
