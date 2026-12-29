-- En una sala nadie escribe su nombre: se elige una planta de esta lista. Así nadie lee ahí algo que otra persona quiso escribir.
-- La misma lista está en src/domain/room.ts, y una prueba revisa que sean iguales.
-- Si llega otra cosa (una versión vieja de la app) o esa planta ya está en la sala, toma una libre. Nunca se rechaza a nadie por el nombre.
create function room_plant(wanted text, code_ text) returns text
language sql volatile set search_path = '' as $$
  select p from unnest(array['Menta', 'Helecho', 'Lavanda', 'Bambú', 'Girasol', 'Musgo', 'Orquídea', 'Cactus', 'Trébol', 'Romero', 'Jazmín', 'Canela',
    'Tulipán', 'Salvia', 'Hiedra', 'Loto', 'Albahaca', 'Magnolia', 'Tomillo', 'Amapola', 'Cerezo', 'Nogal', 'Azahar', 'Ceiba']) p
    where not exists (select 1 from public.room_members m where m.code = code_ and m.name = p)
    order by p = btrim(coalesce(wanted, '')) desc, random() limit 1
$$;

create or replace function room_open(minutes_ integer, name_ text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  letters constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  key_ uuid := gen_random_uuid(); code_ text; bytes bytea;
begin
  if auth.uid() is null then raise insufficient_privilege using message = 'sin sesión'; end if;
  if not public.plus_open(auth.uid()) then return jsonb_build_object('error', 'plus'); end if;
  perform public.room_sweep();
  -- Un tope para que nadie llene la base creando salas.
  if (select count(*) from public.rooms) >= 5000 then return jsonb_build_object('error', 'busy'); end if;
  loop
    bytes := uuid_send(gen_random_uuid());
    select string_agg(substr(letters, get_byte(bytes, i) % 31 + 1, 1), '') into code_ from generate_series(0, 4) i;
    insert into public.rooms (code, minutes, host) values (code_, minutes_, key_) on conflict do nothing;
    exit when found;
  end loop;
  insert into public.room_members (code, key, seat, name) values (code_, key_, 1, public.room_plant(name_, code_));
  return jsonb_build_object('key', key_, 'room', public.room_view(code_, key_));
end $$;

create or replace function room_join(code_ text, name_ text) returns jsonb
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
    values (code_, key_, (select coalesce(max(seat), 0) + 1 from public.room_members where code = code_), public.room_plant(name_, code_));
  return jsonb_build_object('key', key_, 'room', public.room_view(code_, key_));
end $$;

drop function room_name(text);
revoke execute on function room_plant(text, text) from public, anon, authenticated, service_role;
