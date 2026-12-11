# Repository Import & Security Audit Report — Phase 1

**Backup Location Created Prior to Restructuring:** `.backups/pre-phase1/` (local gitignored snapshot containing pre-Phase-1 workspace state; commit `40e48c9` on `main` preserves initial standalone PJ Color Rush).  
**External Upstream Modification Check:** Original GitHub repositories were cloned read-only into a temporary directory, inspected, copied without `.git` folders, and temporary clones were removed. Zero upstream changes or nested `.git` directories exist.

---

## 1. Import Status & Source Commit Table

| Game | Upstream URL | Imported Commit SHA | Migration Destination | Phase 1 Status |
| :--- | :--- | :--- | :--- | :--- |
| PJ Rock Paper Scissors | https://github.com/Piyushjain1857/Rock_Paper_Scisers | `938141da4ac276d07cbe940e342b1abea9fa54a1` | `public/games/pj-rock-paper-scissors/` | Migrated (`published`) |
| PJ Tic Tac Toe | https://github.com/Piyushjain1857/Tic_Tac_Toe-Game | `54cfc342133b82c14a752dd6886bbad718f336dc` | `public/games/pj-tic-tac-toe/` | Migrated (`published`) |
| PJ Chicken Roads | https://github.com/Piyushjain1857/Chicken_Roads | `251c78b9c0a4342bf770af9531b26e882b93a8ae` | `public/games/pj-chicken-roads/` | Migrated (`restricted`) |
| PJ Limbo | https://github.com/Piyushjain1857/Limbo | `f580889ea9f8d1dae5323ea5154812f882293dbb` | `public/games/pj-limbo/` | Migrated (`published`) |
| PJ Mines | https://github.com/Piyushjain1857/Mines | `a42808831e697539fdd0b6fff404dd76a7ee1e0f` | `public/games/pj-mines/` | Migrated (`restricted`) |
| PJ Color Rush | Workspace Original (`initial commit` `40e48c9`) | `workspace-original` | `public/games/pj-color-rush/` | Preserved (`published`) |

---

## 2. Security, Dependency & Bug Findings Fixed in Phase 1

- **Exposed Credentials / API Keys:** `0` found across all 6 games.
- **External Network CDNs Removed:**
  - `pj-rock-paper-scissors`: Removed `@import url("https://fonts.googleapis.com/...")` in `style.css`; switched `body` height from fixed `100vh` (`overflow: hidden`) to `min-height: 100dvh; overflow-y: auto;` for small viewports.
  - `pj-tic-tac-toe`: Removed Google Fonts `<link>` tags in `index.html`; replaced non-focusable `<div class="cell">` elements with keyboard-accessible `<button type="button" class="cell">` elements and visible `:focus-visible` outlines.
  - `pj-limbo`: Removed Google Fonts and `cdn.jsdelivr.net/npm/bootstrap@5.3.3` CDN links (forbidden Bootstrap dependency); implemented lightweight plain-CSS layout utilities inside `style.css` so layout renders offline; added legacy `limbo_*` -> `pjgs.pj-limbo.v1` LocalStorage migration; replaced `touchstart` jump listener with `pointerdown`; added exit/audio suspend handling via `PJShared.Core`.
  - `pj-chicken-roads`: Preserved original casino mechanics untouched per Section 8, marked `restricted`, disabled monetization, removed external Google Fonts `@import` in `style.css`, and hooked Web Audio suspend on exit for Dev Preview.
  - `pj-mines`: Preserved original casino mechanics untouched per Section 8, marked `restricted`, disabled monetization, removed external Google Fonts, Bootstrap 5.3.2, and Bootstrap Icons CDNs from `index.html` while keeping layout intact via plain CSS and inline text icons.
  - `pj-color-rush`: Replaced active portal ad adapters inside `js/ad-bridge.js` with the Phase 1 disabled `PJShared.Monetization` interface and wired `PJShared.Core.registerStopHandler` to pause gameplay and music cleanly when leaving the frame.
