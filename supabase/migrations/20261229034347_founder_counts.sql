-- Cupos del Pase Fundador y conteo anónimo de uso. Nada de esto identifica a una persona.

-- ---------- Pase Fundador ----------
-- Veinte cupos. Se cuentan las compras vivas cuya oferta es la del enlace guardado en Administración.
-- Sin enlace, o sin código de oferta en él, devuelve null y la app no ofrece el pase.
create function founder_left() returns int
language sql stable security definer set search_path = '' as $$
  select case when o.code is null then null else greatest(0, 20 - (
      select count(distinct e.ref)::int from public.entitlements e
      join public.hotmart_events h on h.transaction = e.ref
      where e.source = 'hotmart' and e.kind = 'one_time' and e.state <> 'revoked' and h.payload #>> '{data,purchase,offer,code}' = o.code
    )) end
  from (select substring(checkout_founder from '[?&]off=([A-Za-z0-9]+)') as code from public.app_config) o
$$;
revoke execute on function founder_left() from public, anon, authenticated, service_role;

create or replace function launch_settings() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('year', checkout_year, 'month', checkout_month, 'founder', checkout_founder, 'founder_price', founder_price,
    'founder_left', public.founder_left(), 'owner', owner) from public.app_config
$$;

-- ---------- Conteo ----------
-- Solo la suma de cada día por canal y suceso: ni cuentas, ni identificadores, ni direcciones IP.
create table daily_counts (
  day date not null,
  channel text not null,
  event text not null,
  n int not null default 1,
  primary key (day, channel, event)
);
alter table daily_counts enable row level security;
revoke all on daily_counts from anon, authenticated;

-- Los nombres de la lista cierran la puerta a que alguien escriba otra cosa. El tope evita que una fila crezca sin fin.
create function count_event(what text, via text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if what is null or what not in ('page', 'start', 'first_action', 'return', 'saw_plus', 'tap_buy') then return; end if;
  insert into public.daily_counts as c (day, channel, event)
    values ((now() at time zone 'America/Bogota')::date, case when via in ('ig', 'tt', 'fb', 'wa') then via else 'directo' end, what)
    on conflict (day, channel, event) do update set n = c.n + 1 where c.n < 100000;
end $$;

-- Las últimas dos semanas, para Administración.
create function admin_counts() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return (select coalesce(jsonb_agg(jsonb_build_object('channel', channel, 'event', event, 'n', total)), '[]')
    from (select channel, event, sum(n)::int as total from public.daily_counts
          where day > (now() at time zone 'America/Bogota')::date - 14 group by channel, event) x);
end $$;

revoke execute on function count_event(text, text), admin_counts() from public, anon, authenticated, service_role;
grant execute on function count_event(text, text) to anon, authenticated;
grant execute on function admin_counts() to authenticated;
