-- Versión 1.0.0: autorización de datos, administración y datos de lanzamiento.

-- ---------- Autorizaciones (Ley 1581 de 2012) ----------
-- Un renglón por decisión, nunca se edita: es la prueba de qué se autorizó, cuándo y con qué texto.
create table consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('adult', 'data', 'sensitive')),
  granted boolean not null,
  version text not null check (char_length(version) between 1 and 20), -- el texto que leyó
  at timestamptz not null default now()
);
create index on consents (user_id, kind, id desc);
alter table consents enable row level security;
revoke all on consents from anon, authenticated;
grant select on consents to authenticated; -- se escribe solo con las funciones de abajo
create policy own_read on consents for select to authenticated using (user_id = (select auth.uid()));

-- La última decisión de esa persona; null si nunca respondió.
create function consent_of(uid uuid, what text) returns boolean
language sql stable security definer set search_path = '' as $$
  select granted from public.consents where user_id = uid and kind = what order by id desc limit 1
$$;
-- Mayor de edad y tratamiento de datos: las dos juntas o ninguna.
create function give_consent(version_ text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise insufficient_privilege using message = 'sin sesión'; end if;
  insert into public.consents (user_id, kind, granted, version) values (auth.uid(), 'adult', true, version_), (auth.uid(), 'data', true, version_);
end $$;
-- Ánimo, energía y notas: aparte y opcional. Retirarla borra de la nube lo que cubría.
create function set_sensitive(on_ boolean, version_ text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise insufficient_privilege using message = 'sin sesión'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
  if public.consent_of(auth.uid(), 'sensitive') is distinct from on_ then
    insert into public.consents (user_id, kind, granted, version) values (auth.uid(), 'sensitive', on_, version_);
  end if;
  if not on_ then
    delete from public.day_states where user_id = auth.uid();
    delete from public.notes where user_id = auth.uid();
    delete from public.weekly_reviews where user_id = auth.uid();
  end if;
end $$;

-- Ninguna versión de la app puede guardar sin autorización: lo decide la base.
create function need_consent() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0)); -- el mismo de sync_touch: retirar un permiso y subir algo no se cruzan
  if public.consent_of(new.user_id, tg_argv[0]) is not true then raise insufficient_privilege using message = 'falta la autorización: ' || tg_argv[0]; end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array public.sync_tables() loop
    execute format('create trigger consent before insert or update on public.%I for each row execute function public.need_consent(%L)', t,
      case when t in ('day_states', 'notes', 'weekly_reviews') then 'sensitive' else 'data' end);
  end loop;
end $$;

-- ---------- Plus: solo con un acceso vigente ----------
create or replace function plus_open(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.entitlements where user_id = uid and product_key = 'plus' and state <> 'revoked' and (valid_until is null or valid_until > now()))
$$;
alter table app_config drop column sale_open;

-- ---------- Apariencia ----------
-- El ambiente y la escena viajan con la cuenta, como el estilo.
alter table profiles
  add column ambient text not null default 'daylight' check (ambient in ('daylight', 'linen', 'cafe', 'forest', 'plum', 'ink')),
  add column scene text not null default 'greenhouse' check (scene in ('greenhouse', 'pond', 'night', 'forest'));

-- ---------- Datos de lanzamiento ----------
-- Públicos: los ve cualquiera en la app. Solo se aceptan pagos en Hotmart, aunque alguien entrara al panel.
alter table app_config
  add column checkout_year text check (checkout_year ~ '^https://([a-z0-9-]+\.)*hotmart\.com/\S+$' and char_length(checkout_year) <= 300),
  add column checkout_month text check (checkout_month ~ '^https://([a-z0-9-]+\.)*hotmart\.com/\S+$' and char_length(checkout_month) <= 300),
  -- El Pase Fundador es opcional y de un solo pago. Sin enlace no se muestra.
  add column checkout_founder text check (checkout_founder ~ '^https://([a-z0-9-]+\.)*hotmart\.com/\S+$' and char_length(checkout_founder) <= 300),
  add column founder_price numeric(8, 2) check (founder_price between 1 and 9999),
  add column owner jsonb not null default '{}' check (jsonb_typeof(owner) = 'object' and pg_column_size(owner) < 4000); -- quién responde por los datos
create function launch_settings() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('year', checkout_year, 'month', checkout_month, 'founder', checkout_founder, 'founder_price', founder_price, 'owner', owner) from public.app_config
$$;

