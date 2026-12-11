# Architecture — PJ Game Studio (Phase 1)

## 1. Repository Layout

```text
PJ-Game-Studio/
├── public/
│   ├── assets/
│   │   ├── branding/          # logo.svg
│   │   ├── icons/             # studio-icon.svg
│   │   └── thumbnails/        # Original SVG thumbnails for all 6 games
│   ├── games/
│   │   ├── pj-color-rush/
│   │   ├── pj-rock-paper-scissors/
│   │   ├── pj-tic-tac-toe/
│   │   ├── pj-chicken-roads/
│   │   ├── pj-limbo/
│   │   └── pj-mines/
│   ├── games.json
│   └── favicon.svg
├── src/
│   ├── components/            # Navbar, Footer, GameCard
│   ├── pages/                 # HomePage, GamePage, InfoPages (About, 404)
│   ├── layouts/               # MainLayout (skip link, landmark structure)
│   ├── hooks/                 # useRouter (History SPA navigation)
│   ├── services/              # catalogueService.js (fetches & filters public/games.json)
│   ├── utils/                 # fullscreen.js
│   ├── styles/                # tokens.css (color/type/spacing tokens), portal.css
│   ├── App.jsx
│   └── main.jsx
├── shared/
│   ├── core/runtime.js        # Same-origin postMessage validation, stop-on-exit & fullscreen helper
│   ├── audio/audio.js         # Gesture-unlocked Web Audio helper with suspend/resume
│   ├── storage/storage.js     # Namespaced LocalStorage store + legacy key migration
│   ├── monetization/          # monetization.js (Phase 1 disabled interface)
│   └── sdk/platform.js        # Iframe embed detection & same-origin parent ready ping
├── scripts/
│   ├── sync-shared.mjs        # Mirrors shared/ -> public/shared/ (gitignored)
│   └── game-validate.mjs      # Metadata, path, syntax, nested .git & dist/ exclusion checks
├── tests/phase1.test.mjs      # Automated Node.js Phase 1 test suite
├── docs/                      # Phase 1 technical & audit documentation
├── exports/                   # Reserved directory for Phase 3 single-game exports
└── .github/workflows/ci.yml   # Automated lint, build, validate & test CI workflow
```

---

## 2. Game Isolation & Exit Safety

- Each game lives inside its own self-contained folder under `public/games/<slug>/` with zero CSS or JavaScript globals shared across games.
- **Standalone Execution:** Every game (`pj-color-rush`, `pj-rock-paper-scissors`, `pj-tic-tac-toe`, `pj-limbo`, `pj-chicken-roads`, `pj-mines`) resolves assets via relative paths and links `../../shared/...` cleanly without requiring the React app.
- **Stop-on-Exit Contract:** When leaving a game route in [GamePage.jsx](../src/pages/GamePage.jsx), React sends `{ type: 'pjgs:stop', slug }` via exact `window.location.origin` target origin (`postMessage`), clears `iframe.src = 'about:blank'`, and `shared/core/runtime.js` halts active game loops and suspends Web Audio contexts on `message`, `pagehide`, and `visibilitychange`.
- **Storage Namespacing:** Games migrate legacy keys (`limbo_*` -> `pjgs.pj-limbo.v1`; `pjcolorrush.v1` -> `pjcolorrush.save.v2`) without overwriting existing saves.

---

## 3. Production Exclusion Architecture (`vite.config.js`)

- During `npm run dev` (`import.meta.env.DEV === true`), `HomePage` renders both **Published Games** and a dedicated **Development Preview** section for `restricted` / `draft` / `testing` / `maintenance` titles.
- During `npm run build` (`excludeNonPublishedGamesPlugin()` in [vite.config.js](../vite.config.js)), every game whose `status !== 'published'` is removed from `dist/games/` and filtered out of `dist/games.json` so restricted titles never ship in public production bundles.
