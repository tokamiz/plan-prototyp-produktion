-- Tests für Sortieren und Suchen in der Übersicht.
-- Ausführen: npx supabase test db   (legt eigene Testdaten an)
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

-- Eigene Testdaten: unabhängig von seed.sql und von dem, was lokal gerade ausprobiert wird.
-- Alles wird am Ende mit rollback wieder entfernt.
insert into auth.users (id, email, aud, role)
values ('cccccccc-0000-0000-0000-000000000001', 'testkunde@example.com', 'authenticated', 'authenticated');
insert into public.products (owner_id, title, slug, description, offer_type, price_cents) values
  ('11111111-1111-1111-1111-111111111111', 'Test-Pfanne',    't-pfanne',   '', 'sale', 2000),
  ('11111111-1111-1111-1111-111111111111', 'Test-Service',   't-service',  '', 'sale', 3500),
  ('11111111-1111-1111-1111-111111111111', 'Test-Kanne',     't-kanne',    '', 'donation', 1000),
  ('11111111-1111-1111-1111-111111111111', 'Test-Kochbuch',  't-kochbuch', 'Testmärchen zum Vorlesen', 'donation', null),
  ('11111111-1111-1111-1111-111111111111', 'Test-Teller',    't-teller',   '', 'gift', null),
  ('11111111-1111-1111-1111-111111111111', 'Test-Bücher',    't-buecher',  '', 'gift', null),
  ('11111111-1111-1111-1111-111111111111', 'Test-Wecker',    't-wecker',   '', 'gift', null);

select is((select sort_price_cents from public.products where slug = 't-teller'), 0,
  'Geschenk zählt beim Sortieren als 0 €');
select is((select sort_price_cents from public.products where slug = 't-kochbuch'), 0,
  'Spende ohne Richtwert zählt als 0 €');
select is((select sort_price_cents from public.products where slug = 't-kanne'), 1000,
  'Spende mit Richtwert zählt mit dem Richtwert');
select is((select sort_price_cents from public.products where slug = 't-pfanne'), 2000,
  'Verkauf zählt mit dem Preis');

select throws_ok(
  $$ update public.products set sort_price_cents = 1 where slug = 't-pfanne' $$,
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
  (select count(*) from public.products where title ilike '%testmärchen%' or description ilike '%TESTMÄRCHEN%'),
  1::bigint, 'Suche findet Stücke über Titel oder Beschreibung, ohne Groß-/Kleinschreibung');

select * from finish();
rollback;
