-- Tests für die Admin-Hilfsfunktionen.
begin;
create extension if not exists pgtap with schema extensions;
select plan(2);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select is(
  (select email from public.admin_user_emails(array['22222222-2222-2222-2222-222222222222'::uuid])),
  'kunde@flohmarkt.local', 'Admin sieht die E-Mail-Adresse einer Person');

select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select is(
  (select count(*) from public.admin_user_emails(array['11111111-1111-1111-1111-111111111111'::uuid])),
  0::bigint, 'Kunden sehen keine fremden E-Mail-Adressen');

select * from finish();
rollback;
