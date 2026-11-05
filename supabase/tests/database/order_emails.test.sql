-- Tests für die E-Mails rund um Anfragen (Postausgang).
-- Ausführen: npx supabase test db   (nutzt die Beispieldaten aus seed.sql)
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

-- Mit leerem Postausgang beginnen (lokal liegen evtl. schon verschickte Mails darin).
-- Alles läuft in einer Transaktion und wird am Ende zurückgerollt.
delete from public.email_outbox;

create function pg_temp.pid(p_slug text) returns uuid language sql as
  $$ select id from public.products where slug = p_slug $$;
create function pg_temp.mails(p_kind text) returns bigint language sql as
  $$ select count(*) from public.email_outbox where kind::text = p_kind $$;
create function pg_temp.login(p_user uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
$$;

set local role authenticated;
select pg_temp.login('22222222-2222-2222-2222-222222222222');

create temp table o1 as
select public.request_order(jsonb_build_array(jsonb_build_object('product_id', pg_temp.pid('gusseiserne-pfanne')))) as id;
create temp table o2 as
select public.request_order(jsonb_build_array(jsonb_build_object('product_id', pg_temp.pid('mechanischer-wecker')))) as id;

reset role;
select is(pg_temp.mails('order_requested_owner'), 2::bigint, 'Besitzer bekommt pro Anfrage eine Mail');
select is(
  (select recipient from public.email_outbox where kind = 'order_received_customer' limit 1),
  'kunde@flohmarkt.local', 'Kunde bekommt eine Eingangsbestätigung');
set local role authenticated;

-- Kunde storniert selbst: keine Mail
update public.orders set status = 'cancelled' where id = (select id from o2);

-- Admin bestätigt und storniert
select pg_temp.login('11111111-1111-1111-1111-111111111111');
update public.orders set status = 'confirmed' where id = (select id from o1);
update public.orders set status = 'cancelled' where id = (select id from o1);

reset role;
select is(pg_temp.mails('order_confirmed_customer'), 1::bigint, 'Kunde erfährt die Bestätigung');
select is(pg_temp.mails('order_cancelled_customer'), 1::bigint,
  'Kunde erfährt die Stornierung durch die Admin, nicht die eigene');
select is((select cancel_reason from public.orders where id = (select id from o2)), 'customer',
  'Eigene Stornierung wird als customer vermerkt');
select is((select payload ->> 'order_id' from public.email_outbox where kind = 'order_confirmed_customer'),
  (select id::text from o1), 'Mail verweist auf die Anfrage');

select * from finish();
rollback;
