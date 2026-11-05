-- =============================================================================
-- Ein freundlicher Flohmarkt – Sortieren und Suchen in der Übersicht
-- Dokumentation: docs/08-seiten.md (Übersicht /stuecke)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Sortierpreis: Geschenke zählen als 0 €, Spenden mit Richtwert, ohne Richtwert 0 €
-- Wird von Postgres automatisch berechnet und kann nicht falsch gesetzt werden.
-- -----------------------------------------------------------------------------
alter table public.products
  add column sort_price_cents int not null
    generated always as (
      case when offer_type = 'gift' then 0 else coalesce(price_cents, 0) end
    ) stored;

comment on column public.products.sort_price_cents is
  'Nur zum Sortieren nach Preis: gift = 0, donation = Richtwert oder 0, sale = Preis.';

-- -----------------------------------------------------------------------------
-- Deutsche Sortierung für „Name A–Z“ (Ä bei A, Ö bei O, Ü bei U)
-- -----------------------------------------------------------------------------
alter table public.products
  alter column title type text collate "de-x-icu";

-- -----------------------------------------------------------------------------
-- Indizes für die Sortierungen und die Suche
-- -----------------------------------------------------------------------------
create index products_created_idx on public.products (created_at desc);
create index products_sort_price_idx on public.products (sort_price_cents);
create index products_title_idx on public.products (title);

-- Suche in Titel und Beschreibung (ilike '%…%') mit Trigramm-Index
create extension if not exists pg_trgm with schema extensions;

create index products_title_trgm_idx
  on public.products using gin (title extensions.gin_trgm_ops);
create index products_description_trgm_idx
  on public.products using gin (description extensions.gin_trgm_ops);
