# Architecture — PJ Game Studio (Phase 1.5 Extended)

## 1. Repository Layout

```text
PJ-Game-Studio/
├── public/
│   ├── assets/
│   │   ├── branding/          # logo.svg
│   │   ├── icons/             # studio-icon.svg
│   │   └── thumbnails/        # 12 SVG thumbnails (6 Phase 1 + 6 Phase 1.5 drafts)
│   ├── games/
│   │   ├── pj-color-rush/            # Phase 1 published
│   │   ├── pj-rock-paper-scissors/   # Phase 1 published
│   │   ├── pj-tic-tac-toe/           # Phase 1 published
│   │   ├── pj-limbo/                 # Phase 1 published
│   │   ├── pj-chicken-roads/         # Phase 1 restricted
│   │   ├── pj-mines/                 # Phase 1 restricted
│   │   ├── pj-merge-2048/            # Phase 1.5 MIT approved draft
│   │   ├── pj-snake-evolution/       # Phase 1.5 MIT approved draft
│   │   ├── pj-block-puzzle/          # Phase 1.5 MIT conditional IP draft
│   │   ├── pj-sky-dash/              # Phase 1.5 MIT conditional vector draft
│   │   ├── pj-dino-adventure/        # Phase 1.5 BSD-3 conditional sprite draft
│   │   └── pj-galaxy-attack/         # Phase 1.5 MIT approved draft
│   ├── games.json
│   └── favicon.svg
├── src/                       # Minimal React + Vite portal + dev-only audit matrix
├── shared/                    # core/, audio/, storage/, monetization/, sdk/
├── scripts/                   # sync-shared.mjs & extended game-validate.mjs
├── tests/                     # phase1.test.mjs & phase15.test.mjs
├── docs/                      # Phase 1 & Phase 1.5 audits, licenses & open-source-audit.json
└── exports/                   # Reserved for Phase 3
```

---

## 2. Production vs Development Isolation

- **Vite Virtual Dev Audit Module (`virtual:pjgs-dev-audit` in [vite.config.js](../vite.config.js)):** Injects `docs/open-source-audit.json` solely when `command === 'serve'` (`npm run dev`). Compiles to `export default []` in `npm run build` (`dist/`).
- **Production Filter Plugin (`excludeNonPublishedGamesPlugin` in [vite.config.js](../vite.config.js)):** Verifies `status === 'published' && licenseStatus === 'approved' && assetLicenseStatus === 'approved' && commercialUseVerified === true`. All `draft` and `restricted` game directories and thumbnails are stripped from `dist/` and excluded from `dist/games.json`.
- **Blocked/Unimported Isolation:** `pj-nitro-racing`, `pj-tower-builder`, `pj-hex-puzzle`, and `pj-quantum-tycoon` have zero files anywhere inside `public/` or `dist/`.

---

## 3. Shared Runtime & Validation Extension

- `scripts/game-validate.mjs` enforces required license fields, `LICENSE*` + `NOTICE.md` preservation for imported open-source games, 40-char commit SHAs, blocked-candidate absence checks, ad/tracker & credential regex scans, JS syntax (`node --check`), broken relative link checks, nested `.git` checks, and `dist/` verification.
