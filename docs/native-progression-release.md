# Native ZIP progression and release

Canonical UI: game/werkstatt/index.html and its src/ modules. The root game/index.html is the equivalent entry point with adjusted paths; tests/smoke.mjs checks parity. No separate management simulation or plaintext public build.

## Progression

Career XP is collected from paid native orders and completed studio commissions. Skills have prerequisites and spend XP-derived points. Prepress career skills apply to actual order stages and commission timing, fees and incident recovery; local studio training stacks with career skills. Selected earned trophies confer permanent, non-repeatable bonuses, derived from saved trophy IDs. Both management and prepress use the workshop's existing navigation, cards and shared company cash. Existing save format is retained.

## Release gate

Run tests/smoke.mjs, tests/tycoon.mjs, tests/ceo.mjs, tests/modes.mjs, tests/cloud-client.mjs; then encrypted desktop, Android, iPhone and tablet acceptance and cloud UI tests. A failing or cancelled run is not a release. Only an encrypted, verified build may be staged and published. Verify Pages build and live smoke after publication. No credentials in source.

DEPLOY_TOKEN must be scoped to SolarEdgePS8/DruckereiManager-Play, repository Contents: Read and write (fine-grained PAT); set it as the private source repository Actions secret. The GitHub connector identity is not the workflow identity. Do not expose the private source, remove encryption, or bypass browser tests. If the owner updates the secret, rerun the latest failed publish job or dispatch a new run from main. GAME_PASSWORD remains separate.

Content: 28 career skills, 33 trophies, 15 rotating studio commissions; six trophy types grant bonuses. The same career state is visible in the order desk and workbench. Predictive maintenance affects real press wear. Profile and company names are kept out of the translation layer. A failed gate must be corrected and rerun, not overridden.

Profile-switch behavior: the account dialog remains open intentionally so the active profile and save metadata can be verified; close the dialog before navigating the main screen. The browser test checks this modal sequence and persistent language after re-unlocking.
