# Open-Source Repository Import Report — Phase 1.5

**Safe Local Backup:** `.backups/pre-phase1.5/` (created before Phase 1.5 modifications; excluded from git and production builds).  
**Existing Phase 1 Preservation:** All 6 Phase 1 games (`pj-color-rush`, `pj-rock-paper-scissors`, `pj-tic-tac-toe`, `pj-limbo` as `published`; `pj-chicken-roads`, `pj-mines` as `restricted`) remain preserved without breaking changes.

---

## 1. Import Summary Across All 10 Candidates

- **Clean Approved Imports (`status: "draft"`, `commercialUseVerified: true`):** `3` games
  - **PJ Merge 2048** (`gabrielecirulli/2048` — `478b6ec346e3787f589e4af751378d06ded4cbbc`)
  - **PJ Snake Evolution** (`patorjk/JavaScript-Snake` — `3243086c0badb4b4c6bedfe6d95d5a52a7caaa88`)
  - **PJ Galaxy Attack** (`jackrugile/radius-raid-js13k` — `361ab5166570cfc8a29a4fc15c9afba566117b66`)
- **Conditional Code Imports (`status: "draft"`, `commercialUseVerified: false` — excluded from public catalogue & `dist/` pending Phase 2 IP/asset upgrades):** `3` games
  - **PJ Block Puzzle** (`jakesgordon/javascript-tetris` — `e5c0c42f7dac0f3514a55eff656c6e22e95d68ed`; unverified `texture.jpg` excluded, Tetris® trademark stripping & original visuals required before commercial publishing)
  - **PJ Sky Dash** (`Seralto/flappy-bird` — `54d5f5ff50a987cd1cbef303352515203d475120`; Flappy Bird sprites/WAV audio excluded; temporary vector shapes used strictly in Dev Preview)
  - **PJ Dino Adventure** (`wayou/t-rex-runner` — `5455bfa408ec6b707c7300ff194b7390733a766d`; unrelated showcase GIFs & Chrome branding removed; Chromium sprites temporarily retained for Dev Preview under BSD Clause 3 non-endorsement)
- **Blocked or Deferred Candidates (`0` source files copied into `public/games/`):** `4` games
  - **PJ Hex Puzzle** (`Hextris/hextris` — `3f4847dc8fd7dab3d1c87e6324b9159d92fbd396`): **BLOCKED** (GNU GPL v3 copyleft + embedded AdSense `ca-pub-9107422120987163` + Google Analytics + Tetris reference). Proposed Phase 2 alternative: original non-GPL hexagonal orbital puzzle (`PJ Hex Orbit`).
  - **PJ Nitro Racing** (`BKcore/HexGL` — `6addc95a2fce3bf05f4d751823cc054c61a16d68`): **BLOCKED** (Root `LICENSE` claims MIT *"Unless specified in the file"*, but core engine JS files under `bkcore/hexgl/` carry explicit **`CC-BY-NC 3.0` NonCommercial** headers + unverified Charnel ship model / Nobiax textures + CC-BY 3.0 SFX).
  - **PJ Tower Builder** (`iamkun/tower_game` — `c6fa84afe179b661fa71cf7cc8788d0c47ca2875`): **DEFERRED (Not Imported)** (MIT code, but compiled bundle requires *Tower Bloxx*-styled PNG sprites, `bgm.mp3`, and `wenxue` font with unverified commercial asset licenses + Google Analytics + WeChat share overlay).
  - **PJ Quantum Tycoon** (`particle-clicker/particle-clicker` — `d6762d54eced10cca613262072fe5b44d157aa38`): **DEFERRED (Not Imported)** (MIT code, but relies on external `//` CDN AngularJS 1.3 / Bootstrap 3 / jQuery 2.1 / FontAwesome, Google Analytics, CERN Webfest branding, and unverified `assets/info/*.png` + SVG rights).

---

## 2. Migration Safety Actions Applied

1. Every external repository was cloned read-only into a temporary directory (`/tmp/pj-phase15-audit/`), inspected completely (`LICENSE`, `README`, headers, assets), copied without `.git`, and temporary clones were removed cleanly.
2. Zero upstream repositories were modified or pushed.
3. All unauthorized telemetry (`gtag`, `_gaq`, Google Analytics, AdSense), external CDN links, and HTTP protocol downgrades were removed or isolated.
4. `LocalStorage` keys were namespaced (`pjgs.pj-merge-2048.v1.*`, `pjgs.pj-snake-evolution.v1.highScore`, `pjgs.pj-galaxy-attack.v1`) with legacy fallback migrations.
5. `PJShared.Core.registerStopHandler` wired cleanly so leaving any game page pauses loops and silences audio immediately.
