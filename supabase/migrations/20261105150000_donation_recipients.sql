-- =============================================================================
-- Ein freundlicher Flohmarkt – Spenden-Empfänger (echte Einstellungen, keine Testdaten)
-- Von der Auftraggeberin ausgewählt; Links zu den Spendenseiten geprüft am 05.11.2026.
-- Danach werden sie im Admin-Bereich gepflegt (ändern, deaktivieren, ergänzen).
-- Dokumentation: docs/05-angebote-und-spenden.md
-- =============================================================================

insert into public.donation_recipients (name, description, donation_url, is_direct, sort_order) values
  ('Direkt an uns',
   'Für alle, die uns einen Gefallen tun möchten. Bezahlt wird bei der Übergabe.',
   null, true, 0),
  ('Igelhilfe Radebeul e. V.',
   'Ehrenamtlicher Verein, der verletzte und untergewichtige Igel pflegt und wieder auswildert.',
   'https://igelhilfe-radebeul.de/Spenden/', false, 10),
  ('Caritas im Bistum Osnabrück',
   'Hilft Menschen in Not in der Region zwischen Teutoburger Wald und Nordsee.',
   'https://www.caritas-os.de/spenden/', false, 20),
  ('Ärzte ohne Grenzen',
   'Leistet unabhängige medizinische Nothilfe in Krisengebieten weltweit.',
   'https://www.aerzte-ohne-grenzen.de/online-spenden', false, 30);
