-- =============================================================================
-- Ein freundlicher Flohmarkt – E-Mail-Versand über den Postausgang
-- Dokumentation: docs/04-architektur.md, docs/07-ablaeufe.md, E47–E51
--
-- Alle E-Mails stehen zuerst in email_outbox. Die Edge Function outbox-send
-- holt sie ab (claim_outbox), baut den Text und verschickt sie über Brevo
-- (lokal: Mailpit). pg_cron ruft outbox-send alle 5 Minuten auf.
-- =============================================================================

alter type public.email_kind add value 'newsletter_confirm';  -- Double-Opt-in-Link
alter type public.email_kind add value 'newsletter';          -- eine Ausgabe an einen Abonnenten
alter type public.email_kind add value 'contact_message';     -- Kontaktformular an Besitzer/Admin

alter table public.email_outbox
  add column claimed_at timestamptz;

comment on column public.email_outbox.claimed_at is
  'Wann outbox-send die Mail zuletzt übernommen hat (Schutz gegen doppelten Versand).';

alter table public.subscribers
  add column confirm_sent_at timestamptz;

comment on column public.subscribers.confirm_sent_at is
  'Wann die letzte Bestätigungsmail rausging (keine Mail-Flut bei wiederholter Anmeldung).';

-- -----------------------------------------------------------------------------
-- claim_outbox: die nächsten Mails zum Versand übernehmen
--   - höchstens p_limit Stück und nur so viele, wie das Tageslimit noch erlaubt
--   - Mails außer Newslettern zuerst (Bestätigungen sollen nicht warten)
--   - for update skip locked: zwei gleichzeitige Aufrufe greifen nie dieselbe Mail
--   - nach 5 Fehlversuchen wird eine Mail nicht mehr versucht (last_error ansehen)
--   - p_ids: nur diese Mails (für den Sofortversand direkt nach dem Anlegen)
-- -----------------------------------------------------------------------------
create function public.claim_outbox(p_limit int, p_daily_limit int, p_ids uuid[] default null)
returns setof public.email_outbox
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sent_today int;
begin
  select count(*) into v_sent_today
    from public.email_outbox
   where sent_at >= date_trunc('day', now());

  return query
  with picked as (
    select id
      from public.email_outbox
     where sent_at is null
       and attempts < 5
       and (claimed_at is null or claimed_at < now() - interval '10 minutes')
       and (p_ids is null or id = any (p_ids))
     order by (kind = 'newsletter'), created_at
     limit greatest(0, least(p_limit, p_daily_limit - v_sent_today))
     for update skip locked
  )
  update public.email_outbox o
     set claimed_at = now(), attempts = o.attempts + 1
    from picked
   where o.id = picked.id
  returning o.*;
end;
$$;

-- -----------------------------------------------------------------------------
-- order_mail_data: alles, was eine Mail zu einer Anfrage braucht, als JSON
-- (E-Mail-Adressen liegen in auth.users, das die API nicht direkt liest)
-- -----------------------------------------------------------------------------
create function public.order_mail_data(p_order_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', o.id,
    'status', o.status,
    'created_at', o.created_at,
    'pickup_until', o.pickup_until,
    'message', o.message,
    'contact_phone', o.contact_phone,
    'customer', jsonb_build_object('name', cp.display_name, 'email', cu.email),
    'owner', jsonb_build_object('name', op.display_name, 'email', ou.email),
    'donation_recipient', case when r.id is null then null else jsonb_build_object(
      'name', r.name, 'donation_url', r.donation_url, 'is_direct', r.is_direct) end,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
               'title', oi.product_title,
               'offer_type', oi.offer_type,
               'amount_cents', oi.amount_cents,
               'slug', p.slug) order by oi.product_title)
        from public.order_items oi
        left join public.products p on p.id = oi.product_id
       where oi.order_id = o.id), '[]'::jsonb)
  )
  from public.orders o
  join public.profiles cp on cp.id = o.user_id
  join auth.users cu on cu.id = o.user_id
  join public.profiles op on op.id = o.owner_id
  join auth.users ou on ou.id = o.owner_id
  left join public.donation_recipients r on r.id = o.donation_recipient_id
  where o.id = p_order_id;
$$;

-- -----------------------------------------------------------------------------
-- contact_recipient: wer bekommt eine Kontaktnachricht?
--   Frage zu einem Stück → Besitzer des Stücks; sonst → erste Admin
-- -----------------------------------------------------------------------------
create function public.contact_recipient(p_product_id uuid default null)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select u.email from public.products p join auth.users u on u.id = p.owner_id where p.id = p_product_id),
    (select u.email from public.profiles pr join auth.users u on u.id = pr.id
      where pr.role = 'admin' order by pr.created_at limit 1)
  );
$$;

-- Nur die Edge Functions (Service-Role) dürfen diese Funktionen benutzen
revoke execute on function public.claim_outbox(int, int, uuid[]) from public, anon, authenticated;
revoke execute on function public.order_mail_data(uuid) from public, anon, authenticated;
revoke execute on function public.contact_recipient(uuid) from public, anon, authenticated;
grant execute on function public.claim_outbox(int, int, uuid[]) to service_role;
grant execute on function public.order_mail_data(uuid) to service_role;
grant execute on function public.contact_recipient(uuid) to service_role;

-- -----------------------------------------------------------------------------
-- Alle 5 Minuten outbox-send aufrufen (pg_net = HTTP-Aufruf aus der Datenbank)
-- Adresse und Geheimnis liegen im Supabase Vault:
--   project_url    z. B. https://<projekt>.supabase.co
--   outbox_secret  derselbe Wert wie das Secret OUTBOX_SECRET der Edge Function
-- Fehlen sie, passiert nichts (z. B. direkt nach dem ersten Deployment).
-- -----------------------------------------------------------------------------
create extension if not exists pg_net;

create function public.trigger_outbox_send()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url    text;
  v_secret text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'project_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'outbox_secret';
  if v_url is null or v_secret is null then
    return;
  end if;
  if not exists (select 1 from public.email_outbox where sent_at is null and attempts < 5) then
    return;  -- nichts zu tun, keinen Aufruf verschwenden
  end if;

  perform net.http_post(
    url     := v_url || '/functions/v1/outbox-send',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_secret),
    body    := '{}'::jsonb
  );
end;
$$;

revoke execute on function public.trigger_outbox_send() from public, anon, authenticated;

select cron.schedule('send-outbox', '*/5 * * * *', $$ select public.trigger_outbox_send() $$);
