-- =============================================================================
-- Ein freundlicher Flohmarkt – Rechte (Row Level Security)
-- Dokumentation: docs/04-architektur.md, Abschnitt „Rechte und Sicherheit“
--
-- Grundsatz: Jede Tabelle hat RLS. Was nicht ausdrücklich erlaubt ist, ist
-- verboten. Edge Functions mit dem Service-Role-Key umgehen RLS bewusst
-- (Newsletter, Kontaktformular).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Ist der aktuelle Nutzer Admin?
-- security definer, damit die Abfrage selbst nicht an RLS von profiles scheitert.
-- -----------------------------------------------------------------------------
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke execute on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.profiles            enable row level security;
alter table public.categories          enable row level security;
alter table public.products            enable row level security;
alter table public.product_images      enable row level security;
alter table public.donation_recipients enable row level security;
alter table public.orders              enable row level security;
alter table public.order_items         enable row level security;
alter table public.posts               enable row level security;
alter table public.subscribers         enable row level security;
alter table public.newsletters         enable row level security;
alter table public.contact_messages    enable row level security;

-- -----------------------------------------------------------------------------
-- profiles: eigenes Profil lesen und Anzeigenamen ändern; Admin liest alle.
-- Die Rolle ist per Spaltenrecht gesperrt und nur per SQL änderbar.
-- -----------------------------------------------------------------------------
create policy "Eigenes Profil oder Admin lesen"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

create policy "Eigenes Profil ändern"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (display_name) on public.profiles to authenticated;

-- -----------------------------------------------------------------------------
-- Öffentlich lesbare Inhalte, Schreiben nur Admin
-- -----------------------------------------------------------------------------
create policy "Alle lesen Kategorien"
  on public.categories for select to anon, authenticated using (true);
create policy "Admin verwaltet Kategorien"
  on public.categories for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Alle lesen Stücke"
  on public.products for select to anon, authenticated using (true);
create policy "Admin verwaltet Stücke"
  on public.products for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Alle lesen Bilder von Stücken"
  on public.product_images for select to anon, authenticated using (true);
create policy "Admin verwaltet Bilder von Stücken"
  on public.product_images for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Alle lesen aktive Spenden-Empfänger"
  on public.donation_recipients for select to anon, authenticated
  using (active or (select public.is_admin()));
create policy "Admin verwaltet Spenden-Empfänger"
  on public.donation_recipients for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Alle lesen veröffentlichte Beiträge"
  on public.posts for select to anon, authenticated
  using (published or (select public.is_admin()));
create policy "Admin verwaltet Beiträge"
  on public.posts for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- Anfragen
-- Anlegen nur über request_order (security definer), daher keine insert-Policy.
-- Ändern darf man nur die Spalte status; erlaubte Übergänge prüft ein Trigger.
-- -----------------------------------------------------------------------------
create policy "Eigene Anfragen, Anfragen an mich oder Admin lesen"
  on public.orders for select to authenticated
  using (
    user_id = (select auth.uid())
    or owner_id = (select auth.uid())
    or (select public.is_admin())
  );

create policy "Besitzer oder Admin ändern Status"
  on public.orders for update to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_admin()))
  with check (owner_id = (select auth.uid()) or (select public.is_admin()));

create policy "Kunde storniert eigene offene Anfrage"
  on public.orders for update to authenticated
  using (user_id = (select auth.uid()) and status = 'requested')
  with check (user_id = (select auth.uid()) and status = 'cancelled');

revoke insert, update, delete on public.orders from anon, authenticated;
grant update (status) on public.orders to authenticated;

create policy "Positionen sichtbarer Anfragen lesen"
  on public.order_items for select to authenticated
  using (
    exists (select 1 from public.orders o where o.id = order_id)
  );

revoke insert, update, delete on public.order_items from anon, authenticated;

-- -----------------------------------------------------------------------------
-- Newsletter und Kontaktformular: nur Admin liest.
-- Schreiben ausschließlich über Edge Functions (Service-Role-Key).
-- -----------------------------------------------------------------------------
create policy "Admin liest Abonnenten"
  on public.subscribers for select to authenticated using ((select public.is_admin()));
create policy "Admin löscht Abonnenten"
  on public.subscribers for delete to authenticated using ((select public.is_admin()));
revoke insert, update on public.subscribers from anon, authenticated;

create policy "Admin liest Newsletter"
  on public.newsletters for select to authenticated using ((select public.is_admin()));
revoke insert, update, delete on public.newsletters from anon, authenticated;

create policy "Admin liest Nachrichten"
  on public.contact_messages for select to authenticated using ((select public.is_admin()));
create policy "Admin ändert Nachrichten"
  on public.contact_messages for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admin löscht Nachrichten"
  on public.contact_messages for delete to authenticated using ((select public.is_admin()));
revoke insert, update on public.contact_messages from anon, authenticated;
grant update (status) on public.contact_messages to authenticated;
