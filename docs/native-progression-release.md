# Native ZIP progression and release

Canonical UI: game/werkstatt/index.html and its src/ modules. The root game/index.html is the equivalent entry point with adjusted paths; tests/smoke.mjs checks parity. No separate management simulation or plaintext public build.

## Progression

Career XP is collected from paid native orders and completed studio commissions. Skills have prerequisites and spend XP-derived points. Prepress career skills apply to actual order stages and commission timing, fees and incident recovery; local studio training stacks with career skills. Selected earned trophies confer permanent, non-repeatable bonuses, derived from saved trophy IDs. Both management and prepress use the workshop's existing navigation, cards and shared company cash. Existing save format is retained.

## Release gate

Run tests/smoke.mjs, tests/tycoon.mjs, tests/ceo.mjs, tests/modes.mjs, tests/cloud-client.mjs; then encrypted desktop, Android, iPhone and tablet acceptance and cloud UI tests. A failing or cancelled run is not a release. Only an encrypted, verified build may be staged and published. Verify Pages build and live smoke after publication. No credentials in source.

DEPLOY_TOKEN must be scoped to SolarEdgePS8/DruckereiManager-Play, repository Contents: Read and write (fine-grained PAT); set it as the private source repository Actions secret. The GitHub connector identity is not the workflow identity. Do not expose the private source, remove encryption, or bypass browser tests. If the owner updates the secret, rerun the latest failed publish job or dispatch a new run from main. GAME_PASSWORD remains separate.

Content: 28 career skills, 33 trophies, 15 rotating studio commissions; six trophy types grant bonuses. The same career state is visible in the order desk and workbench. Predictive maintenance affects real press wear. Profile and company names are kept out of the translation layer. A failed gate must be corrected and rerun, not overridden.

Profile-switch behavior: the account dialog remains open intentionally so the active profile and save metadata can be verified; close the dialog before navigating the main screen. The browser test checks this modal sequence and persistent language after re-unlocking.

## Ranked career / mastery release

- 28 talents × five ranks = 140 rank purchases. Rank one preserves existing effects and costs; subsequent ranks cost base cost + current rank. Each additional rank adds 15% of base effect; integer management metrics round to the nearest point. Prerequisite rank rises to a maximum of three. No paid services, no separate economy. XP remains earned from native deliveries, studio work and CEO reviews. Levels follow square XP thresholds (100 × level²), independent of spent points.
- Five mastery families, three tiers each (48 total trophies). Milestone rewards add 1/2/3 percentage points once per earned tier, persist by ID and affect actual game formulas. The career HUD and dedicated career screen use the native theme and responsive layout.
- Save schema remains v1: missing skillRanks migrates each owned skill to rank 1. New rank maps must have known owned IDs, integer ranks 1–5, sufficient XP and valid prerequisites. Local and cloud import share normalization.
- Release checks: tests/progression.mjs covers upgrade prices, maximum rank, prerequisites, actual capacity/preflight changes, old-save migration, persisted trophies, duplicate reward prevention and invalid saves. Responsive QA checks the HUD and career tree in all four existing browser profiles. The existing encrypted release gate remains mandatory.
- The deployment token was corrected by the owner; run 46820815051 completed successfully on its second attempt. Never store tokens in source. No destructive history rewrites.

## Automatic production acceptance

After a successful `Publish encrypted game` workflow on main, `live-smoke.yml` starts automatically. It checks out the exact published source revision, verifies the source hash in the public repository's commit, hashes the public encrypted HTML and waits for Pages to serve matching bytes before running the browser and authentication checks. Failures are visible separately from the pre-publication tests; a completed push alone is not evidence that the site is live.

Ranked release source: `716fcacd14ec`; pre-publication workflow: [46823654764](https://github.com/SolarEdgePS8/DruckerreiManager/actions/runs/46823654764). The initial next-mastery mapping error was caught and corrected before release. Public commit `134822678384` and private staging share Git blob `c2cf0740d886501e7c4b9eadc14d3e3687eaaa45`.

Open scalability risk: [issue #4](https://github.com/SolarEdgePS8/DruckerreiManager/issues/4) tracks unbounded detailed order history versus the 1 MB cloud/import limit. Existing order history is deliberately not deleted; a lossless versioned archival design needs a long-run save regression. Old feature branches are retained rather than destructively rewritten.

## Career specialisations

The tree has 36 five-rank talents and 60 trophies. Each discipline has two new specialist talents. Buying both unlocks a selectable focus in the career screen. The current focus is shown in the main HUD. Switching is free, keeps purchased ranks, and replaces the previous focus effect. Shared ranks 1, 3 and 5 award three permanent mastery trophies per discipline. Existing saves start without a focus and retain their previous unlocks and rewards.

## Cross-discipline talents and challenges

Four linked talents extend the tree to 40 talents and 200 ranks. Each rank requires the same rank in both named prerequisites. A matching active focus amplifies the linked talent by 50%. The printed percentage uses the current rank and focus. Each talent has three challenges at ranks 1, 3 and 5, with a second goal measured from actual studio work, deliveries or audits. Both conditions and their current progress appear on the career screen. The twelve new trophies bring the total to 72. Schema v1 and previous talent costs remain compatible.
