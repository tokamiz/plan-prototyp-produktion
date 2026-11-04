-- =============================================================================
-- Ein freundlicher Flohmarkt – Warteliste und Abholfrist
-- Dokumentation: docs/05-angebote-und-spenden.md (Warteliste, Abholfrist),
--                docs/07-ablaeufe.md
--
-- E-Mails werden hier NICHT direkt verschickt. Die Datenbank schreibt sie in
-- den Postausgang email_outbox (gleiche Transaktion, geht nicht verloren).
-- Eine Edge Function verschickt sie danach über Brevo (lokal: Mailpit).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Einstellungen
-- -----------------------------------------------------------------------------
create function public.pickup_days()
returns int
language sql
immutable
as $$ select 10 $$;

comment on function public.pickup_days() is
  'Abholfrist in Tagen ab dem Absenden der Anfrage. Danach wird automatisch storniert.';

create function public.waitlist_many_threshold()
returns int
language sql
immutable
as $$ select 3 $$;

comment on function public.waitlist_many_threshold() is
  'Ab mehr als so vielen Wartenden zeigt die Seite „Mehr als 3 Personen warten darauf“.';

-- -----------------------------------------------------------------------------
-- Postausgang für E-Mails, die die Datenbank auslöst
-- -----------------------------------------------------------------------------
create type public.email_kind as enum (
  'waitlist_available',   -- Stück ist wieder frei
  'waitlist_given',       -- Stück ist endgültig vergeben
  'reservation_expired'   -- Abholfrist abgelaufen, Anfrage storniert
);

create table public.email_outbox (
  id         uuid primary key default gen_random_uuid(),
  kind       public.email_kind not null,
  recipient  text not null,
  payload    jsonb not null default '{}',
  created_at timestamptz not null default now(),
  sent_at    timestamptz,
  attempts   int not null default 0,
  last_error text
);

create index email_outbox_pending_idx on public.email_outbox (created_at) where sent_at is null;

alter table public.email_outbox enable row level security;
create policy "Admin liest Postausgang"
  on public.email_outbox for select to authenticated using ((select public.is_admin()));
revoke insert, update, delete on public.email_outbox from anon, authenticated;

-- -----------------------------------------------------------------------------
-- Abholfrist und Grund der Stornierung an Anfragen
-- -----------------------------------------------------------------------------
alter table public.orders
  add column pickup_until  timestamptz not null
    default now() + make_interval(days => public.pickup_days()),
  add column cancel_reason text
    check (cancel_reason in ('customer', 'owner', 'expired'));

comment on column public.orders.pickup_until is
  'Bis dann muss abgeholt sein. Besitzer/Admin können verlängern.';
comment on column public.orders.cancel_reason is
  'customer = vom Kunden storniert, owner = von Besitzer/Admin, expired = Abholfrist abgelaufen';

-- Besitzer/Admin dürfen die Frist verlängern (Policy „Besitzer oder Admin ändern Status“).
-- Kunden können über ihre Policy nur stornieren, nicht verlängern.
grant update (pickup_until) on public.orders to authenticated;

-- Statuswechsel: zusätzlich den Grund der Stornierung merken
create or replace function public.handle_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = old.status then
    return new;
  end if;

  if not (
    (old.status = 'requested' and new.status in ('confirmed', 'cancelled'))
    or (old.status = 'confirmed' and new.status in ('completed', 'cancelled'))
  ) then
    raise exception 'invalid_status_transition'
      using detail = old.status || ' -> ' || new.status;
  end if;

  if new.status = 'cancelled' then
    if new.cancel_reason is null then
      new.cancel_reason := case when auth.uid() = new.user_id then 'customer' else 'owner' end;
    end if;

    update public.products p
       set status = 'available'
      from public.order_items oi
     where oi.order_id = new.id
       and oi.product_id = p.id
       and p.status = 'reserved';
  elsif new.status = 'completed' then
    update public.products p
       set status = 'given'
      from public.order_items oi
     where oi.order_id = new.id
       and oi.product_id = p.id;
  end if;

  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Warteliste
-- -----------------------------------------------------------------------------
create table public.waitlist_entries (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);

create index waitlist_entries_user_idx on public.waitlist_entries (user_id);

