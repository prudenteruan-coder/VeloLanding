-- ============================================================================
-- UpDev — Bucket de Imagens no Supabase Storage + Políticas RLS
-- Execute uma única vez no SQL Editor do Supabase (também incluído no schema.sql).
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'page-images',
  'page-images',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "page_images_public_read" on storage.objects;
create policy "page_images_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'page-images');

drop policy if exists "page_images_auth_insert_own" on storage.objects;
create policy "page_images_auth_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'page-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "page_images_auth_update_own" on storage.objects;
create policy "page_images_auth_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'page-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'page-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "page_images_auth_delete_own" on storage.objects;
create policy "page_images_auth_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'page-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
