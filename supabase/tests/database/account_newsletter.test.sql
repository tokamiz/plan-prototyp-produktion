-- Tests: Newsletter für registrierte Personen (nur mit Zustimmung).
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

-- Registrierung MIT Häkchen, noch nicht bestätigt
insert into auth.users (id, email, aud, role, raw_user_meta_data)
values ('dddddddd-0000-0000-0000-000000000001', 'Mit.Haekchen@example.com', 'authenticated', 'authenticated', '{"newsletter": true}');
select is((select count(*) from public.subscribers where email = 'mit.haekchen@example.com'), 0::bigint,
  'Vor der Bestätigung der E-Mail kein Abo');

update auth.users set email_confirmed_at = now() where id = 'dddddddd-0000-0000-0000-000000000001';
select is((select status::text from public.subscribers where email = 'mit.haekchen@example.com'), 'confirmed',
  'Nach der Bestätigung abonniert (Adresse klein geschrieben)');

-- Registrierung OHNE Häkchen
insert into auth.users (id, email, aud, role, email_confirmed_at)
values ('dddddddd-0000-0000-0000-000000000002', 'ohne@example.com', 'authenticated', 'authenticated', now());
select is((select count(*) from public.subscribers where email = 'ohne@example.com'), 0::bigint,
  'Ohne Häkchen kein Abo');

-- „Mein Konto“
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"dddddddd-0000-0000-0000-000000000002","role":"authenticated"}', true);
select is(public.my_newsletter_status(), 'none', 'Status ohne Abo: none');
select is(public.set_my_newsletter(true), 'confirmed', 'Aus dem Konto bestellen');
select is(public.set_my_newsletter(false), 'unsubscribed', 'Aus dem Konto abbestellen');
select is(public.set_my_newsletter(true), 'confirmed', 'Wieder bestellen');

set local role anon;
select throws_ok($$ select public.set_my_newsletter(true) $$, '42501', null, 'Gäste können das nicht');

select * from finish();
rollback;
