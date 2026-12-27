-- Las tres puertas que usa la app. Todas corren con los permisos de quien llama, salvo borrar la cuenta.

-- Guarda un lote en una sola llamada. Una fila que el servidor no acepta no frena a las demás: vuelve en la lista.
-- Solo toca las columnas que llegan, así una versión vieja de la app no borra lo que no conoce.
create function push_changes(changes jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  me uuid := auth.uid();
  refused jsonb := '[]';
  c jsonb; t text; r jsonb; cols text; sets text;
begin
  if me is null then raise insufficient_privilege using message = 'sin sesión'; end if;
  if jsonb_typeof(changes) <> 'array' or jsonb_array_length(changes) > 500 then
    raise invalid_parameter_value using message = 'lote inválido';
  end if;
  for c in select value from jsonb_array_elements(changes) with ordinality order by ordinality loop
    t := c ->> 0;
    r := ((c -> 1) || jsonb_build_object('user_id', me)) - 'rev';
    begin
      if t is null or t <> all (public.sync_tables()) then raise invalid_parameter_value; end if;
      select string_agg(format('%I', attname), ', '),
             string_agg(format('%1$I = excluded.%1$I', attname), ', ') filter (where attname not in ('id', 'user_id', 'created_at'))
        into cols, sets from pg_catalog.pg_attribute
        where attrelid = format('public.%I', t)::regclass and attnum > 0 and not attisdropped and r ? attname::text;
      execute format('insert into public.%1$I (%2$s) select %2$s from jsonb_populate_record(null::public.%1$I, $1) on conflict (user_id, id) do update set %3$s', t, cols, sets)
        using r;
    exception when integrity_constraint_violation or data_exception or insufficient_privilege then
      refused := refused || jsonb_build_array(jsonb_build_array(t, r ->> 'id', sqlstate));
    end;
  end loop;
  return refused;
end $$;

-- Lo que cambió después de `since`, de todas las tablas y en orden.
create function pull_changes(since bigint, max_rows integer default 1000) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare
  page constant integer := least(greatest(max_rows, 1), 1000);
  found_ jsonb; last_ bigint; n integer;
begin
  execute (
    select format('select coalesce(jsonb_agg(jsonb_build_array(t, r) order by rev), ''[]''), max(rev), count(*) from (select * from (%s) u order by rev limit $3) p',
      string_agg(format('(select %1$L::text as t, x.rev, to_jsonb(x) as r from public.%1$I x where x.user_id = $1 and x.rev > $2 order by x.rev limit $3)', t), ' union all '))
    from unnest(public.sync_tables()) t
  ) into found_, last_, n using auth.uid(), since, page;
  return jsonb_build_object('rows', found_, 'cursor', coalesce(last_, since), 'more', n = page);
end $$;

-- Borra a la persona y, en cascada, todo lo suyo.
create function delete_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise insufficient_privilege using message = 'sin sesión'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function sync_tables(), push_changes(jsonb), pull_changes(bigint, integer), delete_account() from public, anon;
grant execute on function sync_tables(), push_changes(jsonb), pull_changes(bigint, integer), delete_account() to authenticated;
