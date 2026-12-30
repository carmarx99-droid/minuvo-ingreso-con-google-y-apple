-- Tres anuncios se cuentan aparte (`?de=ad1`), para saber cuál trae gente que empieza y compra. Igual que antes: solo sumas por día, sin identificar a nadie.
create or replace function count_event(what text, via text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if what is null or what not in ('page', 'start', 'first_action', 'return', 'saw_plus', 'tap_buy') then return; end if;
  insert into public.daily_counts as c (day, channel, event)
    values ((now() at time zone 'America/Bogota')::date, case when via in ('ig', 'tt', 'fb', 'wa', 'ad1', 'ad2', 'ad3') then via else 'directo' end, what)
    on conflict (day, channel, event) do update set n = c.n + 1 where c.n < 100000;
end $$;
