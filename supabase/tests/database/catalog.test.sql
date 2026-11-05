-- Tests für Sortieren und Suchen in der Übersicht.
-- Ausführen: npx supabase test db   (nutzt die Beispieldaten aus seed.sql)
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

select is((select sort_price_cents from public.products where slug = 'suppenteller-weiss'), 0,
  'Geschenk zählt beim Sortieren als 0 €');
select is((select sort_price_cents from public.products where slug = 'kochbuch-sammlung'), 0,
  'Spende ohne Richtwert zählt als 0 €');
select is((select sort_price_cents from public.products where slug = 'emaille-milchkanne-blau'), 1000,
  'Spende mit Richtwert zählt mit dem Richtwert');
select is((select sort_price_cents from public.products where slug = 'gusseiserne-pfanne'), 2000,
  'Verkauf zählt mit dem Preis');

select throws_ok(
  $$ update public.products set sort_price_cents = 1 where slug = 'gusseiserne-pfanne' $$,
  '428C9', null, 'Sortierpreis kann nicht von Hand gesetzt werden');

-- Deutsche Sortierung: „Äpfel…“ steht vor „Butter…“, nicht hinter „Z…“
insert into public.products (owner_id, title, slug, offer_type) values
  ('11111111-1111-1111-1111-111111111111', 'Äpfelschale', 'aepfelschale', 'gift'),
  ('11111111-1111-1111-1111-111111111111', 'Butterdose', 'butterdose', 'gift'),
  ('11111111-1111-1111-1111-111111111111', 'Zuckerdose', 'zuckerdose', 'gift');

select results_eq(
  $$ select title collate "default" from public.products
      where slug in ('aepfelschale', 'butterdose', 'zuckerdose') order by title $$,
  $$ values ('Äpfelschale'), ('Butterdose'), ('Zuckerdose') $$,
  'Name A–Z sortiert Umlaute deutsch');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is(
  (select count(*) from public.products where title ilike '%märchen%' or description ilike '%märchen%'),
  1::bigint, 'Suche findet Stücke über Titel oder Beschreibung, ohne Groß-/Kleinschreibung');

select * from finish();
rollback;
