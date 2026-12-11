# Test & QA Verification Report — PJ Color Rush

**Date:** December 11, 2026  
**Build Version:** Upgrade v2 (`pjcolorrush.save.v2`)  

This report clearly separates **automated checks executed in this workspace** from **scenarios requiring manual browser/device/portal verification**.

---

## 1. Automated Checks Actually Executed (`node scripts/run_tests.mjs`)

Executed after final code edits and distribution rebuild (`node scripts/build.mjs && node scripts/run_tests.mjs`): **10 / 10 test suites passed (exit code 0)**.

| # | Scenario / Suite | Status | What Was Verified |
| :--- | :--- | :--- | :--- |
| 1 | **Constants & Skin Catalog** | PASS | Verified 4 Rush colors + accessibility symbols, 24 unique unlockable skins (including all 12 requested named skins), and 14 achievements. |
| 2 | **Corrupted Save Recovery & v1 Migration** | PASS | Verified `pjcolorrush.save.v2` recovers safely from malformed JSON (`wasCorruptedRecovered() === true`) and migrates legacy `pjcolorrush.v1` scores, coins, settings, achievements, and skin indices. |
| 3 | **10 Obstacle Patterns & Collision Math** | PASS | Verified all 10 patterns (`ring`, `double_ring`, `diamond`, `conveyor`, `twin_turbines`, `crosshair`, `pendulum_gates`, `breathing_ring`, `shifter_chamber`, `venn_portal`) generate cleanly, detect wrong-color collisions, and allow entry/interior/exit traversal across phase timings. Also caught and fixed tight center clearance on `venn_portal` and diagonal center gap on `twin_turbines`. |
| 4 | **Retention & Anti-Duplicate Claims** | PASS | Verified 7-day daily reward claiming, duplicate daily claim prevention, daily ad bonus single-claim lock, 3 deterministic daily missions + 1 weekly challenge, and duplicate mission claim prevention. |
| 5 | **AdManager + CrazyGames SDK v3** | PASS | Verified `CrazyGames.SDK.init()`, `gameplayStart`/`gameplayStop`, `hasAdblock()` hiding ad buttons, tutorial midgame suppression, `adStarted` audio mute + UI blocker, `adFinished` single-grant nonce preventing duplicate callbacks, `adError` granting zero rewards and restoring audio, and active-gameplay interruption guard. |
| 6 | **Multi-Platform Isolation** | PASS | Verified Standalone disables ad eligibility (`false`), GameDistribution disables ads cleanly when `gameId` is placeholder (`pending_game_id`), and GameMonetize exposes interstitials only (`canRewarded() === false` — no fake rewarded ads). |
| 7 | **Distribution Packages & ZIPs** | PASS | Verified `dist/{standalone,crazygames,gamedistribution,gamemonetize}/` each contain root `index.html`, single platform adapter script, relative paths, zero competing ad scripts, and ZIP sizes ~46.8–47.9 KB (< 2 MB limit). |
| 8 | **Engine, Renderer & UI End-to-End Simulation** | PASS | Executed `boot()`, interactive tutorial Step 0→1, 40 physics/render ticks across `390x844`, `320x568`, and `1280x800` viewports, `Prism Shift`, `visibilitychange` auto-pause + audio suspend, repeated instant restarts, `Game Over`, single-use `Revive` rewarded ad, 24-skin store rendering, `<dialog>` purchase confirmation + achievement/level-up payout, and Settings toggles without exceptions. |
| 9 | **JavaScript Syntax Validation** | PASS | Ran `node --check` on every `.js` and `.mjs` file under `js/`, `sdk/`, and `scripts/`. |
| 10 | **Artwork & HTML/CSS Structural Audit** | PASS | Verified PNG IHDR dimensions for all 8 generated artwork files (`1920x1080`, `800x1200`, `800x800`, `512x512`, `512x384`, `200x120`, `1280x720`, `1280x550`), valid `<!DOCTYPE html>`, `viewport-fit=cover`, `100dvh`, `prefers-reduced-motion`, `forced-colors`, and native `<dialog>` rules. |

### Bugs Caught and Fixed During Implementation & Testing
1. **Physics Tunneling Risk (Fixed):** Replaced single-step vertical displacement with capped sub-stepped physics (`<= 3.5px` vertical travel per sub-step) in `js/game.js` so balls cannot tunnel through thin rings at low frame rates.
2. **Scrolling Bar Offset Coupling (Fixed):** Unified conveyor/pendulum/shifter horizontal bars around a shared modulo segment formula in `js/obstacles.js` and `js/renderer.js` so drawing and hit-testing always match.
3. **Venn Portal Tight Center Eye & Twin Turbine Diagonal Gap (Fixed):** Expanded `venn_portal` radius from `58` to `68` (`cxOff: 36`) for spacious `>17px` per-side center clearance, and moved `twin_turbines` centers to `108` / `252` (`L: 84`) with mirror-synced rotation across `x = 180`.
4. **Artwork Text Overlap (Fixed):** Auto-fitted typography width and repositioned elements in `scripts/generate_assets.py`; visually inspected rendered PNG outputs.
5. **Splash Keyboard Accessibility & Revive Combo Reset (Fixed):** Added a keyboard-focusable Continue `<button>` inside `#splash` and reset `comboStreak`/`multiplier` cleanly inside `revive()`.

---

## 2. Checks Requiring Manual Verification

Live browser automation via Chrome DevTools MCP (`chrome_devtools`) could not run in this environment because Google Chrome did not have remote debugging active (`DevToolsActivePort` missing). Accordingly, the following scenarios require manual verification by the developer before final portal launch:

- [ ] **Live Desktop Chrome / Firefox / Safari Playtest:** Open `index.html` via `python3 -m http.server 8080` and verify live visual rendering, Web Audio playback after user gesture, keyboard controls (`Space`, `Shift`/`E`, `P`/`Esc`, `R`), and 60 FPS frame pacing.
- [ ] **Physical Mobile Touch & Viewport Testing (iPhone Safari & Low-End Android Chrome):** Confirm touch jump responsiveness, bottom-right **SHIFT** button ergonomics, safe-area inset clearances on notched devices, portrait/landscape rotation resize, vibration feedback, and Low Graphics Mode performance.
- [ ] **Offline Playability Test:** Open `dist/standalone/index.html` directly or with network disabled in DevTools and confirm full playability with zero console errors.
- [ ] **CrazyGames QA Tool (`qa.crazygames.com`) Verification:** Upload `dist/pj-color-rush-crazygames.zip` to the CrazyGames QA environment to verify live `SDK.init()`, `environment === 'crazygames'`, real midgame & rewarded video ads, `adStarted`/`adFinished`/`adError` audio muting, adblock handling, `SDK.data` progress sync (if toggled on), and mobile homepage initial download size check.
- [ ] **GameDistribution & GameMonetize Live ID Testing:** Once portal Game IDs are assigned and added to `sdk/platform-config.js`, test live ad loading, `SDK_GAME_PAUSE`/`SDK_GAME_START`, and `SDK_REWARDED_WATCH_COMPLETE` (GD) in each portal's test harness.
