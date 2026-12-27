-- Calificaciones y reseñas. Se envían solo si la persona toca Enviar, con o sin cuenta.
-- No guardan quién fue: el id nace al azar en el teléfono y solo sirve para cambiarla o borrarla.
create table ratings (
  id uuid primary key,
  stars smallint not null check (stars between 1 and 5),
  review text not null default '' check (char_length(review) <= 500),
  may_show boolean not null default false, -- autorizó mostrarla en la página, sin nombre
  version text not null check (char_length(version) between 1 and 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on ratings (created_at);
alter table ratings enable row level security;
revoke all on ratings from anon, authenticated; -- se escribe y se lee solo con las funciones de abajo

-- Sin sesión no hay a quién ponerle un límite: hay un tope diario para todos.
create function send_rating(id_ uuid, stars_ integer, review_ text, show_ boolean, version_ text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.ratings set stars = stars_, review = trim(review_), may_show = show_, version = version_, updated_at = now() where id = id_;
  if found then return; end if;
  perform pg_advisory_xact_lock(hashtextextended('ratings', 0));
  if (select count(*) from public.ratings where created_at > now() - interval '1 day') >= 500 then
    raise program_limit_exceeded using message = 'demasiadas por hoy';
  end if;
  insert into public.ratings (id, stars, review, may_show, version) values (id_, stars_, trim(review_), show_, version_) on conflict (id) do nothing;
end $$;
create function drop_rating(id_ uuid) returns void
language sql security definer set search_path = '' as $$ delete from public.ratings where id = id_ $$;

create function admin_ratings() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return jsonb_build_object(
    'count', (select count(*) from public.ratings),
    'mean', (select round(avg(stars), 1) from public.ratings),
    -- Sin el id: con él se podría cambiar la de otra persona.
    'latest', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from (select stars, review, may_show, created_at from public.ratings order by created_at desc limit 50) x));
end $$;

revoke execute on function send_rating(uuid, integer, text, boolean, text), drop_rating(uuid), admin_ratings() from public, anon, authenticated, service_role;
grant execute on function send_rating(uuid, integer, text, boolean, text), drop_rating(uuid) to anon, authenticated;
grant execute on function admin_ratings() to authenticated;
