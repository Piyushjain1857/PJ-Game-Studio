# Asset Licensing & Attribution — PJ Game Studio (Phase 1)

**Copyright © 2026 Piyush Jain (`@Piyushjain1857`). All rights reserved.**

## 1. Original Graphics & Branding
All graphics added for Phase 1 are 100% original procedural SVGs authored for **PJ Game Studio**:
- `public/favicon.svg`
- `public/assets/branding/logo.svg`
- `public/assets/icons/studio-icon.svg`
- `public/assets/thumbnails/pj-*.svg` (6 game thumbnails)
- `public/games/pj-color-rush/assets/icon.svg` and procedural Canvas sprites across migrated games

## 2. Procedural Audio
All Web Audio sound effects in `shared/audio/audio.js`, `pj-color-rush/js/audio.js`, `pj-limbo/style.js`, `pj-chicken-roads/script.js`, and `pj-mines/script.js` are synthesized programmatically with zero external sample files.

## 3. External Asset & CDN Removal Summary
- Removed unverified external font and CSS/icon CDNs (`fonts.googleapis.com`, `cdn.jsdelivr.net/npm/bootstrap*`, `bootstrap-icons`) identified during import inspection across `pj-rock-paper-scissors`, `pj-tic-tac-toe`, `pj-limbo`, `pj-chicken-roads`, and `pj-mines`.
- Only React (`react`, `react-dom`) and dev tooling (`vite`, `@vitejs/plugin-react`, `eslint`, `@eslint/js`, `globals`) are used from npm for the static web shell.
