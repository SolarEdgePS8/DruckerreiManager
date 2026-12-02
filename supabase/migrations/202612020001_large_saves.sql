-- Expand the application's per-save ceiling; preserve existing JSON v1 rows and RLS.
begin;
alter table public.game_saves drop constraint game_saves_state_check;
alter table public.game_saves add constraint game_saves_state_check check (
 jsonb_typeof(state)='object' and octet_length(state::text)<=4000000 and state @> '{"v":1}'::jsonb
 and (not (state ? 'encoding') or (
   state->>'encoding'='lz-utf8-v1' and jsonb_typeof(state->'data')='string'
   and jsonb_typeof(state->'rawBytes')='number' and (state->>'rawBytes')::numeric between 2 and 33554432
   and jsonb_typeof(state->'crc32')='string' and state->>'crc32' ~ '^[0-9a-f]{8}$'
 ) is true)
);
commit;
