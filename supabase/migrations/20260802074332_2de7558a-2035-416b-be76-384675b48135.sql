create policy "books owner insert"
on storage.objects for insert to authenticated
with check (bucket_id = 'books' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "books owner update"
on storage.objects for update to authenticated
using (bucket_id = 'books' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'books' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "books owner delete"
on storage.objects for delete to authenticated
using (bucket_id = 'books' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "books authenticated read"
on storage.objects for select to authenticated
using (bucket_id = 'books');