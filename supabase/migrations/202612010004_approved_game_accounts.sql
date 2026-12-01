-- Deny cloud access to self-registered accounts without a server-issued game role.
-- Manually provisioned legacy email accounts need app_metadata.account_type=game_admin.
create policy "approved game account read" on public.game_saves
as restrictive for select to authenticated
using (coalesce((select auth.jwt())->'app_metadata'->>'account_type' in ('game_invite','game_admin'),false));

create or replace function game_private.game_save_write(p_state jsonb, p_expected_revision bigint)
returns table(revision bigint, updated_at timestamp with time zone)
language plpgsql security definer set search_path to ''
as $function$
declare uid uuid := auth.uid();
begin
  if uid is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false)
    or not coalesce(auth.jwt()->'app_metadata'->>'account_type' in ('game_invite','game_admin'),false)
  then raise exception 'approved game account required' using errcode = '42501'; end if;
  if p_expected_revision is null or p_expected_revision < 0 then raise exception 'invalid revision' using errcode = '22023'; end if;
  if p_expected_revision = 0 then
    return query insert into public.game_saves as g(user_id,state,revision) values(uid,p_state,1)
      on conflict (user_id) do nothing returning g.revision,g.updated_at;
  else
    return query update public.game_saves as g set state=p_state,revision=g.revision+1,updated_at=now()
      where g.user_id=uid and g.revision=p_expected_revision returning g.revision,g.updated_at;
  end if;
end;
$function$;
