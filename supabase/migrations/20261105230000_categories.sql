-- =============================================================================
-- Ein freundlicher Flohmarkt – Start-Kategorien (echte Einstellungen, E63)
-- Standen bisher nur in seed.sql und wären online nicht vorhanden gewesen.
-- Danach im Admin-Bereich änderbar (Reiter „Kategorien“).
-- on conflict: lokal gibt es sie schon aus den Beispieldaten.
-- =============================================================================

insert into public.categories (slug, name, sort_order) values
  ('geschirr',     'Geschirr',     10),
  ('buecher',      'Bücher',       20),
  ('haushalt',     'Haushalt',     30),
  ('historisches', 'Historisches', 40),
  ('sonstiges',    'Sonstiges',    90)
on conflict (slug) do nothing;
