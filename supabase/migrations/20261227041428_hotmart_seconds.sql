-- Hotmart manda casi todas las fechas en milisegundos, pero la del próximo cobro de una cancelación viene en segundos (10 cifras).
-- Sin leerla, cancelar cerraba Plus ese mismo día en vez de conservar lo ya pagado.
create or replace function hm_time(v jsonb) returns timestamptz
language sql stable set search_path = '' as $$
  select case when v #>> '{}' ~ '^\d{11,}$' then to_timestamp((v #>> '{}')::numeric / 1000)
              when v #>> '{}' ~ '^\d{10}$' then to_timestamp((v #>> '{}')::numeric)
              when v #>> '{}' ~ '^\d{4}-\d\d-\d\dT' then (v #>> '{}')::timestamptz end
$$;
