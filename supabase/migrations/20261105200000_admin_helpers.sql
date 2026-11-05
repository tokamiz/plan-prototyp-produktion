-- =============================================================================
-- Ein freundlicher Flohmarkt – Hilfsfunktionen für den Admin-Bereich
-- Dokumentation: docs/08-seiten.md (Admin), E54
-- =============================================================================

-- E-Mail-Adressen liegen in auth.users, das die API nicht direkt freigibt.
-- Nur Admins bekommen sie, z. B. um bei einer Anfrage Kontakt aufzunehmen.
create function public.admin_user_emails(p_ids uuid[])
returns table (id uuid, email text)
language sql
stable
security definer
set search_path = ''
as $$
  select u.id, u.email::text
    from auth.users u
   where u.id = any (p_ids)
     and public.is_admin();
$$;

revoke execute on function public.admin_user_emails(uuid[]) from public, anon;
grant execute on function public.admin_user_emails(uuid[]) to authenticated;