alter table public.waitlist_entries enable row level security;

create policy "Eigene Wartelisten-Einträge oder Admin lesen"
  on public.waitlist_entries for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "Sich selbst austragen oder Admin löscht"
  on public.waitlist_entries for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- Eintragen nur über join_waitlist, damit die Regeln geprüft werden
revoke insert, update on public.waitlist_entries from anon, authenticated;

-- -----------------------------------------------------------------------------
-- join_waitlist: auf die Warteliste eines reservierten Stücks setzen
-- Fehler: not_authenticated, product_not_found, product_not_reserved,
--         own_reservation, already_on_waitlist
-- -----------------------------------------------------------------------------
create function public.join_waitlist(p_product_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user   uuid := auth.uid();
  v_status public.product_status;
begin
  if v_user is null then
    raise exception 'not_authenticated';
  end if;

  select status into v_status from public.products where id = p_product_id;
  if not found then
    raise exception 'product_not_found';
  end if;

  if v_status <> 'reserved' then
    raise exception 'product_not_reserved';
  end if;

  if exists (
    select 1
      from public.order_items oi
      join public.orders o on o.id = oi.order_id
     where oi.product_id = p_product_id
       and o.user_id = v_user
       and o.status in ('requested', 'confirmed')
  ) then
    raise exception 'own_reservation';
  end if;

  if exists (
    select 1 from public.waitlist_entries
     where product_id = p_product_id and user_id = v_user
  ) then
    raise exception 'already_on_waitlist';
  end if;

  insert into public.waitlist_entries (product_id, user_id) values (p_product_id, v_user);
end;
$$;

revoke execute on function public.join_waitlist(uuid) from public, anon;
grant execute on function public.join_waitlist(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- waitlist_level: grobe Angabe für die Detailseite, keine genaue Zahl
--   none = niemand wartet, some = 1 bis 3, many = mehr als 3
-- -----------------------------------------------------------------------------
create function public.waitlist_level(p_product_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when count(*) = 0 then 'none'
    when count(*) <= public.waitlist_many_threshold() then 'some'
    else 'many'
  end
  from public.waitlist_entries
  where product_id = p_product_id;
$$;

revoke execute on function public.waitlist_level(uuid) from public;
grant execute on function public.waitlist_level(uuid) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Wird ein reserviertes Stück wieder frei oder endgültig vergeben,
-- bekommen alle Wartenden eine E-Mail. Danach wird die Warteliste geleert.
-- -----------------------------------------------------------------------------
create function public.handle_product_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status = 'reserved' and new.status in ('available', 'given') then
    insert into public.email_outbox (kind, recipient, payload)
    select
      case when new.status = 'available'
        then 'waitlist_available'::public.email_kind
        else 'waitlist_given'::public.email_kind
      end,
      u.email,
      jsonb_build_object('product_id', new.id, 'product_title', new.title, 'product_slug', new.slug)
    from public.waitlist_entries w
    join auth.users u on u.id = w.user_id
    where w.product_id = new.id
      and u.email is not null;

    delete from public.waitlist_entries where product_id = new.id;
  end if;

  return new;
end;
$$;

create trigger products_status_change
  after update of status on public.products
  for each row
  when (old.status is distinct from new.status)
  execute function public.handle_product_status_change();

-- -----------------------------------------------------------------------------
-- Abgelaufene Reservierungen automatisch stornieren (täglich per pg_cron)
-- Rückgabe: Anzahl stornierter Anfragen
-- -----------------------------------------------------------------------------
create function public.expire_reservations()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  with expired as (
    update public.orders
       set status = 'cancelled', cancel_reason = 'expired'
     where status in ('requested', 'confirmed')
       and pickup_until < now()
    returning id, user_id
  )
  insert into public.email_outbox (kind, recipient, payload)
  select 'reservation_expired', u.email, jsonb_build_object('order_id', e.id)
    from expired e
    join auth.users u on u.id = e.user_id
   where u.email is not null;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke execute on function public.expire_reservations() from public, anon, authenticated;

create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'expire-reservations',
  '15 3 * * *',  -- täglich 03:15 UTC
  $$ select public.expire_reservations() $$
);
