-- =============================================================================
-- Ein freundlicher Flohmarkt – Funktionen und Trigger
-- Dokumentation: docs/07-ablaeufe.md
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Einstellung: höchstens so viele offene Geschenk-Anfragen pro Person (E14)
-- -----------------------------------------------------------------------------
create function public.gift_limit()
returns int
language sql
immutable
as $$ select 3 $$;

-- -----------------------------------------------------------------------------
-- request_order: Korb als Anfrage absenden
--
-- p_items: [{"product_id": "...", "amount_cents": 1000}, ...]
--          amount_cents wird nur bei Spenden-Stücken ausgewertet.
--
-- Alles passiert in EINER Transaktion; die Stücke werden gesperrt (for update),
-- damit ein Unikat nicht zweimal vergeben werden kann. Pro Besitzer entsteht
-- eine eigene Anfrage (E26). Rückgabe: die IDs der angelegten Anfragen.
--
-- Fehler (Feld message), auswertbar im Frontend:
--   not_authenticated, empty_cart, product_not_found, product_unavailable
--   (details = IDs der betroffenen Stücke), gift_limit_exceeded (details = Limit),
--   donation_recipient_required, invalid_donation_amount
-- -----------------------------------------------------------------------------
create function public.request_order(
  p_items                 jsonb,
  p_donation_recipient_id uuid default null,
  p_message               text default null,
  p_contact_phone         text default null
)
returns setof uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user        uuid := auth.uid();
  v_ids         uuid[];
  v_found       int;
  v_unavailable text;
  v_open_gifts  int;
  v_new_gifts   int;
  v_owner       uuid;
  v_order_id    uuid;
  v_has_donation boolean;
begin
  if v_user is null then
    raise exception 'not_authenticated';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'empty_cart';
  end if;

  select array_agg(distinct (item ->> 'product_id')::uuid)
    into v_ids
    from jsonb_array_elements(p_items) as item;

  -- Stücke sperren, bis die Transaktion endet
  perform 1 from public.products where id = any (v_ids) for update;

  select count(*) into v_found from public.products where id = any (v_ids);
  if v_found <> cardinality(v_ids) then
    raise exception 'product_not_found';
  end if;

  select string_agg(id::text, ',') into v_unavailable
    from public.products
   where id = any (v_ids) and status <> 'available';
  if v_unavailable is not null then
    raise exception 'product_unavailable' using detail = v_unavailable;
  end if;

  -- Geschenk-Grenze über alle offenen Anfragen dieser Person
  select count(*) into v_open_gifts
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
   where o.user_id = v_user
     and o.status in ('requested', 'confirmed')
     and oi.offer_type = 'gift';

  select count(*) into v_new_gifts
    from public.products
   where id = any (v_ids) and offer_type = 'gift';

  if v_open_gifts + v_new_gifts > public.gift_limit() then
    raise exception 'gift_limit_exceeded' using detail = public.gift_limit()::text;
  end if;

  -- Spenden: Empfänger muss gewählt und aktiv sein, Betrag > 0
  if exists (select 1 from public.products where id = any (v_ids) and offer_type = 'donation') then
    if p_donation_recipient_id is null or not exists (
      select 1 from public.donation_recipients
       where id = p_donation_recipient_id and active
    ) then
      raise exception 'donation_recipient_required';
    end if;

    if exists (
      select 1
        from jsonb_array_elements(p_items) as item
        join public.products p on p.id = (item ->> 'product_id')::uuid
       where p.offer_type = 'donation'
         and coalesce((item ->> 'amount_cents')::int, 0) <= 0
    ) then
      raise exception 'invalid_donation_amount';
    end if;
  end if;

  -- Pro Besitzer eine Anfrage anlegen
  for v_owner in
    select distinct owner_id from public.products where id = any (v_ids)
  loop
    select exists (
      select 1 from public.products
       where id = any (v_ids) and owner_id = v_owner and offer_type = 'donation'
    ) into v_has_donation;

    insert into public.orders (user_id, owner_id, donation_recipient_id, message, contact_phone)
    values (
      v_user,
      v_owner,
      case when v_has_donation then p_donation_recipient_id end,
      nullif(trim(p_message), ''),
      nullif(trim(p_contact_phone), '')
    )
    returning id into v_order_id;

    insert into public.order_items (order_id, product_id, product_title, offer_type, amount_cents)
    select
      v_order_id,
      p.id,
      p.title,
      p.offer_type,
      case p.offer_type
        when 'sale' then p.price_cents
        when 'gift' then 0
        when 'donation' then (
          select (item ->> 'amount_cents')::int
            from jsonb_array_elements(p_items) as item
           where (item ->> 'product_id')::uuid = p.id
           limit 1
        )
      end
    from public.products p
    where p.id = any (v_ids) and p.owner_id = v_owner;

    return next v_order_id;
  end loop;

  update public.products set status = 'reserved' where id = any (v_ids);
end;
$$;

revoke execute on function public.request_order(jsonb, uuid, text, text) from public, anon;
grant execute on function public.request_order(jsonb, uuid, text, text) to authenticated;

-- -----------------------------------------------------------------------------
-- Statuswechsel einer Anfrage prüfen und Stücke mitziehen
--   requested → confirmed | cancelled
--   confirmed → completed | cancelled
--   cancelled → Stücke wieder available
--   completed → Stücke given
-- -----------------------------------------------------------------------------
create function public.handle_order_status_change()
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

create trigger orders_status_change
  before update of status on public.orders
  for each row execute function public.handle_order_status_change();
