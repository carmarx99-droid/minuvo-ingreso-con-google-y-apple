-- Conectores: el enlace privado del calendario y el webhook de cada persona. No hay renglón hasta que enciende uno.

-- Un solo renglón, con lo que vale para toda la app.
create table app_config (
  id boolean primary key default true check (id),
  sale_open boolean not null default false
);
insert into app_config default values;

create table connectors (
  user_id uuid primary key references auth.users on delete cascade,
  feed_token text unique check (feed_token ~ '^[0-9a-f]{64}$'), -- la llave del calendario; null = apagado
  hook_url text check (hook_url ~ '^https://' and char_length(hook_url) <= 500),
  hook_on boolean not null default false,
  hook_day date not null default current_date, hook_count int not null default 0, -- envíos de ese día
  updated_at timestamptz not null default now(),
  check (hook_url is not null or not hook_on)
);

alter table app_config enable row level security;
alter table connectors enable row level security;
revoke all on app_config, connectors from anon, authenticated;
-- Solo el dueño lo ve, y nadie lo escribe directo: se cambia con las funciones de abajo.
grant select on connectors to authenticated;
create policy own_read on connectors for select to authenticated using (user_id = (select auth.uid()));

create function plus_open(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select not (select sale_open from public.app_config) or exists (
    select 1 from public.entitlements where user_id = uid and product_key = 'plus' and state <> 'revoked' and (valid_until is null or valid_until > now()))
$$;

-- Lee con los permisos de quien pregunta: la política de arriba decide.
create function my_connectors() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('feed', feed_token, 'hook', hook_url, 'on', hook_on) from public.connectors where user_id = (select auth.uid())
$$;

-- Enciende el calendario con una llave nueva, o lo apaga. Encenderlo otra vez cambia la llave: la anterior deja de servir.
create function set_feed(on_ boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare t text; begin
  if auth.uid() is null then raise insufficient_privilege using message = 'sin sesión'; end if;
  if on_ then t := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''); end if;
  insert into public.connectors (user_id, feed_token) values (auth.uid(), t)
    on conflict (user_id) do update set feed_token = excluded.feed_token, updated_at = now();
  return t;
end $$;

-- `url` vacía lo quita.
create function set_hook(url text, on_ boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise insufficient_privilege using message = 'sin sesión'; end if;
  insert into public.connectors (user_id, hook_url, hook_on) values (auth.uid(), nullif(trim(url), ''), on_ and nullif(trim(url), '') is not null)
    on conflict (user_id) do update set hook_url = excluded.hook_url, hook_on = excluded.hook_on, updated_at = now();
end $$;

-- La dirección a la que toca enviar, o por qué no se envía. La llama la función `relay` con la sesión de la persona.
create function use_hook(test boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.connectors; begin
  if auth.uid() is null then raise insufficient_privilege using message = 'sin sesión'; end if;
  select * into c from public.connectors where user_id = auth.uid() for update;
  if c.hook_url is null or not (c.hook_on or test) then return jsonb_build_object('stop', 'off'); end if;
  if not public.plus_open(c.user_id) then return jsonb_build_object('stop', 'plan'); end if;
  if c.hook_day = current_date and c.hook_count >= 300 then return jsonb_build_object('stop', 'limit'); end if;
  update public.connectors set hook_day = current_date, hook_count = case when c.hook_day = current_date then c.hook_count + 1 else 1 end where user_id = c.user_id;
  return jsonb_build_object('url', c.hook_url);
end $$;

-- Lo que muestra el calendario de esa llave: títulos, fechas y horas, nada más. null si la llave no existe.
-- Solo la llama la función `calendar`, con la clave del servidor.
create function calendar_feed(token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me uuid; list jsonb := '[]'; begin
  select user_id into me from public.connectors where feed_token = token;
  if me is null then return null; end if;
  if public.plus_open(me) then -- sin Plus queda vacío, para que el calendario no muestre un error
    select coalesce(jsonb_agg(to_jsonb(e) order by e.day, e.uid), '[]') into list from (
      select id as uid, 'date' as kind, title, on_date as day, at_time as time, yearly, updated_at as updated
        from public.dates where user_id = me and deleted_at is null
      union all
      select id, 'task', title, due_on, null, false, updated_at
        from public.items i where user_id = me and deleted_at is null and paused_at is null and kind = 'task' and due_on >= current_date - 30
          and not exists (select 1 from public.item_logs l where l.user_id = me and l.item_id = i.id and l.deleted_at is null)
      union all
      select id, 'goal', name, due_on, null, false, updated_at
        from public.goals where user_id = me and deleted_at is null and achieved_on is null and due_on is not null
      limit 2000) e;
  end if;
  return jsonb_build_object('zone', (select timezone from public.profiles where user_id = me limit 1), 'events', list);
end $$;

revoke execute on function plus_open(uuid), my_connectors(), set_feed(boolean), set_hook(text, boolean), use_hook(boolean), calendar_feed(text) from public, anon, authenticated, service_role;
grant execute on function my_connectors(), set_feed(boolean), set_hook(text, boolean), use_hook(boolean) to authenticated;
grant execute on function calendar_feed(text) to service_role;
