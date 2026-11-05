-- Tests für Warteliste und Abholfrist.
-- Ausführen: npx supabase test db   (legt eigene Testdaten an)
begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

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
delete from public.email_outbox;

create function pg_temp.pid(p_slug text) returns uuid language sql as
  $$ select id from public.products where slug = p_slug $$;

create function pg_temp.login(p_user uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
$$;

-- Weitere Interessierte (der Trigger legt die Profile an)
insert into auth.users (id, email, aud, role) values
  ('44444444-4444-4444-4444-444444444444', 'warte1@example.com', 'authenticated', 'authenticated'),
  ('55555555-5555-5555-5555-555555555555', 'warte2@example.com', 'authenticated', 'authenticated'),
  ('66666666-6666-6666-6666-666666666666', 'warte3@example.com', 'authenticated', 'authenticated'),
  ('77777777-7777-7777-7777-777777777777', 'warte4@example.com', 'authenticated', 'authenticated');

set local role authenticated;
select pg_temp.login('cccccccc-0000-0000-0000-000000000001');  -- Kunde

-- ---------------------------------------------------------------- Eintragen
select throws_ok(
  format($$ select public.join_waitlist('%s') $$, pg_temp.pid('t-service')),
  'P0001', 'product_not_reserved', 'Warteliste nur bei reservierten Stücken');

create temp table first_order as
select public.request_order(
  jsonb_build_array(jsonb_build_object('product_id', pg_temp.pid('t-service')))
) as order_id;

select ok(
  (select pickup_until between now() + interval '9 days 23 hours' and now() + interval '10 days 1 hour'
     from public.orders where id = (select order_id from first_order)),
  'Abholfrist ist 10 Tage ab Anfrage');

select throws_ok(
  format($$ select public.join_waitlist('%s') $$, pg_temp.pid('t-service')),
  'P0001', 'own_reservation', 'Wer reserviert hat, kann sich nicht eintragen');

select is(public.waitlist_level(pg_temp.pid('t-service')), 'none',
  'Niemand wartet: Stufe none');

select pg_temp.login('44444444-4444-4444-4444-444444444444');
select lives_ok(
  format($$ select public.join_waitlist('%s') $$, pg_temp.pid('t-service')),
  'Andere Person kann sich eintragen');
select throws_ok(
  format($$ select public.join_waitlist('%s') $$, pg_temp.pid('t-service')),
  'P0001', 'already_on_waitlist', 'Keine doppelte Eintragung');
select is(public.waitlist_level(pg_temp.pid('t-service')), 'some',
  '1 Person wartet: Stufe some');

select pg_temp.login('55555555-5555-5555-5555-555555555555');
select public.join_waitlist(pg_temp.pid('t-service'));
select pg_temp.login('66666666-6666-6666-6666-666666666666');
select public.join_waitlist(pg_temp.pid('t-service'));
select is(public.waitlist_level(pg_temp.pid('t-service')), 'some',
  '3 Personen warten: noch Stufe some');

select pg_temp.login('77777777-7777-7777-7777-777777777777');
select public.join_waitlist(pg_temp.pid('t-service'));
select is(public.waitlist_level(pg_temp.pid('t-service')), 'many',
  '4 Personen warten: Stufe many („mehr als 3“)');

select is((select count(*) from public.waitlist_entries), 1::bigint,
  'Man sieht nur den eigenen Eintrag');

-- ---------------------------------------------------------------- Gäste
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is(public.waitlist_level(pg_temp.pid('t-service')), 'many',
  'Gäste sehen die grobe Stufe');
select is((select count(*) from public.waitlist_entries), 0::bigint,
  'Gäste sehen keine Einträge');
set local role authenticated;

-- ---------------------------------------------------------------- Abholfrist
select pg_temp.login('cccccccc-0000-0000-0000-000000000001');
select throws_ok(
  format($$ update public.orders set pickup_until = now() + interval '30 days' where id = '%s' $$,
         (select order_id from first_order)),
  '42501', null, 'Kunden können die Frist nicht selbst verlängern');

select pg_temp.login('11111111-1111-1111-1111-111111111111');
select lives_ok(
  format($$ update public.orders set pickup_until = now() + interval '14 days' where id = '%s' $$,
         (select order_id from first_order)),
  'Admin kann die Frist verlängern');

-- Frist künstlich ablaufen lassen und die tägliche Aufgabe ausführen
reset role;
update public.orders set pickup_until = now() - interval '1 minute'
 where id = (select order_id from first_order);

select is(public.expire_reservations(), 1, 'Abgelaufene Reservierung wird storniert');
select is((select cancel_reason from public.orders where id = (select order_id from first_order)), 'expired',
  'Grund der Stornierung: expired');
select is((select status::text from public.products where slug = 't-service'), 'available',
  'Stück ist wieder verfügbar');
select is((select count(*) from public.email_outbox where kind = 'reservation_expired'), 1::bigint,
  'Kunde bekommt eine E-Mail über den Ablauf');
select is((select count(*) from public.email_outbox where kind = 'waitlist_available'), 4::bigint,
  'Alle 4 Wartenden bekommen „wieder frei“');
select is((select count(*) from public.waitlist_entries where product_id = pg_temp.pid('t-service')),
  0::bigint, 'Warteliste wird danach geleert');

-- ---------------------------------------------------------------- Endgültig vergeben
set local role authenticated;
select pg_temp.login('44444444-4444-4444-4444-444444444444');
create temp table second_order as
select public.request_order(
  jsonb_build_array(jsonb_build_object('product_id', pg_temp.pid('t-service')))
) as order_id;
select pg_temp.login('55555555-5555-5555-5555-555555555555');
select public.join_waitlist(pg_temp.pid('t-service'));

select pg_temp.login('11111111-1111-1111-1111-111111111111');
update public.orders set status = 'confirmed' where id = (select order_id from second_order);
update public.orders set status = 'completed' where id = (select order_id from second_order);

select is((select count(*) from public.email_outbox where kind = 'waitlist_given'), 1::bigint,
  'Wartende bekommen „leider vergeben“');

reset role;
select is((select count(*) from cron.job where jobname = 'expire-reservations'), 1::bigint,
  'Tägliche Aufgabe ist eingeplant');

select * from finish();
rollback;
