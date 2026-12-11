# PJ Color Rush

**Developed by PJ Game Studio**

**PJ Color Rush** is a lightweight, responsive, endless neon color-matching arcade game built with **HTML5, CSS3, Vanilla JavaScript, HTML5 Canvas, and the Web Audio API**—with zero frameworks, zero external runtime dependencies in standalone mode, and modular monetization adapters for **CrazyGames (SDK v3)**, **GameDistribution**, and **GameMonetize**.

---

## Core Features

- **10 Physically Verified Obstacle Patterns:** Prism Ring, Conveyor Beam, Rotating Diamond Frame, Pendulum Wave Gates, Mirror Twin Turbines, Breathing Iris Ring, Counter-Orbit Double Ring, Crosshair Lock, Shifter Chamber, and Venn Portal—each containing all 4 colors with generous passage clearance.
- **Prism Shift & Combo Mechanics:** Build up to **x5 Combo Multipliers**, trigger **Perfect Passes** through segment centers to earn **Prism Shift** charges, and press `Shift` / `E` / Right-Click (or tap the **SHIFT** HUD orb) to snap to the approaching obstacle's color.
- **Universal Colorblind Accessibility:** Every color segment and ball displays an optional crisp geometric vector symbol (`● Cyan`, `◆ Magenta`, `▲ Gold`, `✚ Violet`).
- **Interactive Tutorial:** 3-step guided first-run onboarding (and replayable anytime in Settings or How to Play).
- **Retention & Progression:** 7-Day Daily Reward Cycle, 3 rotating Daily Missions + 1 Weekly Challenge, Player XP & Rank Levels, 14 Achievements, and **24 unlockable ball skins** with particle trails—all obtainable with virtual coins earned in gameplay.
- **Procedural Audio & Haptics:** Synthesized Web Audio sound effects, optional generative synthwave ambient music loop, browser autoplay-safe initialization, tab-visibility auto-pause, and optional vibration feedback.
- **Versioned Save & Telemetry:** `pjcolorrush.save.v2` localStorage persistence with automatic migration from `v1`, corruption recovery, non-personal local analytics, and CrazyGames Cloud Data sync support.

---

## Project Structure

```text
.
├── index.html                  # Standalone root entry point (playable offline & online)
├── assets/                     # Original SVG icon & verified portal PNG covers/thumbnails
├── css/main.css                # Responsive mobile-first arcade styling & accessible dialogs
├── js/
│   ├── constants.js            # Palette, symbols, zones, 24 skins, missions, achievements
│   ├── save.js                 # Versioned save system + v1 migration + validation
│   ├── analytics.js            # Non-personal local gameplay & ad telemetry
│   ├── audio.js                # Procedural Web Audio SFX + synth loop + ad mute control
│   ├── obstacles.js            # 10 obstacle generators & sub-step collision evaluation
│   ├── renderer.js             # High-DPI Canvas rendering & object-pooled particles
│   ├── retention.js            # 7-day rewards, daily/weekly missions, XP, achievements
│   ├── game.js                 # Single-rAF delta-time engine, physics, tutorial, state
│   └── ui.js                   # Menus, 24-skin store, native <dialog> confirmations, HUD
├── sdk/
│   ├── platform-config.js      # Active single-platform configuration
│   ├── ad-manager.js           # Centralized AdManager (cooldowns, locks, pause/mute)
│   ├── adapter-standalone.js   # Standalone zero-ad adapter
│   ├── adapter-crazygames.js   # Official CrazyGames HTML5 SDK v3 adapter
│   ├── adapter-gamedistribution.js # Official GameDistribution HTML5 SDK adapter
│   └── adapter-gamemonetize.js # Official GameMonetize HTML5 SDK adapter
├── scripts/
│   ├── generate_assets.py      # Regenerates all portal PNG assets
│   └── build.mjs               # Generates isolated dist/<platform>/ builds & ZIPs
├── dist/                       # Per-platform production bundles & ready-to-upload ZIPs
├── PRIVACY.md
├── LICENSES.md
├── PUBLISHING.md
└── TEST_REPORT.md
```

---

## Running Locally

### Option 1: Direct File Launch
Double-click [`index.html`](./index.html) (or open it in Chrome, Safari, or Firefox). All scripts use standard `<script defer>` tags with relative paths so local `file://` execution works without CORS issues.

### Option 2: Local HTTP Server (Recommended for SDK Testing)
```bash
python3 -m http.server 8080
```
Open `http://localhost:8080` for Standalone mode, or test the CrazyGames build at `http://localhost:8080/dist/crazygames/` (CrazyGames SDK v3 activates its official `local` QA mode automatically on `localhost`).

---

## Rebuilding Distribution Packages

```bash
node scripts/build.mjs
```
This regenerates:
- `dist/standalone/` + `dist/pj-color-rush-standalone.zip`
- `dist/crazygames/` + `dist/pj-color-rush-crazygames.zip`
- `dist/gamedistribution/` + `dist/pj-color-rush-gamedistribution.zip`
- `dist/gamemonetize/` + `dist/pj-color-rush-gamemonetize.zip`

---

## Deploying to Vercel or GitHub Pages

### Vercel
1. Deploy the repository or `dist/standalone/` folder via `npx vercel` (Framework Preset: **Other**, Build Command: none, Output Directory: `.`).

### GitHub Pages
1. Push the repository (or contents of `dist/standalone/`) to GitHub.
2. Open **Settings → Pages → Build and deployment → Deploy from a branch** (`main`, `/ (root)`).
3. Access the live game at `https://<username>.github.io/<repository>/`.
