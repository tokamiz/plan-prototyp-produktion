-- =============================================================================
-- Ein freundlicher Flohmarkt – Tabellen
-- Dokumentation: docs/06-datenmodell.md
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Aufzählungstypen
-- -----------------------------------------------------------------------------
create type public.user_role as enum ('customer', 'owner', 'admin');
create type public.offer_type as enum ('sale', 'donation', 'gift');
create type public.product_condition as enum ('wie_neu', 'gut', 'gebraucht', 'mit_maengeln');
create type public.product_status as enum ('available', 'reserved', 'given');
create type public.order_status as enum ('requested', 'confirmed', 'cancelled', 'completed');
create type public.subscriber_status as enum ('pending', 'confirmed', 'unsubscribed');
create type public.message_status as enum ('new', 'answered', 'archived');

-- -----------------------------------------------------------------------------
-- Hilfsfunktion: updated_at automatisch setzen
-- -----------------------------------------------------------------------------
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Profile (1:1 zu auth.users, wird per Trigger angelegt)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  role         public.user_role not null default 'customer',
  created_at   timestamptz not null default now()
);

comment on column public.profiles.role is
  'customer = Besucher mit Konto, owner = Besitzer (Ausbaustufe 2), admin = Verwaltung. Nur per SQL änderbar.';

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- Kategorien
-- -----------------------------------------------------------------------------
create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name       text not null check (char_length(name) between 1 and 60),
  sort_order int  not null default 0
);

-- -----------------------------------------------------------------------------
-- Stücke
-- -----------------------------------------------------------------------------
create table public.products (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references public.profiles (id) on delete restrict,
  category_id uuid references public.categories (id) on delete set null,
  title       text not null check (char_length(title) between 1 and 120),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '' check (char_length(description) <= 5000),
  story       text check (char_length(story) <= 5000),
  condition   public.product_condition not null default 'gut',
  era         text check (char_length(era) <= 60),
  offer_type  public.offer_type not null,
  price_cents int,
  status      public.product_status not null default 'available',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  -- Preis und Angebotsart müssen zusammenpassen (docs/05-angebote-und-spenden.md)
  constraint price_matches_offer_type check (
    (offer_type = 'sale'     and price_cents is not null and price_cents > 0)
    or (offer_type = 'donation' and (price_cents is null or price_cents > 0))
    or (offer_type = 'gift'     and price_cents is null)
  )
);

comment on column public.products.price_cents is
  'sale: fester Preis (Pflicht), donation: Richtwert (optional), gift: leer';

create index products_status_idx on public.products (status);
create index products_category_idx on public.products (category_id);
create index products_owner_idx on public.products (owner_id);

create trigger products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create table public.product_images (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  path       text not null,
  alt        text not null default '' check (char_length(alt) <= 200),
  sort_order int  not null default 0
);

create index product_images_product_idx on public.product_images (product_id, sort_order);

-- -----------------------------------------------------------------------------
-- Spenden-Empfänger
-- -----------------------------------------------------------------------------
create table public.donation_recipients (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 1 and 120),
  description  text not null default '' check (char_length(description) <= 1000),
  donation_url text check (donation_url ~ '^https?://'),
  logo_path    text,
  is_direct    boolean not null default false,
  active       boolean not null default true,
  sort_order   int not null default 0,

  -- Organisationen brauchen einen Link zu ihrer Spendenseite
  constraint organisation_needs_url check (is_direct or donation_url is not null)
);

comment on column public.donation_recipients.is_direct is
  'true = „Direkt an uns“ (Bezahlung bei Übergabe). Es darf nur einen aktiven geben.';

create unique index donation_recipients_one_direct
  on public.donation_recipients (is_direct)
  where is_direct and active;

-- -----------------------------------------------------------------------------
-- Anfragen
-- -----------------------------------------------------------------------------
create table public.orders (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references public.profiles (id) on delete cascade,
  owner_id              uuid not null references public.profiles (id) on delete restrict,
  donation_recipient_id uuid references public.donation_recipients (id) on delete set null,
  status                public.order_status not null default 'requested',
  message               text check (char_length(message) <= 2000),
  contact_phone         text check (char_length(contact_phone) <= 40),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

comment on column public.orders.owner_id is
  'Besitzer aller Stücke dieser Anfrage. request_order legt pro Besitzer eine Anfrage an.';

create index orders_user_idx on public.orders (user_id);
create index orders_owner_idx on public.orders (owner_id, status);

create trigger orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create table public.order_items (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references public.orders (id) on delete cascade,
  -- set null: Ein Stück darf gelöscht werden, die Anfrage bleibt als Verlauf erhalten
  product_id    uuid references public.products (id) on delete set null,
  product_title text not null,
  offer_type    public.offer_type not null,
  amount_cents  int not null check (amount_cents >= 0)
);

comment on column public.order_items.amount_cents is
  'sale: Preis, donation: Wunschbetrag, gift: 0';

create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

-- -----------------------------------------------------------------------------
-- Blog
-- -----------------------------------------------------------------------------
create table public.posts (
  id           uuid primary key default gen_random_uuid(),
  author_id    uuid default auth.uid() references public.profiles (id) on delete set null,
  title        text not null check (char_length(title) between 1 and 160),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  excerpt      text not null default '' check (char_length(excerpt) <= 500),
  content      text not null default '',
  cover_path   text,
  published    boolean not null default false,
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index posts_published_idx on public.posts (published, published_at desc);

create trigger posts_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Newsletter
-- -----------------------------------------------------------------------------
create table public.subscribers (
  id                uuid primary key default gen_random_uuid(),
  email             text not null unique check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  status            public.subscriber_status not null default 'pending',
  confirm_token     uuid not null unique default gen_random_uuid(),
  unsubscribe_token uuid not null unique default gen_random_uuid(),
  created_at        timestamptz not null default now(),
  confirmed_at      timestamptz,
  unsubscribed_at   timestamptz
);

create table public.newsletters (
  id              uuid primary key default gen_random_uuid(),
  subject         text not null check (char_length(subject) between 1 and 200),
  content         text not null,
  sent_at         timestamptz not null default now(),
  recipient_count int not null default 0,
  created_by      uuid references public.profiles (id) on delete set null
);

-- -----------------------------------------------------------------------------
-- Kontaktformular
-- -----------------------------------------------------------------------------
create table public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 100),
  email      text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  subject    text not null check (char_length(subject) between 1 and 200),
  message    text not null check (char_length(message) between 1 and 5000),
  product_id uuid references public.products (id) on delete set null,
  user_id    uuid references public.profiles (id) on delete set null,
  status     public.message_status not null default 'new',
  created_at timestamptz not null default now()
);

create index contact_messages_status_idx on public.contact_messages (status, created_at desc);
create index contact_messages_email_idx on public.contact_messages (lower(email), created_at);