-- ---------- Administración ----------
-- Nadie la lee ni la escribe desde la app: solo `make_admin`, desde el panel de Supabase.
create table staff (
  user_id uuid primary key references auth.users on delete cascade,
  is_admin boolean not null default false,
  updated_at timestamptz not null default now()
);
create table admin_log ( -- quién cambió qué
  id bigint generated always as identity primary key,
  at timestamptz not null default now(), admin text not null,
  action text not null, email text, detail text
);
alter table staff     enable row level security;
alter table admin_log enable row level security;
revoke all on staff, admin_log from anon, authenticated;

create function make_admin(email text, on_ boolean default true) returns text
language plpgsql security definer set search_path = '' as $$
declare u uuid := (select id from auth.users x where lower(x.email) = lower(trim(make_admin.email)) and x.email_confirmed_at is not null); begin
  if u is null then return 'Ese correo todavía no tiene cuenta. Entra una vez a la app con él y repite.'; end if;
  insert into public.staff (user_id, is_admin) values (u, on_) on conflict (user_id) do update set is_admin = excluded.is_admin, updated_at = now();
  return case when on_ then 'Listo. Cierra y abre la app: Administración aparece en Más.' else 'Listo. Ese correo ya no administra.' end;
end $$;
create function i_am_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select is_admin from public.staff where user_id = auth.uid()), false)
$$;
-- Lo que la app necesita saber de su cuenta: qué autorizó, con qué texto, y si administra.
create function my_account() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'data', coalesce(public.consent_of(auth.uid(), 'data') and public.consent_of(auth.uid(), 'adult'), false),
    'version', (select version from public.consents where user_id = auth.uid() and kind = 'data' order by id desc limit 1),
    'sensitive', public.consent_of(auth.uid(), 'sensitive'),
    'admin', public.i_am_admin())
$$;
create function require_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.i_am_admin() then raise insufficient_privilege using message = 'solo administración'; end if;
end $$;
create function admin_note(action text, email text, detail text) returns void
language sql security definer set search_path = '' as $$
  insert into public.admin_log (admin, action, email, detail) select u.email, action, admin_note.email, detail from auth.users u where u.id = auth.uid()
$$;

-- Todo sobre un correo: su cuenta, si la tiene, y cada acceso, también los comprados sin cuenta.
create function admin_person(mail text) returns jsonb
language sql stable security definer set search_path = '' as $$
  with u as (select id, created_at, last_sign_in_at from auth.users where lower(email) = mail),
  e as (select * from public.entitlements where product_key = 'plus' and (user_id = (select id from u) or buyer_email = mail)),
  open_ as (select * from e where state <> 'revoked' and (valid_until is null or valid_until > now()))
  select jsonb_build_object('email', mail, 'account', exists (select 1 from u), 'since', (select created_at from u), 'seen', (select last_sign_in_at from u),
    'plus', exists (select 1 from open_),
    'until', (select valid_until from open_ order by valid_until desc nulls first limit 1),
    'access', coalesce((select jsonb_agg(jsonb_build_object('source', source, 'kind', kind, 'state', state, 'valid_until', valid_until, 'ref', ref, 'buyer', buyer_email, 'updated_at', updated_at)
      order by state <> 'revoked' desc, valid_until desc nulls first) from e), '[]'))
$$;

create function admin_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return (
    with e as (select *, coalesce(user_id::text, buyer_email) who, state <> 'revoked' and (valid_until is null or valid_until > now()) as is_open from public.entitlements where product_key = 'plus')
    select jsonb_build_object(
      'users', (select count(*) from auth.users),
      'plus', count(distinct who) filter (where is_open),
      'grace', count(distinct who) filter (where is_open and state = 'past_due'),
      'canceled', count(distinct who) filter (where state = 'canceled'),
      'refunded', (select count(distinct ref) from public.hotmart_events where event in ('PURCHASE_REFUNDED', 'PURCHASE_CHARGEBACK') and outcome = 'applied'),
      'unclaimed', count(distinct who) filter (where is_open and user_id is null),
      'waiting', (select count(*) from public.hotmart_events where outcome in ('review', 'unknown_offer')),
      'products', (select coalesce(jsonb_agg(distinct product_id), '[]') from public.hotmart_offers))
    from e);
end $$;

