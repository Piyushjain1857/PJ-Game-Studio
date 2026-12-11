# PJ Game Studio — Play. Enjoy. Repeat.

**Phase:** Phase 1 — Foundation & Existing Game Migration  
**Repository:** `PJ-Game-Studio`  
**Developer:** Piyush Jain (`@Piyushjain1857`)  
**Stack:** React.js + Vite (ES6+, Plain CSS) for the platform website; HTML5, CSS3, Vanilla JS, Canvas & Web Audio for individual games.

---

## Project Structure

- `public/assets/{branding,icons,thumbnails}/` — Original SVG logo, studio mark, and temporary SVG game thumbnails
- `public/favicon.svg` — Studio SVG favicon
- `public/games/<slug>/` — Six self-contained HTML5 game packages (independently playable without React)
- `public/games.json` — Single-source centralized catalogue
- `src/` — Minimal React + Vite portal (`App.jsx`, `HomePage.jsx`, `GamePage.jsx`, `InfoPages.jsx`, `catalogueService.js`, design tokens)
- `shared/` — Reusable cross-game modules (`core/`, `audio/`, `storage/`, `monetization/`, `sdk/`) synced to `public/shared/`
- `scripts/` — `sync-shared.mjs` and `game-validate.mjs`
- `tests/` — Automated Phase 1 verification suite (`tests/phase1.test.mjs`)
- `docs/` — Phase 1 architecture, catalogue, import audit, licensing, roadmap, and test report

---

## Development & Validation Commands

```bash
# Install dependencies
npm install

# Run development server (shows Published games + Dev Preview for Restricted/Draft games)
npm run dev

# Run ESLint across src/, shared/, scripts/, and tests/
npm run lint

# Validate games.json, assets, relative paths, JS syntax & dist/ exclusion
npm run game:validate

# Build static production site into dist/ (automatically excludes restricted/unpublished games)
npm run build

# Preview production dist/ build locally
npm run preview

# Run automated Phase 1 test suite
npm test
```

---

## Documentation Index

- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — Monorepo layout, Vite production filter & isolation contract
- [docs/GAME_CATALOGUE.md](./docs/GAME_CATALOGUE.md) — Status lifecycle, schema & restricted-game rules
- [docs/IMPORT_REPORT.md](./docs/IMPORT_REPORT.md) — GitHub import audit, commit SHAs, bugs fixed & gambling findings
- [docs/LICENSES.md](./docs/LICENSES.md) — Asset licensing, removed CDNs & repository attributions
- [docs/ROADMAP.md](./docs/ROADMAP.md) — Deferred scope and Phase 2 / Phase 3 milestones
- [docs/PHASE_1_REPORT.md](./docs/PHASE_1_REPORT.md) — Phase 1 verification log and manual test checklist
