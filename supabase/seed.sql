-- =============================================================================
-- Beispieldaten – NUR für die lokale Entwicklung.
-- Wird bei `npx supabase db reset` geladen, nie beim Deployment (`db push`).
--
-- Test-Konten (Passwort gilt nur lokal):
--   admin@flohmarkt.local / flohmarkt-admin   → Rolle admin
--   kunde@flohmarkt.local / flohmarkt-kunde   → Rolle customer
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Test-Konten
-- -----------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
) values
  ('00000000-0000-0000-0000-000000000000', '11111111-1111-1111-1111-111111111111',
   'authenticated', 'authenticated', 'admin@flohmarkt.local',
   extensions.crypt('flohmarkt-admin', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"display_name":"Familie"}',
   now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222',
   'authenticated', 'authenticated', 'kunde@flohmarkt.local',
   extensions.crypt('flohmarkt-kunde', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}', '{"display_name":"Erika Muster"}',
   now(), now(), '', '', '', '');

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), id, id::text,
       jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true),
       'email', now(), now(), now()
  from auth.users
 where email in ('admin@flohmarkt.local', 'kunde@flohmarkt.local');

-- Profile legt der Trigger an; hier nur die Rolle setzen
update public.profiles set role = 'admin' where id = '11111111-1111-1111-1111-111111111111';

-- -----------------------------------------------------------------------------
-- Kategorien
-- -----------------------------------------------------------------------------
insert into public.categories (slug, name, sort_order) values
  ('geschirr',   'Geschirr',            10),
  ('buecher',    'Bücher',              20),
  ('haushalt',   'Haushalt',            30),
  ('historisches', 'Historisches',      40),
  ('sonstiges',  'Sonstiges',           90);

-- -----------------------------------------------------------------------------
-- Spenden-Empfänger: kommen aus der Migration 20261105150000_donation_recipients.sql
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- Stücke (alle drei Angebotsarten)
-- -----------------------------------------------------------------------------
-- Feste IDs (aus dem Slug berechnet): Ein Korb im Browser bleibt auch nach `db:reset` gültig
insert into public.products (id, owner_id, category_id, title, slug, description, story, condition, era, offer_type, price_cents)
select md5('product:' || v.slug)::uuid, '11111111-1111-1111-1111-111111111111', c.id, v.title, v.slug, v.description, v.story,
       v.condition::public.product_condition, v.era, v.offer_type::public.offer_type, v.price_cents
from (values
  ('geschirr', 'Kaffeeservice mit Goldrand, 12 Teile', 'kaffeeservice-goldrand',
   'Sechs Tassen mit Untertassen, Porzellan mit feinem Goldrand. Eine Untertasse hat einen kleinen Chip am Rand.',
   'Wurde jahrzehntelang nur an Feiertagen benutzt.', 'gut', 'ca. 1960er', 'sale', 3500),
  ('geschirr', 'Emaille-Milchkanne, blau', 'emaille-milchkanne-blau',
   'Fasst etwa zwei Liter. Außen leichte Abplatzungen, innen sauber.',
   null, 'gebraucht', 'ca. 1950er', 'donation', 1000),
  ('geschirr', 'Sechs Suppenteller, weiß', 'suppenteller-weiss',
   'Schlichte, tiefe Teller. Spülmaschinenfest.',
   null, 'gut', null, 'gift', null),
  ('buecher', 'Märchenbuch mit Illustrationen', 'maerchenbuch-illustrationen',
   'Gebundene Ausgabe mit farbigen Bildtafeln. Einband berieben, Seiten vollständig.',
   'Daraus wurde in unserer Familie vorgelesen.', 'gebraucht', 'ca. 1930er', 'sale', 2500),
  ('buecher', 'Kochbuch-Sammlung, 5 Bände', 'kochbuch-sammlung',
   'Fünf Kochbücher aus verschiedenen Jahrzehnten, teils mit handschriftlichen Notizen.',
   null, 'gebraucht', '1950er–1980er', 'donation', null),
  ('buecher', 'Kinderbücher, eine Kiste', 'kinderbuecher-kiste',
   'Etwa 20 Bilder- und Kinderbücher. Gut erhalten, ideal für kleine Leseratten.',
   null, 'gut', null, 'gift', null),
  ('haushalt', 'Gusseiserne Pfanne', 'gusseiserne-pfanne',
   '28 cm Durchmesser, eingebrannt und einsatzbereit.',
   null, 'gut', null, 'sale', 2000),
  ('historisches', 'Alte Holzkiste mit Beschlägen', 'holzkiste-beschlaege',
   'Massivholz mit Metallbeschlägen und Tragegriffen, ca. 60 × 40 × 35 cm.',
   'Stand viele Jahre auf dem Dachboden.', 'mit_maengeln', 'ca. 1920er', 'donation', 2500),
  ('historisches', 'Mechanischer Wecker', 'mechanischer-wecker',
   'Läuft und klingelt laut. Gehäuse mit Gebrauchsspuren.',
   null, 'gebraucht', 'ca. 1950er', 'gift', null)
) as v(cat, title, slug, description, story, condition, era, offer_type, price_cents)
join public.categories c on c.slug = v.cat;

