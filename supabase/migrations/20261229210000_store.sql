-- Lo comprado dentro de la app, en App Store y Google Play. Ninguna tienda dice el correo de quien compró: la compra es de una cuenta, no de un correo.
alter table entitlements alter column buyer_email drop not null;
alter table entitlements add constraint buyer_or_store check (buyer_email is not null or source in ('app_store', 'google_play'));

-- Una fila por cuenta y tienda, siempre como la tienda la ve ahora. La llama solo la función `store`, después de preguntar allá.
-- `source_` null: hoy no tiene nada comprado en ninguna. `asked` es cuándo se preguntó: una respuesta vieja no pisa una nueva.
create function store_access(uid uuid, source_ text, state_ text, until_ timestamptz, asked timestamptz) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if source_ is not null and (source_ not in ('app_store', 'google_play') or state_ not in ('active', 'past_due', 'canceled') or until_ is null) then
    raise invalid_parameter_value using message = 'compra incompleta';
  end if;
  perform 1 from auth.users where id = uid for key share;
  if not found then return 'unknown'; end if;
  perform pg_advisory_xact_lock(hashtextextended('store:' || uid, 0));
  update public.entitlements set state = 'revoked', valid_until = least(valid_until, asked), last_event_at = asked, updated_at = now()
    where user_id = uid and source in ('app_store', 'google_play') and source is distinct from source_ and state <> 'revoked' and last_event_at <= asked;
  if source_ is null then return 'none'; end if;
  insert into public.entitlements (user_id, source, kind, ref, state, valid_until, last_event_at)
    values (uid, source_, 'subscription', uid::text, state_::public.access_state, until_, asked)
    on conflict (source, ref) do update set state = excluded.state, valid_until = excluded.valid_until, last_event_at = excluded.last_event_at, updated_at = now()
      where entitlements.last_event_at <= excluded.last_event_at;
  return 'applied';
end $$;

-- La fecha de una tienda ya es la del próximo cobro: no lleva los días de gracia que se le suman a Hotmart.
create or replace function my_plan() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e public.entitlements; begin
  if auth.uid() is null then raise insufficient_privilege using message = 'sin sesión'; end if;
  perform public.claim_purchases();
  select * into e from public.entitlements where user_id = auth.uid() and product_key = 'plus'
    order by state <> 'revoked' desc, valid_until desc nulls first limit 1;
  if e.id is null then return null; end if;
  return jsonb_build_object('source', e.source, 'kind', e.kind, 'state', e.state, 'valid_until', e.valid_until,
    'renews_at', case when e.kind = 'subscription' and e.state = 'active' then
      case when e.source in ('app_store', 'google_play') then e.valid_until else e.valid_until - public.hm_grace() end end);
end $$;

-- «Eliminar cuenta y todos mis datos»: lo de una tienda sin su cuenta no le sirve a nadie, y tampoco queda.
create or replace function delete_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise insufficient_privilege using message = 'sin sesión'; end if;
  delete from public.entitlements where user_id = auth.uid() and source in ('app_store', 'google_play');
  delete from auth.users where id = auth.uid();
end $$;

-- Pasar una compra a otra cuenta es para las de Hotmart. Las de una tienda pasan solas, con «Restaurar compras».
create or replace function offer_purchase() returns uuid
language plpgsql security definer set search_path = '' as $$
declare t uuid; begin
  if auth.uid() is null then raise insufficient_privilege using message = 'sin sesión'; end if;
  perform public.claim_purchases();
  if not exists (select 1 from public.entitlements where user_id = auth.uid() and source not in ('app_store', 'google_play')) then
    -- Una cuenta de paso que no encontró nada tampoco queda. Una que sí usó la app tiene perfil, o una compra de la tienda.
    delete from auth.users u where u.id = auth.uid() and not exists (select 1 from public.profiles p where p.user_id = auth.uid())
      and not exists (select 1 from public.entitlements e where e.user_id = u.id);
    return null;
  end if;
  delete from public.purchase_links where from_user = auth.uid() or expires_at < now();
  insert into public.purchase_links (from_user) values (auth.uid()) returning token into t;
  return t;
end $$;
create or replace function take_purchase(token uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); from_ uuid; begin
  if me is null then raise insufficient_privilege using message = 'sin sesión'; end if;
  delete from public.purchase_links l where l.token = take_purchase.token and l.expires_at > now() returning l.from_user into from_;
  if from_ is null then return false; end if;
  if from_ = me then return true; end if;
  update public.entitlements set user_id = me, updated_at = now() where user_id = from_ and source not in ('app_store', 'google_play');
  -- La cuenta de paso no queda dando vueltas. Una que sí usó la app tiene perfil o una compra de la tienda, y no se toca.
  delete from auth.users u where u.id = from_ and not exists (select 1 from public.profiles p where p.user_id = from_)
    and not exists (select 1 from public.entitlements e where e.user_id = u.id);
  return true;
end $$;

revoke execute on function store_access(uuid, text, text, timestamptz, timestamptz) from public, anon, authenticated, service_role;
grant execute on function store_access(uuid, text, text, timestamptz, timestamptz) to service_role;
