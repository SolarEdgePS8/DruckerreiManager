\set ON_ERROR_STOP on
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users(id uuid primary key);
insert into auth.users values ('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth to authenticated,anon;
grant execute on function auth.uid() to authenticated,anon;
\ir ../migrations/202612010001_game_saves.sql
set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
do $$ begin
 if (select count(*) from public.game_saves) <> 0 then raise exception 'initial isolation'; end if;
 if (select revision from public.game_save_write('{"v":1,"day":7}',0)) <> 1 then raise exception 'insert failed'; end if;
 if (select revision from public.game_save_write('{"v":1,"day":8}',1)) <> 2 then raise exception 'update failed'; end if;
 if exists(select from public.game_save_write('{"v":1,"day":9}',1)) then raise exception 'stale revision accepted'; end if;
 if exists(select from public.game_save_write('{"v":1,"day":9}',0)) then raise exception 'duplicate insert accepted'; end if;
 begin update public.game_saves set revision=900; raise exception 'direct update allowed'; exception when insufficient_privilege then null; end;
 begin perform public.game_save_write('{"v":2}',2); raise exception 'bad state accepted'; exception when check_violation then null; end;
end $$;
select set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',false);
do $$ begin
 if exists(select from public.game_saves) then raise exception 'cross-account read'; end if;
 if (select revision from public.game_save_write('{"v":1,"day":99}',0)) <> 1 then raise exception 'second user insert'; end if;
 if (select count(*) from public.game_saves) <> 1 then raise exception 'cross-account visibility'; end if;
end $$;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
do $$ begin
 if (select state->>'day' from public.game_saves) <> '8' then raise exception 'wrong account state'; end if;
end $$;
reset role;
set role anon;
do $$ begin
 begin perform * from public.game_saves; raise exception 'anon read allowed'; exception when insufficient_privilege then null; end;
 begin perform public.game_save_write('{"v":1}',0); raise exception 'anon write allowed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
select 'PASS PostgreSQL: account isolation, stale revisions, direct write rejection, state validation, anonymous denial' as result;
