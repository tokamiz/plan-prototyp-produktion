-- =============================================================================
-- Ein freundlicher Flohmarkt – Bilder-Speicher
-- Öffentlich lesbar (Bilder auf der Website), hochladen und löschen nur Admin.
-- Bilder werden im Browser vor dem Upload verkleinert (E21), daher 5 MB Limit.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'images',
  'images',
  true,
  5 * 1024 * 1024,
  array['image/webp', 'image/jpeg', 'image/png']
);

create policy "Admin lädt Bilder hoch"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'images' and (select public.is_admin()));

create policy "Admin ändert Bilder"
  on storage.objects for update to authenticated
  using (bucket_id = 'images' and (select public.is_admin()));

create policy "Admin löscht Bilder"
  on storage.objects for delete to authenticated
  using (bucket_id = 'images' and (select public.is_admin()));
