begin;
create table game_private.invites (
 code_hash text primary key check(code_hash ~ '^[0-9a-f]{64}$'),
 expires_at timestamptz not null,
 used_at timestamptz
);
create table game_private.player_accounts (
 username text primary key check(username ~ '^[a-z0-9][a-z0-9_-]{2,23}$'),
 user_id uuid unique not null references auth.users(id) on delete cascade,
 recovery_hash text not null check(recovery_hash ~ '^[0-9a-f]{64}$')
);
alter table game_private.invites enable row level security;
alter table game_private.player_accounts enable row level security;
revoke all on game_private.invites,game_private.player_accounts from public,anon,authenticated;
grant usage on schema game_private to service_role;
grant select,insert,update on game_private.invites,game_private.player_accounts to service_role;
create function public.game_invite_claim(p_hash text) returns boolean language sql security invoker set search_path='' as $$
 with c as (update game_private.invites set used_at=now() where code_hash=p_hash and used_at is null and expires_at>now() returning 1)
 select exists(select from c)
$$;
create function public.game_player_attach(p_username text,p_uid uuid,p_hash text) returns void language sql security invoker set search_path='' as $$
 insert into game_private.player_accounts(username,user_id,recovery_hash) values(p_username,p_uid,p_hash)
$$;
create function public.game_recovery_rotate(p_username text,p_old text,p_new text) returns uuid language sql security invoker set search_path='' as $$
 update game_private.player_accounts set recovery_hash=p_new where username=p_username and recovery_hash=p_old and p_old<>p_new returning user_id
$$;
revoke all on function public.game_invite_claim(text),public.game_player_attach(text,uuid,text),public.game_recovery_rotate(text,text,text) from public,anon,authenticated;
grant execute on function public.game_invite_claim(text),public.game_player_attach(text,uuid,text),public.game_recovery_rotate(text,text,text) to service_role;
commit;