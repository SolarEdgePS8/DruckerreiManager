# Cloud account setup

## Provisioning status (Frankfurt Free project created)

1. Project DruckereiManager is provisioned in Frankfurt (eu-central-1), quoted additional project cost $0/month. Project ref: rdfitbfkwzohhpybafsf.
2. Keep email/password authentication and email confirmation enabled. Configure a suitable SMTP provider and allowed redirect URLs for production email flows. Set the Site URL to https://solaredgeps8.github.io/DruckereiManager-Play/ . Review provider rate limits, CAPTCHA and registration policy before opening registration.
3. Applied the migration `supabase/migrations/202612010001_game_saves.sql` once in the new project. It creates private-per-user rows, denies anonymous access, and uses an authenticated revision-checked RPC for writes. The public RPC is SECURITY INVOKER, and delegates to a non-exposed game_private SECURITY DEFINER helper with an empty search_path, explicit authenticated UID, anonymous-session denial and fixed SQL; authenticated direct table writes are not granted.
4. The checked-in game/cloud-config.json contains only the public endpoint and publishable client key. Optional repository Actions **variables** `SUPABASE_URL` (https://<project-ref>.supabase.co) and `SUPABASE_PUBLISHABLE_KEY` (sb_publishable_...) in the private repository. Do not use any secret/service role key. The build rejects other key types. The variables are intentionally public client configuration, not privileged credentials.
5. Repair the existing DEPLOY_TOKEN: fine-grained PAT, resource owner SolarEdgePS8, only repository DruckereiManager-Play, Contents read and write, Metadata read-only. Replace the existing repository secret in the private repository. Do not send the token in chat. Verify publishing with GitHub Actions before release.

## User flow

After entering the shared website password, open Save game -> Online account & cloud save. Register with display name, email and a personal password (at least 12 characters). Confirm the email, then sign in. Email is the actual login identity; the display name is not an authentication credential and need not be unique. Cloud saves are owned by the account UUID, not the display name. Choose a local profile and explicitly save it to the cloud or load the existing cloud save into it. Activate optional auto-sync for the bound local profile. On another device, sign in and load the cloud save. A revision conflict disables auto-sync without replacing the local copy. Export a backup before resolving a conflict or overwriting a local profile. Cloud logout clears tokens from memory; it does not erase the local game copy. There is no competitive anti-cheat protection.

## Verification before production enablement

- Run tests/smoke.mjs and tests/cloud-client.mjs.
- Run supabase/tests/rls.sql against a disposable PostgreSQL database (the CI fixture emulates auth.uid; never run it on a real Supabase project).
- Run qa/cloud-browser.cjs on Chromium Desktop, Android, WebKit iPhone and Tablet with the mock API.
- Once the project is connected, verify real registration, email confirmation, valid/invalid authentication, two independent authenticated accounts, separate-device save/read, stale-revision conflict, unauthorized access denial, and logout. Verify real email recovery/account-deletion workflows and privacy notice before public account launch.
- Run the existing encrypted desktop/mobile regression and verify GitHub Pages live after publishing. Real devices supplement browser emulation.

A live Frankfurt Supabase project has been provisioned, the migration applied, and real database RLS tests passed in a rolled-back transaction. Both security and performance advisors returned no findings. The browser test against the real project uses temporary synthetic accounts with random passwords held only in runner memory; only hashes are staged in the private QA branch. Default SMTP cannot send to non-team email addresses. Set the Site URL and allowlisted redirect URL in the Auth dashboard, and configure a suitable SMTP provider before opening public self-registration. No paid plan or SMTP service was enabled. Do not enable the cloud UI or claim production authentication is working until the live checks pass. The local-only 0.3 release remains available.
