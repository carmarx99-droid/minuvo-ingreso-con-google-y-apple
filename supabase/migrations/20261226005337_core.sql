-- Supabase da permisos a toda tabla, secuencia o función nueva. Aquí nada se abre solo: cada permiso se da a mano.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;

create type item_kind   as enum ('task', 'habit');
create type energy      as enum ('low', 'medium', 'high');
create type done_level  as enum ('micro', 'full');
create type focus_kind  as enum ('timer', 'breathe', 'routine');
create type card_answer as enum ('again', 'hard', 'good');
create sequence sync_rev;

-- El cliente crea id, created_at y updated_at. El servidor asigna rev.
-- La clave es (user_id, id): una copia llevada a otra cuenta conserva sus identificadores sin chocar con la primera.
create table profiles (
  id uuid not null references auth.users on delete cascade,
  user_id uuid not null, primary key (user_id, id), check (id = user_id),
  timezone text not null default 'UTC',
  locale text not null default 'es',
  readable_mode boolean not null default false,
  style text not null default 'companion' check (style in ('companion', 'text')),
  companion jsonb not null default '{}' check (jsonb_typeof(companion) = 'object'), -- cómo viste la mascota
  modules jsonb not null default '{"level": "essential", "changes": {}}' check (jsonb_typeof(modules) = 'object'),
  closing_from text not null default '19:00' check (closing_from ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  review_day smallint not null default 0 check (review_day between 0 and 6), -- 0 = domingo
  review_questions jsonb check (jsonb_typeof(review_questions) = 'array' and jsonb_array_length(review_questions) between 1 and 10), -- null: las de siempre
  created_at timestamptz not null, updated_at timestamptz not null,
  deleted_at timestamptz, rev bigint not null default 0
);
create table areas (
  id uuid not null,
  user_id uuid not null references auth.users on delete cascade,
  primary key (user_id, id),
  name text not null check (char_length(name) between 1 and 60),
  color text, position double precision not null default 0,
  created_at timestamptz not null, updated_at timestamptz not null,
  deleted_at timestamptz, rev bigint not null default 0
);
create table systems (
  id uuid not null,
  user_id uuid not null references auth.users on delete cascade,
  primary key (user_id, id),
  area_id uuid, -- null: todavía sin área
  name text not null check (char_length(name) between 1 and 80),
  cue text,     -- "después de cepillarme"
  position double precision not null default 0, paused_at timestamptz,
  created_at timestamptz not null, updated_at timestamptz not null,
  deleted_at timestamptz, rev bigint not null default 0,
  foreign key (user_id, area_id) references areas (user_id, id)
);
create table items (
  id uuid not null,
  user_id uuid not null references auth.users on delete cascade,
  primary key (user_id, id),
  system_id uuid, -- null: bandeja de entrada
  kind item_kind not null,
  title text not null check (char_length(title) between 1 and 200),
  micro_action text not null check (char_length(trim(micro_action)) between 1 and 140),
  micro_seconds smallint not null default 120 check (micro_seconds between 10 and 120),
  energy_level energy not null default 'medium', -- la que pide la versión completa
  target_value numeric check (target_value > 0), unit text,
  weekdays smallint[], -- 0 = domingo. Solo hábitos
  identity text check (identity is null or (kind = 'habit' and char_length(identity) between 1 and 60)), -- «alguien que lee»
  history jsonb,       -- desde cuándo rige cada programación o pausa. Solo hábitos
  due_on date,         -- solo tareas
  position double precision not null default 0, paused_at timestamptz,
  created_at timestamptz not null, updated_at timestamptz not null,
  deleted_at timestamptz, rev bigint not null default 0,
  foreign key (user_id, system_id) references systems (user_id, id),
  check (kind = 'habit' or weekdays is null),
  check ((kind = 'habit') = (history is not null)),
  check (kind = 'task' or due_on is null),
  check (weekdays <@ array[0,1,2,3,4,5,6]::smallint[])
);
create table item_logs (
  id uuid not null, -- uuid v5 de item_id + local_date
  user_id uuid not null references auth.users on delete cascade,
  primary key (user_id, id),
  item_id uuid not null,
  local_date date not null, -- día local de la persona, no UTC
  level done_level not null, value numeric,
  created_at timestamptz not null, updated_at timestamptz not null,
  deleted_at timestamptz, rev bigint not null default 0,
  unique (user_id, item_id, local_date),
  foreign key (user_id, item_id) references items (user_id, id)
);
create table day_states (
  id uuid not null, -- uuid v5 de user_id + local_date
  user_id uuid not null references auth.users on delete cascade,
  primary key (user_id, id),
  local_date date not null,
  energy energy, -- la de la mañana
  mood smallint check (mood between 1 and 5),
  rested boolean not null default false, -- descanso elegido: no cuenta como fallo
  mission_id uuid,
  closing_energy smallint check (closing_energy between 1 and 5), -- cómo terminó el día
  good_things text[] not null default '{}' check (cardinality(good_things) <= 3),
  closed_at timestamptz,
  created_at timestamptz not null, updated_at timestamptz not null,
  deleted_at timestamptz, rev bigint not null default 0,
  unique (user_id, local_date),
  foreign key (user_id, mission_id) references items (user_id, id)
);
create table notes ( -- pendientes e ideas
  id uuid not null,
  user_id uuid not null references auth.users on delete cascade,
  primary key (user_id, id),
  text text not null check (char_length(text) between 1 and 300),
  created_at timestamptz not null, updated_at timestamptz not null,
  deleted_at timestamptz, rev bigint not null default 0
);
create table routines (
  id uuid not null, -- uuid v5 de user_id + template si salió de un ejemplo
  user_id uuid not null references auth.users on delete cascade,
  primary key (user_id, id),
  name text not null check (char_length(name) between 1 and 60),
  steps jsonb not null check (jsonb_typeof(steps) = 'array' and jsonb_array_length(steps) <= 12),
  position double precision not null default 0, template text,
  created_at timestamptz not null, updated_at timestamptz not null,
  deleted_at timestamptz, rev bigint not null default 0,
  unique (user_id, template)
);
create table focus_sessions (
  id uuid not null, -- lo crea el teléfono al empezar: terminarla dos veces no la duplica
  user_id uuid not null references auth.users on delete cascade,
  primary key (user_id, id),
  kind focus_kind not null, title text check (char_length(title) <= 200),
  item_id uuid, local_date date not null,
  started_at timestamptz not null, ended_at timestamptz not null, check (ended_at >= started_at),
  planned_seconds int not null check (planned_seconds > 0),
  done_seconds int not null check (done_seconds between 60 and 86400),
  strict boolean not null default false,
  dried boolean not null default false, -- salió en modo estricto; los minutos cuentan igual
  created_at timestamptz not null, updated_at timestamptz not null,
  deleted_at timestamptz, rev bigint not null default 0,
  foreign key (user_id, item_id) references items (user_id, id),
  check (strict or not dried)
);
create table paths (
  id uuid not null, -- uuid v5 de user_id + template si salió de un ejemplo
  user_id uuid not null references auth.users on delete cascade,
  primary key (user_id, id),
  name text not null check (char_length(name) between 1 and 60),
  note text not null default '' check (char_length(note) <= 140), color text not null,
  steps jsonb not null check (jsonb_typeof(steps) = 'array' and jsonb_array_length(steps) between 1 and 60),
  started_on date, position double precision not null default 0, template text,
  created_at timestamptz not null, updated_at timestamptz not null,
  deleted_at timestamptz, rev bigint not null default 0,
  unique (user_id, template)
);
create table path_steps (
  id uuid not null, -- uuid v5 de path_id + step_id
  user_id uuid not null references auth.users on delete cascade,
  primary key (user_id, id),
  path_id uuid not null, step_id text not null, local_date date not null,
  created_at timestamptz not null, updated_at timestamptz not null,
  deleted_at timestamptz, rev bigint not null default 0,
  unique (user_id, path_id, step_id),
  foreign key (user_id, path_id) references paths (user_id, id)
);
create table cards (
  id uuid not null,
  user_id uuid not null references auth.users on delete cascade,
  primary key (user_id, id),
  front text not null check (char_length(front) between 1 and 300),
  back text not null check (char_length(back) between 1 and 500),
  topic text check (char_length(topic) <= 40),
  box smallint not null default 0 check (box between 0 and 5), due_on date not null,
  created_at timestamptz not null, updated_at timestamptz not null,
  deleted_at timestamptz, rev bigint not null default 0
);
create table card_reviews (
  id uuid not null, -- uuid v5 de card_id + local_date
  user_id uuid not null references auth.users on delete cascade,
  primary key (user_id, id),
  card_id uuid not null, local_date date not null, answer card_answer not null, -- la primera del día
  created_at timestamptz not null, updated_at timestamptz not null,
  deleted_at timestamptz, rev bigint not null default 0,
  unique (user_id, card_id, local_date),
  foreign key (user_id, card_id) references cards (user_id, id)
);
create table postcards (
  id uuid not null, -- uuid v5 de user_id + postcard
  user_id uuid not null references auth.users on delete cascade,
  primary key (user_id, id),
  postcard text not null, dates date[] not null check (cardinality(dates) >= 1),
  seen boolean not null default false,
  created_at timestamptz not null, updated_at timestamptz not null,
  deleted_at timestamptz, rev bigint not null default 0,
  unique (user_id, postcard)
);

create table dates (
  id uuid not null,
  user_id uuid not null references auth.users on delete cascade,
  primary key (user_id, id),
  title text not null check (char_length(title) between 1 and 80),
  on_date date not null, at_time text check (at_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'), yearly boolean not null default false,
  created_at timestamptz not null, updated_at timestamptz not null,
  deleted_at timestamptz, rev bigint not null default 0
);
create table goals (
  id uuid not null,
  user_id uuid not null references auth.users on delete cascade,
  primary key (user_id, id),
  name text not null check (char_length(name) between 1 and 80), why text not null default '' check (char_length(why) <= 200),
  target numeric check (target > 0), unit text not null default '' check (char_length(unit) <= 20),
  amount numeric not null default 0, -- lo sumado a mano; lo del hábito se cuenta desde item_logs
  habit_id uuid, counts_from date,
  steps jsonb not null default '[]' check (jsonb_typeof(steps) = 'array' and jsonb_array_length(steps) <= 30),
  due_on date, achieved_on date, position double precision not null default 0,
  created_at timestamptz not null, updated_at timestamptz not null,
  deleted_at timestamptz, rev bigint not null default 0,
  foreign key (user_id, habit_id) references items (user_id, id)
);
create table weekly_reviews (
  id uuid not null, -- uuid v5 de user_id + week
  user_id uuid not null references auth.users on delete cascade,
  primary key (user_id, id),
  week date not null check (extract(isodow from week) = 1), -- el lunes
  answers jsonb not null default '[]' check (jsonb_typeof(answers) = 'array'), closed_at timestamptz,
  created_at timestamptz not null, updated_at timestamptz not null,
  deleted_at timestamptz, rev bigint not null default 0,
  unique (user_id, week)
);

-- Gana la edición más reciente; una escritura vieja se ignora sin error.
create function sync_touch() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.updated_at <= old.updated_at then return null; end if;
    new.user_id := old.user_id;
    new.created_at := old.created_at;
  end if;
  if pg_column_size(new) > 131072 then raise check_violation using message = 'fila demasiado grande'; end if;
  -- Una escritura a la vez por persona: así `rev` se confirma en orden y traer desde el último nunca se salta una fila.
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  new.updated_at := least(new.updated_at, now() + interval '5 minutes');
  new.rev := nextval('public.sync_rev');
  return new;
end $$;

revoke execute on function sync_touch() from public, anon, authenticated;

-- En el orden en que se pueden guardar sin romper relaciones. Igual que TABLES en src/data/repo.ts.
create function sync_tables() returns text[]
language sql immutable set search_path = '' as $$ select array['profiles', 'areas', 'systems', 'items', 'item_logs', 'day_states', 'notes', 'routines', 'focus_sessions', 'paths', 'path_steps', 'cards', 'card_reviews', 'postcards', 'dates', 'goals', 'weekly_reviews'] $$;

do $$ declare t text; begin
  foreach t in array sync_tables() loop
    execute format('create trigger touch before insert or update on %I for each row execute function sync_touch()', t);
    execute format('create index on %I (user_id, rev)', t);
    execute format('alter table %I enable row level security', t);
    execute format('create policy own_read on %I for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format('create policy own_add on %I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format('create policy own_edit on %I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on %I from anon, authenticated', t);
    execute format('grant select, insert, update on %I to authenticated', t); -- sin delete
  end loop;
end $$;
