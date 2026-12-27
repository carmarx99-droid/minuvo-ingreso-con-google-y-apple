-- Cobro. Nada de esto lo escribe la app: solo `process_hotmart_event`, que llama la función `hotmart` con la clave del servidor.
create type access_state as enum ('active', 'past_due', 'canceled', 'revoked');

-- Qué producto de Hotmart abre qué. Se llena a mano.
create table hotmart_offers (
  product_id bigint not null,
  offer_code text not null default '*', -- '*': cualquier oferta del producto. Una fila con su código manda sobre ella
  product_key text not null default 'plus',
  valid_for interval check (valid_for > interval '0'), -- pago único: cuánto dura; null = para siempre. Suscripción: solo si Hotmart no dice el próximo cobro
  primary key (product_id, offer_code)
);
-- Un renglón por evento recibido. Sin documento, dirección ni teléfono: la función los descarta antes.
create table hotmart_events (
  id text primary key, -- clave de idempotencia
  event text not null, created_at timestamptz not null,
  ref text, transaction text,
  outcome text not null check (outcome in ('applied', 'ignored', 'stale', 'review', 'unknown_offer')),
  payload jsonb not null, received_at timestamptz not null default now()
);
create index on hotmart_events (created_at) where outcome in ('review', 'unknown_offer');

create table entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete set null, -- null: compró antes de crear su cuenta
  buyer_email text not null,
  product_key text not null default 'plus',
  source text not null check (source in ('hotmart', 'app_store', 'google_play', 'manual')),
  kind text not null check (kind in ('one_time', 'subscription')),
  ref text not null,       -- compra: su transacción · suscripción: el código del suscriptor, igual en cada cobro
  last_transaction text,   -- suscripción: el último cobro. Solo su reembolso retira el acceso
  state access_state not null,
  valid_until timestamptz, -- null = para siempre
  last_event_at timestamptz not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (source, ref),
  check (kind = 'one_time' or valid_until is not null)
);
create index on entitlements (user_id);
create index on entitlements (buyer_email) where user_id is null;

-- Un permiso de diez minutos para pasar una compra de una cuenta a otra de la misma persona.
create table purchase_links (
  token uuid primary key default gen_random_uuid(),
  from_user uuid not null references auth.users on delete cascade,
  expires_at timestamptz not null default now() + interval '10 minutes'
);

alter table hotmart_offers enable row level security;
alter table hotmart_events enable row level security;
alter table entitlements   enable row level security;
alter table purchase_links enable row level security;
revoke all on hotmart_offers, hotmart_events, entitlements, purchase_links from anon, authenticated;
grant select on entitlements to authenticated;
create policy own_read on entitlements for select to authenticated using (user_id = (select auth.uid()));

-- Hotmart manda fechas en milisegundos, a veces como texto, o en ISO 8601.
create function hm_time(v jsonb) returns timestamptz
language sql stable set search_path = '' as $$
  select case when v #>> '{}' ~ '^\d{11,}$' then to_timestamp((v #>> '{}')::numeric / 1000)
              when v #>> '{}' ~ '^\d{4}-\d\d-\d\dT' then (v #>> '{}')::timestamptz end
$$;

-- Días de gracia después de la fecha de cobro: Hotmart reintenta un pago durante unos siete días.
create function hm_grace() returns interval language sql immutable set search_path = '' as $$ select interval '7 days' $$;