create function admin_find(q text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare needle text := lower(trim(q)); begin
  perform public.require_admin();
  if char_length(needle) < 3 then return '[]'; end if;
  return (select coalesce(jsonb_agg(public.admin_person(m) order by m), '[]') from (
    select distinct m from (select lower(email) m from auth.users union select buyer_email from public.entitlements) x
      where position(needle in m) > 0 order by m limit 20) y);
end $$;

-- Da Plus o corre su fecha. Vale también para un correo sin cuenta: se abre cuando entre con él.
create function admin_plus(mail text, until timestamptz) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  mail := lower(trim(mail));
  if mail !~ '^\S+@\S+\.\S+$' or char_length(mail) > 200 then raise invalid_parameter_value using message = 'correo inválido'; end if;
  if until is null or until <= now() or until > now() + interval '20 years' then raise invalid_parameter_value using message = 'fecha inválida'; end if;
  perform public.gift_plus(mail, until);
  update public.entitlements e set user_id = u.id from auth.users u
    where e.source = 'manual' and e.ref = mail and e.user_id is null and lower(u.email) = mail and u.email_confirmed_at is not null;
  perform public.admin_note('plus', mail, to_char(until at time zone 'America/Bogota', 'YYYY-MM-DD'));
  return public.admin_person(mail);
end $$;

-- Cierra todos sus accesos. No toca lo que guardó ni cancela el cobro en Hotmart.
create function admin_revoke(mail text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  mail := lower(trim(mail));
  update public.entitlements e set state = 'revoked', valid_until = now(), updated_at = now()
    where e.product_key = 'plus' and e.state <> 'revoked' and (e.buyer_email = mail or e.user_id = (select id from auth.users where lower(email) = mail));
  perform public.admin_note('revoke', mail, null);
  return public.admin_person(mail);
end $$;

create function admin_events() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return jsonb_build_object(
    'events', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (
      select id, event, created_at, received_at, outcome, ref, nullif(coalesce(payload #>> '{data,buyer,email}', payload #>> '{data,subscriber,email}', payload #>> '{data,subscription,user,email}'), '') as email,
        payload #>> '{data,purchase,price,value}' as value, payload #>> '{data,purchase,price,currency_value}' as currency, payload #>> '{data,product,id}' as product
        from public.hotmart_events order by received_at desc, id limit 50) x),
    'actions', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (select at, admin, action, email, detail from public.admin_log order by id desc limit 20) x));
end $$;

-- Lo que no llega no cambia; lo que llega vacío se borra.
create function admin_launch(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o jsonb := '{}'; k text; begin
  perform public.require_admin();
  foreach k in array array['name', 'nit', 'city', 'address', 'phone', 'email', 'since', 'site'] loop
    if char_length(coalesce(p #>> array['owner', k], '')) > 200 then raise invalid_parameter_value using message = 'demasiado largo: ' || k; end if;
    if nullif(trim(p #>> array['owner', k]), '') is not null then o := o || jsonb_build_object(k, trim(p #>> array['owner', k])); end if;
  end loop;
  update public.app_config set
    checkout_year = case when p ? 'year' then nullif(trim(p ->> 'year'), '') else checkout_year end,
    checkout_month = case when p ? 'month' then nullif(trim(p ->> 'month'), '') else checkout_month end,
    checkout_founder = case when p ? 'founder' then nullif(trim(p ->> 'founder'), '') else checkout_founder end,
    founder_price = case when p ? 'founder_price' then nullif(trim(p ->> 'founder_price'), '')::numeric else founder_price end,
    owner = case when p ? 'owner' then o else owner end
    where id;
  if nullif(trim(p ->> 'product'), '') is not null then
    if p ->> 'product' !~ '^\s*\d{1,18}\s*$' then raise invalid_parameter_value using message = 'el producto es un número'; end if;
    insert into public.hotmart_offers (product_id) values ((p ->> 'product')::bigint) on conflict do nothing;
  end if;
  perform public.admin_note('launch', null, null);
  return public.launch_settings();
end $$;

revoke execute on function consent_of(uuid, text), my_account(), give_consent(text), set_sensitive(boolean, text), need_consent(), launch_settings(),
  make_admin(text, boolean), i_am_admin(), require_admin(), admin_note(text, text, text), admin_person(text), admin_overview(), admin_find(text),
  admin_plus(text, timestamptz), admin_revoke(text), admin_events(), admin_launch(jsonb) from public, anon, authenticated, service_role;
grant execute on function launch_settings() to anon, authenticated;
-- Las de administración las puede llamar cualquiera con sesión y todas empiezan por preguntar si administra.
grant execute on function my_account(), give_consent(text), set_sensitive(boolean, text), i_am_admin(), admin_overview(), admin_find(text),
  admin_plus(text, timestamptz), admin_revoke(text), admin_events(), admin_launch(jsonb) to authenticated;
