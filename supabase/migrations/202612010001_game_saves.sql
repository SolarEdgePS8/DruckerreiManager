begin;
create table if not exists public.game_saves (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  state jsonb not null check (jsonb_typeof(state) = 'object' and octet_length(state::text) <= 1000000 and state @> '{"v":1}'::jsonb),
  revision bigint not null default 1 check (revision >= 1),
  updated_at timestamptz not null default now()
);
alter table public.game_saves enable row level security;
revoke all on public.game_saves from public, anon, authenticated;
grant select on public.game_saves to authenticated;
create policy "own save read" on public.game_saves for select to authenticated using ((select auth.uid()) = user_id and not coalesce(((select auth.jwt())->>'is_anonymous')::boolean,false));
create schema game_private;
revoke all on schema game_private from public, anon, authenticated;
grant usage on schema game_private to authenticated;
create or replace function game_private.game_save_write(p_state jsonb, p_expected_revision bigint)
returns table(revision bigint, updated_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
declare uid uuid := auth.uid();
begin
  if uid is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) then raise exception 'authentication required' using errcode = '42501'; end if;
  if p_expected_revision is null or p_expected_revision < 0 then raise exception 'invalid revision' using errcode = '22023'; end if;
  if p_expected_revision = 0 then
    return query insert into public.game_saves as g(user_id,state,revision) values(uid,p_state,1)
      on conflict (user_id) do nothing returning g.revision,g.updated_at;
  else
    return query update public.game_saves as g set state=p_state,revision=g.revision+1,updated_at=now()
      where g.user_id=uid and g.revision=p_expected_revision returning g.revision,g.updated_at;
  end if;
end;
$$;
revoke all on function game_private.game_save_write(jsonb,bigint) from public, anon, authenticated;
grant execute on function game_private.game_save_write(jsonb,bigint) to authenticated;
create or replace function public.game_save_write(p_state jsonb, p_expected_revision bigint)
returns table(revision bigint, updated_at timestamptz)
language sql security invoker set search_path = ''
as $$ select * from game_private.game_save_write(p_state,p_expected_revision) $$;
revoke all on function public.game_save_write(jsonb,bigint) from public, anon, authenticated;
grant execute on function public.game_save_write(jsonb,bigint) to authenticated;
commit;
