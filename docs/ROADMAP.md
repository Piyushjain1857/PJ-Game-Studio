# Development Roadmap — PJ Game Studio

## Phase 1 (Completed)
- Static React + Vite multi-game foundation, design tokens, `shared/` runtime isolation, first 6 games migrated (`4 published`, `2 restricted`), initial validator & test suite.

## Phase 1.5 (Completed)
- Audited all 10 external open-source candidates at exact commit SHAs, inspecting `LICENSE`, headers, third-party vendor libs, fonts, audio & trademarks.
- Safely imported 6 legally viable `draft` titles (`3` commercial-approved, `3` conditional pending Phase 2 IP/asset replacement) with preserved `LICENSE*` + `NOTICE.md` files, namespaced storage, removed telemetry/CDNs, and SVG thumbnails.
- Blocked/deferred `4` incompatible or unverified candidates (`pj-hex-puzzle`, `pj-nitro-racing`, `pj-tower-builder`, `pj-quantum-tycoon`) strictly outside `public/` & `dist/`.
- Extended Dev Preview with the 10-candidate license/import/compatibility matrix and hardened `scripts/game-validate.mjs`.

## Phase 2 (Next Planned Phase)
1. Convert Phase 1 `restricted` games (`pj-chicken-roads`, `pj-mines`) into original skill-based titles.
2. Replace conditional assets & trademarks (`pj-block-puzzle`, `pj-sky-dash`, `pj-dino-adventure`) with 100% original PJ Game Studio graphics/audio and IP review.
3. Build clean-room vanilla HTML5/Canvas/WebGL replacements for blocked/deferred candidates (`PJ Hex Orbit`, `PJ Nitro Racing`, `PJ Tower Builder`, `PJ Quantum Tycoon`).
4. Deliver premium Phase 2 portal UI (search, filters, favorites, rich game pages) and game-specific feature upgrades listed in [GAME_CUSTOMIZATION_PLAN.md](./GAME_CUSTOMIZATION_PLAN.md).

## Phase 3 (Future Monetization & Portal Publishing)
- Integrate official portal ad SDKs (`CrazyGames`, `GameDistribution`, `GameMonetize`), approved website monetization, and single-game ZIP packaging pipeline under `exports/`.
