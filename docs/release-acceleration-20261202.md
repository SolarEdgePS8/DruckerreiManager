# Faster releases without unchecked builds

Measured release #59: registered suite 688 s, browser installation 727 s, encrypted browser regression 240 s, cloud regression 103 s, touch screenshots 222 s, duplicate live browser regression 211 s. The two main delays are duplicate deterministic checks and downloading browser dependencies.

PR workflows explicitly check out the PR head. A main merge may reuse only all three successful PR checks (standard suite including reference parity, 13 economic matrix jobs, mobile touch incl. screenshots) when its entire Git tree equals the second parent. The private GitHub Actions API must attest the expected workflow identities, PR event, exact SHA, repository, completed successful job counts and actual test steps. Any missing, stale or failed evidence, API error, direct push or non-identical merge triggers the complete original simulation and mobile test fallback. Release authorization and stale-main checks remain mandatory independently. No persistent cache or mutable marker is trusted.

The release runner uses the same pinned Playwright browser image as the existing mobile workflow instead of downloading browser dependencies. Encryption, byte-for-byte decryption verification, all six encrypted browser profiles, cloud UI, private staging, public allowlist, Pages byte verification, full live browser tests and real authentication rejection remain mandatory. Private staging uses the Contents API with the same repository token and optimistic blob SHA.

Reference comparison is not weakened: the full frozen-versus-candidate state and summary parity stays in PR/fallback CI. We deliberately do not replace it by state-only hashes, which would omit independent intermediate summary metrics. No game runtime, save format, secrets, database or public source layout change. Existing release #60 is left running; this branch is merged only after it finishes and CI passes. Speedup targets are estimates until a real release is measured.

## Phase 2 — kompakte Live-Abnahme

Siehe [dauerhafter Abnahmevertrag](release-live-smoke-20261203.md). Die zuvor dokumentierte zweite vollständige Live-Regression wird durch den kompakten obligatorischen Live-Test ersetzt; sämtliche tiefen Pre-Publish-Tests bleiben bestehen.
