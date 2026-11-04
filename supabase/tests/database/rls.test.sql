-- Tests für die Zugriffsregeln (Row Level Security).
-- Ausführen: npx supabase test db   (nutzt die Beispieldaten aus seed.sql)
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

-- ---------------------------------------------------------------- Gäste
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select ok((select count(*) from public.products) > 0, 'Gäste sehen Stücke');
select is((select count(*) from public.posts where slug = 'entwurf-geschirr'), 0::bigint,
  'Gäste sehen keine Entwürfe');
select is((select count(*) from public.posts where published), 2::bigint,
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
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

select is((select count(*) from public.subscribers), 0::bigint, 'Kunden sehen keine Abonnenten');
select is((select count(*) from public.profiles), 1::bigint, 'Kunden sehen nur ihr eigenes Profil');
select throws_ok(
  $$ update public.profiles set role = 'admin' where id = '22222222-2222-2222-2222-222222222222' $$,
  '42501', null, 'Kunden können sich nicht selbst zum Admin machen');
-- RLS wirft hier keinen Fehler, sondern ändert einfach keine Zeile
update public.products set price_cents = 1 where slug = 'gusseiserne-pfanne';
select is((select price_cents from public.products where slug = 'gusseiserne-pfanne'), 2000,
  'Kunden können keine Stücke ändern');

-- ---------------------------------------------------------------- Admin
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select ok((select count(*) from public.subscribers) >= 3, 'Admin sieht Abonnenten');
select is((select count(*) from public.posts where slug = 'entwurf-geschirr'), 1::bigint,
  'Admin sieht Entwürfe');

select * from finish();
rollback;