-- Pago único: una transacción, un acceso.
create function hotmart_purchase(ev text, d jsonb, at_ timestamptz, mail text, offer public.hotmart_offers) returns text
language plpgsql set search_path = '' as $$
declare
  tx text := d #>> '{purchase,transaction}';
  e public.entitlements;
  until_ timestamptz := coalesce(public.hm_time(d #> '{purchase,approved_date}'), at_) + offer.valid_for;
begin
  if tx is null then return 'review'; end if;
  select * into e from public.entitlements where source = 'hotmart' and ref = tx for update;

  if ev in ('PURCHASE_APPROVED', 'PURCHASE_COMPLETE') then
    if e.id is null then
      insert into public.entitlements (buyer_email, product_key, source, kind, ref, last_transaction, state, valid_until, last_event_at)
        values (mail, offer.product_key, 'hotmart', 'one_time', tx, tx, 'active', until_, at_);
      return 'applied';
    end if;
    -- Ya estaba. Si se había devuelto y vuelve a aprobarse después (un contracargo ganado), lo mira una persona.
    return case when e.state = 'revoked' and at_ > e.last_event_at then 'review' else 'ignored' end;
  end if;

  if ev in ('PURCHASE_REFUNDED', 'PURCHASE_CHARGEBACK') then
    if d #>> '{purchase,status}' = 'PARTIALLY_REFUNDED' then return 'review'; end if;
    if e.id is null then -- llegó antes que la aprobación: deja la marca
      insert into public.entitlements (buyer_email, product_key, source, kind, ref, last_transaction, state, valid_until, last_event_at)
        values (mail, offer.product_key, 'hotmart', 'one_time', tx, tx, 'revoked', at_, at_);
    elsif e.state = 'revoked' then return 'ignored';
    else update public.entitlements set state = 'revoked', valid_until = at_, last_event_at = at_, updated_at = now() where id = e.id;
    end if;
    return 'applied';
  end if;

  -- Un reclamo abierto, o una cancelación de algo ya aprobado, los mira una persona.
  return case when ev = 'PURCHASE_PROTEST' or (ev = 'PURCHASE_CANCELED' and e.state = 'active') then 'review' else 'ignored' end;
end $$;

-- Suscripción: un código de suscriptor, muchos cobros, un solo acceso que se va extendiendo.
create function hotmart_subscription(ev text, d jsonb, at_ timestamptz, mail text, sub text, offer public.hotmart_offers) returns text
language plpgsql set search_path = '' as $$
declare
  tx text := d #>> '{purchase,transaction}';
  next_ timestamptz := public.hm_time(coalesce(d #> '{purchase,date_next_charge}', d #> '{subscription,date_next_charge}', d -> 'date_next_charge'));
  until_ timestamptz := coalesce(next_, coalesce(public.hm_time(d #> '{purchase,approved_date}'), at_) + coalesce(offer.valid_for, interval '1 month')) + public.hm_grace();
  e public.entitlements;
begin
  select * into e from public.entitlements where source = 'hotmart' and ref = sub for update;

  if ev = 'PURCHASE_APPROVED' or (ev = 'PURCHASE_COMPLETE' and e.id is null) then
    if e.id is null then
      insert into public.entitlements (buyer_email, product_key, source, kind, ref, last_transaction, state, valid_until, last_event_at)
        values (mail, offer.product_key, 'hotmart', 'subscription', sub, tx, 'active', until_, at_);
    elsif at_ >= e.last_event_at then
      update public.entitlements set state = 'active', last_transaction = tx, last_event_at = at_, updated_at = now(),
        valid_until = case when e.state = 'revoked' then until_ else greatest(e.valid_until, until_) end where id = e.id;
    elsif e.state <> 'revoked' then -- un cobro que llega tarde extiende, sin cambiar lo que pasó después
      update public.entitlements set valid_until = greatest(e.valid_until, until_), last_transaction = coalesce(e.last_transaction, tx), updated_at = now() where id = e.id;
    else return 'stale';
    end if;
    return 'applied';
  end if;

  if ev in ('PURCHASE_REFUNDED', 'PURCHASE_CHARGEBACK') then
    if d #>> '{purchase,status}' = 'PARTIALLY_REFUNDED' then return 'review'; end if;
    if e.id is null then
      insert into public.entitlements (buyer_email, product_key, source, kind, ref, last_transaction, state, valid_until, last_event_at)
        values (mail, offer.product_key, 'hotmart', 'subscription', sub, tx, 'revoked', at_, at_);
    elsif e.last_transaction is distinct from tx then return 'review'; -- devolvieron un cobro anterior
    elsif e.state = 'revoked' then return 'ignored';
    else update public.entitlements set state = 'revoked', valid_until = at_, last_event_at = greatest(at_, last_event_at), updated_at = now() where id = e.id;
    end if;
    return 'applied';
  end if;

  if ev = 'SUBSCRIPTION_CANCELLATION' then -- conserva lo ya pagado
    if e.id is null then
      insert into public.entitlements (buyer_email, product_key, source, kind, ref, state, valid_until, last_event_at)
        values (mail, offer.product_key, 'hotmart', 'subscription', sub, 'canceled', coalesce(next_, at_), at_);
      return 'applied';
    end if;
    if at_ < e.last_event_at then return 'stale'; end if;
    if e.state = 'revoked' then return 'ignored'; end if;
    -- Sin más cobros no hay gracia: dura hasta la fecha que ya estaba pagada.
    update public.entitlements set state = 'canceled', last_event_at = at_, updated_at = now(),
      valid_until = least(e.valid_until, greatest(next_, at_)) where id = e.id;
    return 'applied';
  end if;

  if e.id is null then return case when ev in ('SWITCH_PLAN', 'PURCHASE_PROTEST') then 'review' else 'ignored' end; end if;

  if ev = 'PURCHASE_DELAYED' then -- no pasó el cobro: sigue abierto hasta que termine la gracia
    if at_ < e.last_event_at then return 'stale'; end if;
    if e.state <> 'active' then return 'ignored'; end if;
    update public.entitlements set state = 'past_due', last_event_at = at_, updated_at = now() where id = e.id;
    return 'applied';
  end if;

  if ev in ('SWITCH_PLAN', 'UPDATE_SUBSCRIPTION_CHARGE_DATE') then
    if e.state <> 'active' or next_ is null then return 'review'; end if;
    update public.entitlements set valid_until = greatest(e.valid_until, next_ + public.hm_grace()), updated_at = now() where id = e.id;
    return 'applied';
  end if;

  return case when ev = 'PURCHASE_PROTEST' then 'review' else 'ignored' end;
end $$;

-- La única puerta de entrada. Todo ocurre en una transacción: si algo falla, no queda nada a medias y Hotmart reintenta.
create function process_hotmart_event(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  ev text := p ->> 'event'; d jsonb := p -> 'data';
  at_ timestamptz := public.hm_time(p -> 'creation_date');
  tx text := d #>> '{purchase,transaction}';
  sub text := nullif(coalesce(d #>> '{subscription,subscriber,code}', d #>> '{subscriber,code}', d #>> '{subscription,subscriber_code}'), '');
  mail text := lower(trim(coalesce(d #>> '{buyer,email}', d #>> '{subscriber,email}', d #>> '{subscription,user,email}', '')));
  product bigint := substring(coalesce(d #>> '{product,id}', d #>> '{subscription,product,id}') from '^\d{1,18}$')::bigint;
  code text := coalesce(d #>> '{purchase,offer,code}', '');
  offer public.hotmart_offers; out_ text;
begin
  if at_ is null or coalesce(p ->> 'id', '') = '' or ev is null then raise invalid_parameter_value using message = 'evento incompleto'; end if;
  -- Un evento a la vez por compra, y el mismo evento nunca dos veces.
  perform pg_advisory_xact_lock(hashtextextended('hotmart:' || coalesce(sub, tx, p ->> 'id'), 0));
  if exists (select 1 from public.hotmart_events where id = p ->> 'id' and outcome <> 'unknown_offer') then return 'duplicate'; end if;

  select * into offer from public.hotmart_offers where product_id = product and offer_code in (code, '*')
    order by offer_code = '*' limit 1;
  if offer.product_id is null then out_ := 'unknown_offer';
  elsif sub is not null then out_ := public.hotmart_subscription(ev, d, at_, mail, sub, offer);
  else out_ := public.hotmart_purchase(ev, d, at_, mail, offer);
  end if;

  -- Si quien compró ya tiene cuenta con ese correo confirmado, queda suya de una vez.
  if out_ = 'applied' then
    update public.entitlements e set user_id = u.id from auth.users u
      where e.source = 'hotmart' and e.ref = coalesce(sub, tx) and e.user_id is null
        and lower(u.email) = e.buyer_email and u.email_confirmed_at is not null;
    if mail = '' then out_ := 'review'; end if; -- queda registrada, pero nadie puede reclamarla sola
  end if;

  insert into public.hotmart_events (id, event, created_at, ref, transaction, outcome, payload)
    values (p ->> 'id', ev, at_, coalesce(sub, tx), tx, out_, case when out_ = 'ignored' then p #- '{data,buyer}' else p end)
    on conflict (id) do update set outcome = excluded.outcome;
  return out_;
end $$;

-- Al registrar una oferta que faltaba, lo que ya se había vendido se aplica solo.
create function retry_unknown_offers() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p jsonb; begin
  for p in select payload from public.hotmart_events where outcome = 'unknown_offer' order by created_at loop
    perform public.process_hotmart_event(p);
  end loop;
  return null;
end $$;
create trigger retry after insert or update on hotmart_offers for each statement execute function retry_unknown_offers();

-- Compras hechas con un correo antes de crear la cuenta con ese mismo correo.
create function claim_purchases() returns void
language sql security definer set search_path = '' as $$
  update public.entitlements e set user_id = u.id, updated_at = now() from auth.users u
    where u.id = auth.uid() and u.email_confirmed_at is not null and e.user_id is null and e.buyer_email = lower(u.email)
$$;

-- El plan de quien pregunta, el que dure más; null si nunca compró.
create function my_plan() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e public.entitlements; begin
  if auth.uid() is null then raise insufficient_privilege using message = 'sin sesión'; end if;
  perform public.claim_purchases();
  select * into e from public.entitlements where user_id = auth.uid() and product_key = 'plus'
    order by state <> 'revoked' desc, valid_until desc nulls first limit 1;
  if e.id is null then return null; end if;
  return jsonb_build_object('source', e.source, 'kind', e.kind, 'state', e.state, 'valid_until', e.valid_until,
    'renews_at', case when e.kind = 'subscription' and e.state = 'active' then e.valid_until - public.hm_grace() end);
end $$;

-- Compró con otro correo: entra un momento con ese correo, que prueba que es suyo, y pide un permiso…
create function offer_purchase() returns uuid
language plpgsql security definer set search_path = '' as $$
declare t uuid; begin
  if auth.uid() is null then raise insufficient_privilege using message = 'sin sesión'; end if;
  perform public.claim_purchases();
  if not exists (select 1 from public.entitlements where user_id = auth.uid()) then
    -- Una cuenta de paso que no encontró nada tampoco queda. Una que sí usó la app tiene perfil.
    delete from auth.users u where u.id = auth.uid() and not exists (select 1 from public.profiles p where p.user_id = auth.uid());
    return null;
  end if;
  delete from public.purchase_links where from_user = auth.uid() or expires_at < now();
  insert into public.purchase_links (from_user) values (auth.uid()) returning token into t;
  return t;
end $$;
-- …que su cuenta de siempre usa una sola vez.
create function take_purchase(token uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); from_ uuid; begin
  if me is null then raise insufficient_privilege using message = 'sin sesión'; end if;
  delete from public.purchase_links l where l.token = take_purchase.token and l.expires_at > now() returning l.from_user into from_;
  if from_ is null then return false; end if;
  if from_ = me then return true; end if;
  update public.entitlements set user_id = me, updated_at = now() where user_id = from_;
  -- La cuenta de paso no queda dando vueltas. Una que sí usó la app tiene perfil, y no se toca.
  delete from auth.users u where u.id = from_ and not exists (select 1 from public.profiles p where p.user_id = from_);
  return true;
end $$;

-- Plus de regalo, o para resolver un reclamo. Solo desde el panel de Supabase.
create function gift_plus(email text, until timestamptz default null) returns void
language sql security definer set search_path = '' as $$
  insert into public.entitlements (buyer_email, source, kind, ref, state, valid_until, last_event_at)
    values (lower(trim(email)), 'manual', 'one_time', lower(trim(email)), 'active', until, now())
    on conflict (source, ref) do update set state = 'active', valid_until = excluded.valid_until, last_event_at = now(), updated_at = now()
$$;

revoke execute on function hm_time(jsonb), hm_grace(), claim_purchases(), retry_unknown_offers(), gift_plus(text, timestamptz),
  hotmart_purchase(text, jsonb, timestamptz, text, hotmart_offers), hotmart_subscription(text, jsonb, timestamptz, text, text, hotmart_offers),
  process_hotmart_event(jsonb), my_plan(), offer_purchase(), take_purchase(uuid) from public, anon, authenticated, service_role;
grant execute on function process_hotmart_event(jsonb) to service_role;
grant execute on function my_plan(), offer_purchase(), take_purchase(uuid) to authenticated;
