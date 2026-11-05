-- Tests für request_order und den Statuswechsel von Anfragen.
-- Ausführen: npx supabase test db   (legt eigene Testdaten an)
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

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

-- Hilfsfunktion für die Tests: Stück-ID über den Slug
create function pg_temp.pid(p_slug text) returns uuid language sql as
  $$ select id from public.products where slug = p_slug $$;

-- Zweiter Besitzer für den Test „pro Besitzer eine Anfrage“ (Ausbaustufe 2)
insert into auth.users (id, email, aud, role)
values ('33333333-3333-3333-3333-333333333333', 'besitzer@flohmarkt.local', 'authenticated', 'authenticated');
update public.profiles set role = 'owner' where id = '33333333-3333-3333-3333-333333333333';
insert into public.products (owner_id, title, slug, offer_type, price_cents)
values ('33333333-3333-3333-3333-333333333333', 'Stück von Anna', 'stueck-von-anna', 'sale', 500);

-- Ab hier als Kunde
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"cccccccc-0000-0000-0000-000000000001","role":"authenticated"}', true);

-- ---------------------------------------------------------------- Fehlerfälle
select throws_ok(
  $$ select public.request_order('[]'::jsonb) $$,
  'P0001', 'empty_cart', 'Leerer Korb wird abgelehnt');

select throws_ok(
  format($$ select public.request_order('[{"product_id":"%s"}]'::jsonb) $$, gen_random_uuid()),
  'P0001', 'product_not_found', 'Unbekanntes Stück wird abgelehnt');

select throws_ok(
  format($$ select public.request_order('[{"product_id":"%s","amount_cents":500}]'::jsonb) $$,
         pg_temp.pid('t-kanne')),
  'P0001', 'donation_recipient_required', 'Spende ohne Empfänger wird abgelehnt');

select throws_ok(
  format($$ select public.request_order('[{"product_id":"%s","amount_cents":0}]'::jsonb, '%s') $$,
         pg_temp.pid('t-kanne'),
         (select id from public.donation_recipients where is_direct)),
  'P0001', 'invalid_donation_amount', 'Spende mit 0 € wird abgelehnt');

-- ---------------------------------------------------------------- Erfolgreiche Anfrage
-- Gemischter Korb: Verkauf + Spende von der Familie, Verkauf von Anna
create temp table result as
select public.request_order(
  jsonb_build_array(
    jsonb_build_object('product_id', pg_temp.pid('t-pfanne')),
    jsonb_build_object('product_id', pg_temp.pid('t-kanne'), 'amount_cents', 1500),
    jsonb_build_object('product_id', pg_temp.pid('stueck-von-anna'))
  ),
  (select id from public.donation_recipients where is_direct),
  'Ich kann am Samstag abholen.'
) as order_id;

select is((select count(*) from result), 2::bigint, 'Pro Besitzer eine Anfrage (2 Besitzer → 2 Anfragen)');

select is(
  (select status::text from public.products where slug = 't-pfanne'), 'reserved',
  'Angefragtes Stück ist reserviert');

select is(
  (select amount_cents from public.order_items where product_id = pg_temp.pid('t-kanne')),
  1500, 'Wunschbetrag der Spende wird gespeichert');

select is(
  (select amount_cents from public.order_items where product_id = pg_temp.pid('t-pfanne')),
  2000, 'Verkaufspreis wird übernommen');

select ok(
  (select donation_recipient_id is null from public.orders o
     where o.owner_id = '33333333-3333-3333-3333-333333333333' and o.id in (select order_id from result)),
  'Anfrage ohne Spenden-Stücke hat keinen Empfänger');

select throws_ok(
  format($$ select public.request_order('[{"product_id":"%s"}]'::jsonb) $$, pg_temp.pid('t-pfanne')),
  'P0001', 'product_unavailable', 'Reserviertes Stück kann nicht noch einmal angefragt werden');

-- ---------------------------------------------------------------- Geschenk-Grenze
select lives_ok(
  format($$ select public.request_order('[{"product_id":"%s"},{"product_id":"%s"},{"product_id":"%s"}]'::jsonb) $$,
         pg_temp.pid('t-teller'), pg_temp.pid('t-buecher'), pg_temp.pid('t-wecker')),
  'Drei Geschenke gleichzeitig sind erlaubt');

reset role;
insert into public.products (owner_id, title, slug, offer_type)
values ('11111111-1111-1111-1111-111111111111', 'Viertes Geschenk', 'viertes-geschenk', 'gift');
set local role authenticated;

select throws_ok(
  format($$ select public.request_order('[{"product_id":"%s"}]'::jsonb) $$, pg_temp.pid('viertes-geschenk')),
  'P0001', 'gift_limit_exceeded', 'Ein viertes offenes Geschenk wird abgelehnt');

-- ---------------------------------------------------------------- Statuswechsel
select lives_ok(
  format($$ update public.orders set status = 'cancelled' where id = '%s' $$,
         (select o.id from public.orders o join public.order_items oi on oi.order_id = o.id
           where oi.product_id = pg_temp.pid('t-teller'))),
  'Kunde kann eigene offene Anfrage stornieren');

select is(
  (select status::text from public.products where slug = 't-teller'), 'available',
  'Stornieren macht die Stücke wieder verfügbar');

-- Als Admin: bestätigen und abschließen
select set_config('request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

update public.orders set status = 'confirmed'
 where id = (select order_id from result r join public.orders o on o.id = r.order_id
              where o.owner_id = '11111111-1111-1111-1111-111111111111');
update public.orders set status = 'completed'
 where id = (select order_id from result r join public.orders o on o.id = r.order_id
              where o.owner_id = '11111111-1111-1111-1111-111111111111');

select is(
  (select status::text from public.products where slug = 't-pfanne'), 'given',
  'Abschließen setzt die Stücke auf vergeben');

select throws_ok(
  format($$ update public.orders set status = 'requested' where id = '%s' $$,
         (select order_id from result r join public.orders o on o.id = r.order_id
           where o.owner_id = '11111111-1111-1111-1111-111111111111')),
  'P0001', 'invalid_status_transition', 'Unerlaubter Statuswechsel wird abgelehnt');

select is(
  (select count(*) from public.orders where owner_id = '33333333-3333-3333-3333-333333333333'),
  1::bigint, 'Admin sieht auch Anfragen an andere Besitzer');

select * from finish();
rollback;
