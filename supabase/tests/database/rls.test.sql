-- Tests für die Zugriffsregeln (Row Level Security).
-- Ausführen: npx supabase test db   (legt eigene Testdaten an)
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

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
insert into public.posts (author_id, title, slug, published, published_at) values
  ('11111111-1111-1111-1111-111111111111', 'Test-Beitrag', 't-beitrag', true, now()),
  ('11111111-1111-1111-1111-111111111111', 'Test-Entwurf', 't-entwurf', false, null);
insert into public.subscribers (email, status) values
  ('t1@example.com', 'confirmed'), ('t2@example.com', 'confirmed'), ('t3@example.com', 'pending');

-- ---------------------------------------------------------------- Gäste
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select ok((select count(*) from public.products) > 0, 'Gäste sehen Stücke');
select is((select count(*) from public.posts where slug = 't-entwurf'), 0::bigint,
  'Gäste sehen keine Entwürfe');
select is((select count(*) from public.posts where slug in ('t-beitrag', 't-entwurf')), 1::bigint,
  'Gäste sehen veröffentlichte Beiträge');
select is((select count(*) from public.subscribers), 0::bigint, 'Gäste sehen keine Abonnenten');
select is((select count(*) from public.contact_messages), 0::bigint, 'Gäste sehen keine Nachrichten');
select throws_ok(
  $$ insert into public.products (owner_id, title, slug, offer_type) values
     ('11111111-1111-1111-1111-111111111111', 'X', 'x', 'gift') $$,
  '42501', null, 'Gäste können keine Stücke anlegen');

-- ---------------------------------------------------------------- Kunde
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-0000-0000-0000-000000000001","role":"authenticated"}', true);

select is((select count(*) from public.subscribers), 0::bigint, 'Kunden sehen keine Abonnenten');
select is((select count(*) from public.profiles), 1::bigint, 'Kunden sehen nur ihr eigenes Profil');
select throws_ok(
  $$ update public.profiles set role = 'admin' where id = 'cccccccc-0000-0000-0000-000000000001' $$,
  '42501', null, 'Kunden können sich nicht selbst zum Admin machen');
-- RLS wirft hier keinen Fehler, sondern ändert einfach keine Zeile
update public.products set price_cents = 1 where slug = 't-pfanne';
select is((select price_cents from public.products where slug = 't-pfanne'), 2000,
  'Kunden können keine Stücke ändern');

-- ---------------------------------------------------------------- Admin
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select ok((select count(*) from public.subscribers) >= 3, 'Admin sieht Abonnenten');
select is((select count(*) from public.posts where slug = 't-entwurf'), 1::bigint,
  'Admin sieht Entwürfe');

select * from finish();
rollback;
