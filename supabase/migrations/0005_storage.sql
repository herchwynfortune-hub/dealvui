-- Deal image uploads. Objects are stored under <uid>/<filename>, so a
-- merchant can only write inside their own folder; anyone can read (the
-- bucket backs public deal photos).
insert into storage.buckets (id, name, public)
values ('deal-images', 'deal-images', true)
on conflict (id) do nothing;

create policy "deal_images_public_read" on storage.objects
  for select using (bucket_id = 'deal-images');

create policy "deal_images_owner_write" on storage.objects
  for insert with check (
    bucket_id = 'deal-images' and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "deal_images_owner_update" on storage.objects
  for update using (
    bucket_id = 'deal-images' and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "deal_images_owner_delete" on storage.objects
  for delete using (
    bucket_id = 'deal-images' and (storage.foldername(name))[1] = auth.uid()::text
  );
