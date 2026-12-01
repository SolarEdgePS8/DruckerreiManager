begin;
create function public.game_player_email(p_username text) returns text language sql stable security definer set search_path='' as $$
 select u.email::text from game_private.player_accounts p join auth.users u on u.id=p.user_id where p.username=p_username
$$;
revoke all on function public.game_player_email(text) from public,anon,authenticated;
grant execute on function public.game_player_email(text) to service_role;
create policy "service only invites" on game_private.invites to service_role using (true) with check (true);
create policy "service only accounts" on game_private.player_accounts to service_role using (true) with check (true);
commit;