# Development Roadmap — PJ Game Studio

## Phase 1 (Completed)
- Establish static React.js + Vite monorepo architecture (`src/`, `public/`, `shared/`, `scripts/`, `tests/`, `docs/`).
- Preserve `pj-color-rush` safely and import all 5 external GitHub games without nested `.git` directories.
- Enforce Commercial Publishing Safety: inspect `Chicken_Roads`, `Limbo`, and `Mines`; mark casino/wagering titles (`pj-chicken-roads`, `pj-mines`) as `restricted` with original source preserved, monetization disabled, and automatic exclusion from `dist/` builds.
- Ship centralized `public/games.json`, Dev-Only Preview UI, design tokens, `npm run lint`, `npm run game:validate`, and `npm test`.

## Phase 2 (Next Planned Phase)
1. **Skill-Based Game Conversions:** Replace simulated gambling/cash-out mechanics in `pj-chicken-roads` (traffic lane dodging) and `pj-mines` (Minesweeper clue puzzle), verify clean logic, and promote to `published` (a reference prototype from the earlier workspace sits safely in `.backups/pre-phase1/`).
2. **Gameplay Upgrades:** Add AI modes/board sizes to `pj-tic-tac-toe`, Best-of-N / Tournament / Local 2P to `pj-rock-paper-scissors`, and richer reflex mechanics to `pj-limbo`.
3. **Premium Website UI & Discovery:** Add search, category filters, Favorites/Recent lists, rich game landing pages, metadata/SEO tags, and refined arcade artwork (`PNG` thumbnails).

## Phase 3 (Future Publishing & Monetization)
1. Enable `shared/monetization/` and `shared/sdk/` adapters for CrazyGames SDK v3, GameDistribution, GameMonetize, and approved website monetization (strictly disabled until publisher IDs & portal QA approvals are received).
2. Restore single-game ZIP packaging & validation pipeline (`exports/`) and external deployment setup (Cloudflare Pages + GitHub repository launch).
