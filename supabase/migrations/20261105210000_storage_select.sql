-- =============================================================================
-- Ein freundlicher Flohmarkt – Bilder löschen können (E55)
-- Supabase Storage braucht für remove() auch ein Leserecht über die API.
-- Ohne diese Regel meldet remove() keinen Fehler, löscht aber nichts – die
-- Dateien blieben liegen und würden den kostenlosen Speicher (1 GB) füllen.
-- Besucher laden Bilder weiter über die öffentliche Adresse (Bucket ist public).
-- =============================================================================

create policy "Admin listet Bilder"
  on storage.objects for select to authenticated
  using (bucket_id = 'images' and (select public.is_admin()));
