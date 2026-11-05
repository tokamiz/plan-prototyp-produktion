-- Tests für den Versand aus dem Postausgang (claim_outbox, contact_recipient, Rechte).
-- Ausführen: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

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
insert into public.email_outbox (kind, recipient, created_at) values
  ('newsletter', 'a@example.com', now() - interval '3 minutes'),
  ('newsletter', 'b@example.com', now() - interval '2 minutes'),
  ('newsletter_confirm', 'c@example.com', now() - interval '1 minute');

-- Bei Limit 2: die Bestätigung (trotz jüngstem Datum) und der älteste Newsletter
select is(
  (select array_agg(recipient order by recipient) from public.claim_outbox(2, 300)),
  array['a@example.com', 'c@example.com'],
  'Bestätigungen vor Newslettern, sonst nach Alter');

select is((select count(*) from public.claim_outbox(10, 300)), 1::bigint,
  'Bereits übernommene Mails werden nicht noch einmal übernommen');

-- Tageslimit: 2 heute verschickt, Limit 3 → nur noch 1
delete from public.email_outbox;
insert into public.email_outbox (kind, recipient, sent_at) values
  ('newsletter', 'x@example.com', now()), ('newsletter', 'y@example.com', now());
insert into public.email_outbox (kind, recipient) values
  ('newsletter', 'p@example.com'), ('newsletter', 'q@example.com');
select is((select count(*) from public.claim_outbox(10, 3)), 1::bigint, 'Tageslimit wird eingehalten');

-- Nach 5 Fehlversuchen kein weiterer Versuch
delete from public.email_outbox;
insert into public.email_outbox (kind, recipient, attempts) values ('newsletter', 'kaputt@example.com', 5);
select is((select count(*) from public.claim_outbox(10, 300)), 0::bigint, 'Nach 5 Versuchen ist Schluss');

-- Nur bestimmte Mails (Sofortversand)
delete from public.email_outbox;
insert into public.email_outbox (id, kind, recipient) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'contact_message', 'eins@example.com'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'contact_message', 'zwei@example.com');
select is(
  (select array_agg(recipient) from public.claim_outbox(10, 300, array['aaaaaaaa-0000-0000-0000-000000000002'::uuid])),
  array['zwei@example.com'], 'Sofortversand übernimmt nur die eigenen Mails');

select is(public.contact_recipient(null), 'admin@flohmarkt.local', 'Allgemeine Fragen gehen an die Admin');
select is(public.contact_recipient((select id from public.products where slug = 't-pfanne')),
  'admin@flohmarkt.local', 'Fragen zu einem Stück gehen an dessen Besitzer');

-- Besucher und Kunden dürfen diese Funktionen nicht aufrufen
set local role authenticated;
select throws_ok($$ select public.claim_outbox(1, 1) $$, '42501', null, 'Kunden können keine Mails abholen');
select throws_ok($$ select public.order_mail_data(gen_random_uuid()) $$, '42501', null,
  'Kunden können keine Daten fremder Anfragen lesen');

select * from finish();
rollback;