-- -----------------------------------------------------------------------------
-- Blog
-- -----------------------------------------------------------------------------
insert into public.posts (author_id, title, slug, excerpt, content, published, published_at) values
  ('11111111-1111-1111-1111-111111111111',
   'Willkommen beim freundlichen Flohmarkt', 'willkommen',
   'Warum es diesen Flohmarkt gibt und wie er funktioniert.',
   E'Wir haben viele alte Sachen, die wir gerne an Verwandte, Freunde, Bekannte und einfach gute Menschen weitergeben möchten.\n\n## So funktioniert es\n\n- **Kaufen:** zum angegebenen Preis\n- **Gegen Spende:** du entscheidest, wie viel und an wen\n- **Geschenkt:** einfach anfragen\n\nBezahlt und übergeben wird persönlich.',
   true, now() - interval '3 days'),
  ('11111111-1111-1111-1111-111111111111',
   'Neue Bücherkiste eingetroffen', 'neue-buecherkiste',
   'Märchen, Kochbücher und eine ganze Kiste Kinderbücher.',
   E'Beim Aufräumen sind wir auf eine Kiste voller Bücher gestoßen. Einige davon findest du ab sofort unter **Stücke**.',
   true, now() - interval '1 day'),
  ('11111111-1111-1111-1111-111111111111',
   'Entwurf: Geschirr-Ecke', 'entwurf-geschirr',
   'Noch nicht veröffentlicht.',
   'Dieser Beitrag ist ein Entwurf und nur im Admin-Bereich sichtbar.',
   false, null);

-- -----------------------------------------------------------------------------
-- Newsletter-Abonnenten und eine Kontaktnachricht
-- -----------------------------------------------------------------------------
insert into public.subscribers (email, status, confirmed_at) values
  ('erika@example.com', 'confirmed', now() - interval '2 days'),
  ('max@example.com',   'confirmed', now() - interval '1 day'),
  ('neu@example.com',   'pending',   null);

insert into public.contact_messages (name, email, subject, message) values
  ('Max Beispiel', 'max@example.com', 'Habt ihr auch Gläser?',
   'Hallo, ich suche alte Weingläser. Habt ihr so etwas noch, das nicht auf der Seite steht?');

-- -----------------------------------------------------------------------------
-- Lokaler Mailversand: Adresse und Geheimnis für den Aufruf von outbox-send
-- (online setzt man diese Werte einmalig im SQL-Editor, siehe docs/09-…)
-- -----------------------------------------------------------------------------
select vault.create_secret('http://supabase_kong_freundlicher-flohmarkt:8000', 'project_url');
select vault.create_secret('local-outbox-secret', 'outbox_secret');
