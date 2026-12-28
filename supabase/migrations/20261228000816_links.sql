-- Conectar con permiso: Google Calendar, Outlook y Notion. La persona acepta en la página de cada servicio
-- y la función `connect` guarda aquí la llave que le dieron, sellada. Ni la app ni la persona pueden leerla.

create table links (
  user_id uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('google', 'outlook', 'notion')),
  token text not null, -- sellado con la clave del servidor: solo lo abre la función
  place text, -- el calendario o la página que creó allá
  sent jsonb not null default '{}', -- qué hay allá: { id: [huella, id de allá] }. Nunca el contenido
  state text not null default 'on' check (state in ('on', 'lost')), -- lost: el servicio ya no acepta la llave
  busy_until timestamptz not null default '-infinity', -- dos teléfonos no envían a la vez
  updated_at timestamptz not null default now(),
  primary key (user_id, kind)
);
-- Salió a dar permiso y todavía no vuelve. Un solo uso, media hora. Se guarda la huella, no el valor.
create table link_trips (
  state text primary key check (state ~ '^[0-9a-f]{64}$'),
  user_id uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('google', 'outlook', 'notion')),
  created_at timestamptz not null default now()
);
create index on link_trips (user_id);

alter table links enable row level security;
alter table link_trips enable row level security;
revoke all on links, link_trips from public, anon, authenticated;
grant select, insert, update, delete on links, link_trips to service_role;
-- Cada quien ve cuáles tiene y si siguen vivas, nada más: ni la llave ni lo enviado.
grant select (user_id, kind, state) on links to authenticated;
create policy own_read on links for select to authenticated using (user_id = (select auth.uid()));

create or replace function my_connectors() returns jsonb
language sql stable set search_path = '' as $$
  select case when c.user_id is not null or l.links is not null then
    jsonb_build_object('feed', c.feed_token, 'hook', c.hook_url, 'on', coalesce(c.hook_on, false), 'links', coalesce(l.links, '{}')) end
  from (select (select auth.uid()) as id) me
  left join public.connectors c on c.user_id = me.id
  left join lateral (select jsonb_object_agg(kind, state) as links from public.links where user_id = me.id) l on true
$$;

-- Lo que va a un calendario: títulos, fechas y horas, nada más. Lo usan el enlace privado y los conectados.
create function calendar_of(me uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare list jsonb := '[]'; begin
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
  return jsonb_build_object('zone', (select timezone from public.profiles where user_id = me limit 1), 'events', list);
end $$;
create or replace function calendar_feed(token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me uuid; begin
  select user_id into me from public.connectors where feed_token = token;
  if me is null then return null; end if;
  if public.plus_open(me) then return public.calendar_of(me); end if;
  return jsonb_build_object('zone', null, 'events', '[]'::jsonb); -- sin Plus queda vacío, para que el calendario no muestre un error
end $$;

-- Quién es y si puede usar los conectores. La llama la función `connect` con la sesión de la persona.
create function link_person() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise insufficient_privilege using message = 'sin sesión'; end if;
  return jsonb_build_object('id', auth.uid(), 'plus', public.plus_open(auth.uid()));
end $$;
-- Gasta el viaje: devuelve de quién era y a dónde iba, una sola vez. null si no existe o venció.
create function link_arrive(state_ text) returns jsonb
language sql security definer set search_path = '' as $$
  with gone as (delete from public.link_trips where state = state_ or created_at < now() - interval '30 minutes' returning *)
  select jsonb_build_object('user', user_id, 'kind', kind) from gone where state = state_ and created_at >= now() - interval '30 minutes'
$$;
-- Aparta la conexión un momento para enviar. null: no está, ya no sirve, o la tiene otro teléfono.
create function link_take(uid uuid, kind_ text) returns jsonb
language sql security definer set search_path = '' as $$
  update public.links set busy_until = now() + interval '90 seconds'
    where user_id = uid and kind = kind_ and state = 'on' and busy_until < now()
    returning jsonb_build_object('token', token, 'place', place, 'sent', sent)
$$;

revoke execute on function calendar_of(uuid), link_person(), link_arrive(text), link_take(uuid, text) from public, anon, authenticated, service_role;
grant execute on function link_person() to authenticated;
grant execute on function calendar_of(uuid), link_arrive(text), link_take(uuid, text) to service_role;
