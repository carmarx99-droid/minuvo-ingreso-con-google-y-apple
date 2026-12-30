-- Modo Estricto: un compromiso firmado por un número de días. Cómo va no se guarda: la app lo calcula con las marcas.
create table commitments (
  id uuid not null, -- la prueba de 7 días es un uuid v5 de user_id: una sola por persona
  user_id uuid not null references auth.users on delete cascade,
  primary key (user_id, id),
  starts_on date not null,
  days smallint not null check (days in (7, 30, 60, 90)),
  time_zone text not null check (length(time_zone) between 1 and 64),
  habits jsonb not null default '[]' check (jsonb_typeof(habits) = 'array'), -- como quedaron en la firma
  quit_asked_at timestamptz, closed_at timestamptz,
  created_at timestamptz not null, updated_at timestamptz not null,
  deleted_at timestamptz, rev bigint not null default 0
);

-- Igual que TABLES en src/data/repo.ts.
create or replace function sync_tables() returns text[]
language sql immutable set search_path = '' as $$ select array['profiles', 'areas', 'systems', 'items', 'item_logs', 'day_states', 'notes', 'routines', 'focus_sessions', 'paths', 'path_steps', 'cards', 'card_reviews', 'postcards', 'dates', 'goals', 'weekly_reviews', 'commitments'] $$;

-- Lo mismo que cada tabla que se sincroniza: gana lo más reciente, cada quien ve lo suyo, y sin autorización no se guarda.
create trigger touch before insert or update on commitments for each row execute function sync_touch();
create trigger consent before insert or update on commitments for each row execute function need_consent('data');
create index on commitments (user_id, rev);
alter table commitments enable row level security;
create policy own_read on commitments for select to authenticated using (user_id = (select auth.uid()));
create policy own_add on commitments for insert to authenticated with check (user_id = (select auth.uid()));
create policy own_edit on commitments for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on commitments from anon, authenticated;
grant select, insert, update on commitments to authenticated; -- sin delete
