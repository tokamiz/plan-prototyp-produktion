-- =============================================================================
-- Ein freundlicher Flohmarkt – E-Mails rund um Anfragen
-- Dokumentation: docs/07-ablaeufe.md (Anfrage senden), E39
--
-- Wie bei der Warteliste schreibt die Datenbank die Mails nur in den
-- Postausgang email_outbox; verschickt werden sie von der Edge Function.
-- Der Inhalt (Stücke, Frist, Empfänger) wird beim Versand frisch geladen,
-- im Postausgang steht nur die order_id.
-- =============================================================================

alter type public.email_kind add value 'order_requested_owner';     -- an Besitzer/Admin: neue Anfrage
alter type public.email_kind add value 'order_received_customer';   -- an Kunden: Anfrage erhalten + Abholfrist
alter type public.email_kind add value 'order_confirmed_customer';  -- an Kunden: Anfrage bestätigt
alter type public.email_kind add value 'order_cancelled_customer';  -- an Kunden: vom Besitzer/Admin storniert

-- -----------------------------------------------------------------------------
-- Neue Anfrage: Mail an Besitzer und an die anfragende Person
-- -----------------------------------------------------------------------------
create function public.handle_order_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.email_outbox (kind, recipient, payload)
  select 'order_requested_owner'::public.email_kind, u.email, jsonb_build_object('order_id', new.id)
    from auth.users u
   where u.id = new.owner_id and u.email is not null
  union all
  select 'order_received_customer'::public.email_kind, u.email, jsonb_build_object('order_id', new.id)
    from auth.users u
   where u.id = new.user_id and u.email is not null;
  return new;
end;
$$;

create trigger orders_created
  after insert on public.orders
  for each row execute function public.handle_order_created();

-- -----------------------------------------------------------------------------
-- Statuswechsel: Kunde erfährt Bestätigung und Stornierung durch Besitzer/Admin.
-- (Stornierung durch den Kunden selbst: keine Mail. Ablauf der Frist: eigene
--  Mail aus expire_reservations.)
-- -----------------------------------------------------------------------------
create function public.handle_order_status_mail()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'confirmed' or (new.status = 'cancelled' and new.cancel_reason = 'owner') then
    insert into public.email_outbox (kind, recipient, payload)
    select
      case when new.status = 'confirmed'
        then 'order_confirmed_customer'::public.email_kind
        else 'order_cancelled_customer'::public.email_kind
      end,
      u.email,
      jsonb_build_object('order_id', new.id)
    from auth.users u
    where u.id = new.user_id and u.email is not null;
  end if;
  return new;
end;
$$;

-- AFTER-Trigger: läuft nach orders_status_change (BEFORE), cancel_reason ist dann gesetzt
create trigger orders_status_mail
  after update of status on public.orders
  for each row
  when (old.status is distinct from new.status)
  execute function public.handle_order_status_mail();
