
-- Avatars: any authenticated user can read; only owner can write under their folder
CREATE POLICY "avatars_read" ON storage.objects FOR SELECT TO authenticated, anon
  USING (bucket_id = 'avatars');
CREATE POLICY "avatars_insert_own" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "avatars_update_own" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "avatars_delete_own" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Event posters and album covers: authenticated read, owner write
CREATE POLICY "event_posters_read" ON storage.objects FOR SELECT TO authenticated, anon
  USING (bucket_id = 'event-posters');
CREATE POLICY "event_posters_insert_own" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'event-posters' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "event_posters_update_own" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'event-posters' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "event_posters_delete_own" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'event-posters' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "album_covers_read" ON storage.objects FOR SELECT TO authenticated, anon
  USING (bucket_id = 'album-covers');
CREATE POLICY "album_covers_insert_own" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'album-covers' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "album_covers_update_own" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'album-covers' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "album_covers_delete_own" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'album-covers' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Post media: authenticated read (paywall enforced at app layer / signed URLs for premium), owner write
CREATE POLICY "post_media_read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'post-media');
CREATE POLICY "post_media_insert_own" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'post-media' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "post_media_update_own" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'post-media' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "post_media_delete_own" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'post-media' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Atelier media: strictly per-user
CREATE POLICY "atelier_media_select_own" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'atelier-media' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "atelier_media_insert_own" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'atelier-media' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "atelier_media_update_own" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'atelier-media' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "atelier_media_delete_own" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'atelier-media' AND (storage.foldername(name))[1] = auth.uid()::text);
