-- =============================================================================
-- Ein freundlicher Flohmarkt – Newsletter für registrierte Personen (E68)
-- Nur mit ausdrücklicher Zustimmung (DSGVO, § 7 UWG):
--   - Kästchen bei der Registrierung (raw_user_meta_data.newsletter = true);
--     wirksam, sobald die E-Mail-Adresse bestätigt ist (= Double-Opt-in)
--   - jederzeit an- und abbestellen unter „Mein Konto“
-- =============================================================================

-- Registrierung mit Newsletter-Häkchen: nach Bestätigung der E-Mail eintragen
create function public.handle_user_newsletter_optin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is not null
     and new.email_confirmed_at is not null
     and (tg_op = 'INSERT' or old.email_confirmed_at is null)
     and coalesce((new.raw_user_meta_data ->> 'newsletter')::boolean, false)
  then
    insert into public.subscribers (email, status, confirmed_at)
    values (lower(new.email), 'confirmed', now())
    on conflict (email) do update
      set status = 'confirmed',
          confirmed_at = coalesce(public.subscribers.confirmed_at, now()),
          unsubscribed_at = null;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_newsletter
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.handle_user_newsletter_optin();

-- Status für „Mein Konto“: none | pending | confirmed | unsubscribed
create function public.my_newsletter_status()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select s.status::text
       from public.subscribers s
       join auth.users u on lower(u.email) = s.email
      where u.id = auth.uid()),
    'none');
$$;

-- An- oder abbestellen aus „Mein Konto“. Die Adresse des Kontos ist bereits bestätigt.
create function public.set_my_newsletter(p_subscribe boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
begin
  select lower(email) into v_email from auth.users where id = auth.uid() and email_confirmed_at is not null;
  if v_email is null then
    raise exception 'not_authenticated';
  end if;

  if p_subscribe then
    insert into public.subscribers (email, status, confirmed_at)
    values (v_email, 'confirmed', now())
    on conflict (email) do update
      set status = 'confirmed',
          confirmed_at = coalesce(public.subscribers.confirmed_at, now()),
          unsubscribed_at = null;
  else
    update public.subscribers
       set status = 'unsubscribed', unsubscribed_at = now()
     where email = v_email and status <> 'unsubscribed';
  end if;

  return public.my_newsletter_status();
end;
$$;

revoke execute on function public.my_newsletter_status() from public, anon;
revoke execute on function public.set_my_newsletter(boolean) from public, anon;
grant execute on function public.my_newsletter_status() to authenticated;
grant execute on function public.set_my_newsletter(boolean) to authenticated;
