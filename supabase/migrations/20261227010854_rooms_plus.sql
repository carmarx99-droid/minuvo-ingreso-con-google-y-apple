-- Crear una sala es de Plus, y lo decide la base. Unirse sigue abierto a cualquiera con el código, sin cuenta.
-- La sala no guarda quién la creó: solo se mira el acceso en ese momento.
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
  insert into public.room_members (code, key, seat, name) values (code_, key_, 1, public.room_name(name_));
  return jsonb_build_object('key', key_, 'room', public.room_view(code_, key_));
end $$;
revoke execute on function room_open(integer, text) from public, anon;
