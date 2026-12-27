-- Enfoque en grupo: salas cortas, sin cuenta. Se entra con un código y un apodo.
-- Nadie lee ni escribe las tablas directo: solo con las funciones de abajo, y cada teléfono cambia solo lo suyo con su llave.
create table rooms (
  code text primary key check (code ~ '^[A-HJKMNP-Z2-9]{5}$'),
  minutes smallint not null check (minutes in (15, 25, 45)),
  host uuid not null, -- la llave de quien la creó
  touches integer not null default 0, -- cuántas veces alguien tocó su planta
  move smallint not null default 0 check (move between 0 and 4), -- el último gesto, para que todas lo repitan
  started_at timestamptz,
  created_at timestamptz not null default now()
);
create table room_members (
  code text not null references rooms on delete cascade,
  key uuid not null default gen_random_uuid(), -- secreta: solo la conoce su teléfono
  seat smallint not null check (seat between 1 and 99),
  name text not null check (char_length(name) between 1 and 16),
  state text not null default 'here' check (state in ('here', 'ready', 'down', 'held', 'up', 'part', 'out', 'done')),
  seen_at timestamptz not null default now(),
  primary key (code, key),
  unique (code, seat)
);
create index on rooms (created_at);
alter table rooms enable row level security;
alter table room_members enable row level security;
revoke all on rooms, room_members from anon, authenticated;

create function room_name(raw text) returns text
language sql immutable set search_path = '' as $$
  select btrim(left(btrim(regexp_replace(coalesce(raw, ''), '[[:cntrl:][:space:]]+', ' ', 'g')), 16))
$$;
-- Lo que ve la sala. Nunca lleva llaves.
create function room_view(code_ text, key_ uuid) returns jsonb
language sql security definer set search_path = '' as $$
  select jsonb_build_object('code', r.code, 'minutes', r.minutes, 'host', r.host = key_, 'touches', r.touches, 'move', r.move,
    'started_at', round(extract(epoch from r.started_at) * 1000), 'now', round(extract(epoch from clock_timestamp()) * 1000),
    'members', (select jsonb_agg(jsonb_build_object('seat', m.seat, 'name', m.name, 'state', m.state, 'me', m.key = key_,
      'quiet', round(extract(epoch from now() - m.seen_at))) order by m.seat) from public.room_members m where m.code = r.code))
  from public.rooms r where r.code = code_
$$;
-- Un día como máximo.
create function room_sweep() returns void
language sql security definer set search_path = '' as $$
  delete from public.rooms where created_at < now() - interval '24 hours'
$$;

create function room_open(minutes_ integer, name_ text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  letters constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  key_ uuid := gen_random_uuid(); code_ text; bytes bytea;
begin
  perform public.room_sweep();
  -- Un tope para que nadie llene la base creando salas.
  if (select count(*) from public.rooms) >= 5000 then return jsonb_build_object('error', 'busy'); end if;
  loop
    bytes := uuid_send(gen_random_uuid());
    select string_agg(substr(letters, get_byte(bytes, i) % 31 + 1, 1), '') into code_ from generate_series(0, 4) i;
    insert into public.rooms (code, minutes, host) values (code_, minutes_, key_) on conflict do nothing;
    exit when found;
  end loop;
  insert into public.room_members (code, key, seat, name) values (code_, key_, 1, public.room_name(name_));
  return jsonb_build_object('key', key_, 'room', public.room_view(code_, key_));
end $$;

create function room_join(code_ text, name_ text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.rooms; key_ uuid := gen_random_uuid();
begin
  select * into r from public.rooms where code = code_ and created_at > now() - interval '24 hours' for update; -- dos a la vez no pasan del tope
  if r.code is null then return jsonb_build_object('error', 'missing'); end if;
  if r.started_at is not null then return jsonb_build_object('error', 'started'); end if;
  -- Quien cerró la app sin salir no ocupa un lugar para siempre.
  delete from public.room_members where code = code_ and key <> r.host and seen_at < now() - interval '10 minutes';
  if (select count(*) from public.room_members where code = code_) >= 6 then return jsonb_build_object('error', 'full'); end if;
  insert into public.room_members (code, key, seat, name)
    values (code_, key_, (select coalesce(max(seat), 0) + 1 from public.room_members where code = code_), public.room_name(name_));
  return jsonb_build_object('key', key_, 'room', public.room_view(code_, key_));
end $$;

-- Dice cómo está este teléfono y devuelve cómo están todos. null: la sala ya no existe, o ya no está en ella.
create function room_sync(code_ text, key_ uuid, state_ text, move_ integer default null, start_ boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  update public.room_members set state = state_, seen_at = now() where code = code_ and key = key_;
  if not found then return null; end if;
  if move_ is not null then update public.rooms set touches = touches + 1, move = move_ where code = code_; end if;
  -- Empieza cuando todos están boca abajo, o con un toque de quien la creó. Quien perdió la señal no detiene a los demás.
  update public.rooms r set started_at = now() where r.code = code_ and r.started_at is null
    and (select count(*) from public.room_members m where m.code = code_ and m.seen_at > now() - interval '20 seconds') >= 2
    and ((start_ and r.host = key_)
      or not exists (select 1 from public.room_members m where m.code = code_ and m.seen_at > now() - interval '20 seconds' and m.state <> 'down'));
  return public.room_view(code_, key_);
end $$;

-- Salir antes de empezar. Si era quien la creó, sigue a cargo la persona que llegó después.
create function room_leave(code_ text, key_ uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.rooms where code = code_ and started_at is null for update;
  if not found then return; end if;
  delete from public.room_members where code = code_ and key = key_;
  if not found then return; end if;
  if not exists (select 1 from public.room_members where code = code_) then delete from public.rooms where code = code_;
  else update public.rooms set host = (select key from public.room_members where code = code_ order by seat limit 1) where code = code_ and host = key_; end if;
end $$;

revoke execute on function room_name(text), room_view(text, uuid), room_sweep(), room_open(integer, text), room_join(text, text),
  room_sync(text, uuid, text, integer, boolean), room_leave(text, uuid) from public, anon, authenticated, service_role;
grant execute on function room_open(integer, text), room_join(text, text), room_sync(text, uuid, text, integer, boolean), room_leave(text, uuid) to anon, authenticated;

-- Las viejas se borran solas cada hora, aunque nadie abra otra. Donde no hay reloj de tareas (las pruebas), al abrir la siguiente.
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('room_sweep', '17 * * * *', 'select public.room_sweep()');
  end if;
end $$;
