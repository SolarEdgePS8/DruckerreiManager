# Invitation account administration

Project: https://supabase.com/dashboard/project/rdfitbfkwzohhpybafsf
Free plan; no SMTP or external billing required. Keep within the free service quotas.

## Issue a single-use invitation

Run this statement in the project's SQL editor as the owner. It returns one random code valid for 7 days; send it privately to one player. Do not copy it into GitHub, screenshots, public channels or logs.

```sql
with generated as materialized (
  select encode(extensions.gen_random_bytes(32),'hex') as code
), saved as (
  insert into game_private.invites(code_hash,expires_at)
  select encode(extensions.digest(code,'sha256'),'hex'),now()+interval '7 days'
  from generated returning code_hash,expires_at
)
select generated.code as invitation_code,saved.expires_at
from generated cross join saved;
```

A used code cannot create another account. To revoke an unused invitation, identify its hash and expire that exact row. Do not remove other invitations.

## Player flow

Open the password-protected game and select the prominent **Online-Konto erstellen** button on the start screen (or in the cloud section of the profile dialog). Registration is a focused view with field-specific feedback; local profiles are not online accounts. Enter a chosen username, an individual password of at least 12 characters, the invitation, and save the generated recovery code privately. Confirm that the code has been saved. Sign in, then save or load the Cloud game. The existing website password remains unchanged and is independent of the account password.

The user can choose Passwort vergessen to reset the password with the old recovery code and a new code. Keep both codes if the operation is not confirmed. No real email is required: the server assigns a random internal alias. Do not send email to those aliases. Legacy email accounts still sign in but are not covered by this recovery flow.

## Operator recovery

If a player loses their recovery code, do not reset based solely on a claimed username. Verify identity independently. Use Supabase Auth administrator controls to reset the correct account (mapping in game_private.player_accounts). A new recovery hash must be assigned only to that verified account. Never expose a service-role key. Removing an Auth account cascades to its save and username mapping; obtain explicit authorization before deleting real players.

## Release / acceptance

The four-device invite-live suite must pass against the actual Supabase project before release. It uses short-lived synthetic invitations and random test credentials. Remove its exact test accounts and invitations after completion. The existing encrypted release gate and live smoke tests remain mandatory. SMTP-based public registration remains disabled.

## Cloud authorization (0.6)
Cloud reads and writes require an authenticated non-anonymous account with server-issued `app_metadata.account_type` set to `game_invite` (automatically set by the Edge Function) or `game_admin` (manually approved legacy email account). User-editable metadata cannot grant access. Disable public Auth signups in the Supabase Dashboard separately; database authorization does not stop someone from attempting Auth signup. The leaked-password protection advisory remains subject to plan availability; no paid upgrade is allowed. Revoke active sessions when removing an account's authorization; JWT claims can remain valid until expiry.

### Guided online flow
The direct start-screen registration automatically signs in after confirmed creation (or offers manual sign-in if that step fails). Sign-in accepts Enter. The primary continue action connects a local save or loads an existing cloud save and enables automatic sync. Existing local progress is never overwritten without confirmation and backup. A completely pristine local state can load without an extra confirmation. The advanced manual controls remain available. No passwords, tokens or recovery codes are persisted by the new UI. Invitation policy remains unchanged.
