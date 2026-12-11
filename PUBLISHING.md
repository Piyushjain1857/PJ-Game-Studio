# Publishing & Portal Submission Guide — PJ Color Rush

**Developer:** PJ Game Studio  
**Title:** PJ Color Rush  
**Genre:** Arcade / Endless Runner / Reflex / Color Matching  

> **Important Status Note:** This repository prepares the game code, artwork assets, and official SDK integrations for portal review. Do not treat the game as approved, live, or earning revenue on any portal until you upload the corresponding `dist/*.zip` package, configure any required portal Game IDs, and pass that portal's QA & review process.

---

## 1. Store Listing Copy

### Short Description (<= 150 chars)
> Bounce through rotating neon obstacles, match colors & symbols, trigger Prism Shift combos, and unlock 24 skins in this fast reflex arcade!

### Detailed Description
> **PJ Color Rush** by **PJ Game Studio** is a high-speed neon reflex arcade game where timing, precision, and color rhythm decide how far you climb!
>
> Tap, click, or press **Space** to propel your glowing orb upward through **10 distinct geometric obstacle patterns**—from rotating Prism Rings and Breathing Irises to Mirror Twin Turbines, Shifter Chambers, and Venn Portals. Match your orb's active color and accessibility symbol (`● Cyan`, `◆ Magenta`, `▲ Gold`, `✚ Violet`) to pass safely—any mismatch ends the run!
>
> **Key Highlights:**
> - **Perfect Passes & Combo Multipliers:** Thread the center of matching segments for **Perfect Passes** that charge your **Prism Shift** meter and boost your multiplier up to **x5**!
> - **Prism Shift Mechanic:** Spend a charge with `Shift`, `E`, Right-Click, or the mobile **SHIFT** orb to snap your ball's color to the obstacle directly ahead!
> - **24 Unlockable Skins:** Collect virtual coins to unlock Cyber, Galaxy, Glitch, Rainbow, Infinity Core, and more—each with custom animated geometry and particle trails.
> - **Daily Rewards, Missions & Ranks:** Complete 3 daily missions, a weekly challenge, 7-day login streak bonuses, 14 achievements, and rank up through cosmic altitude zones.
> - **Accessible & Smooth:** Colorblind symbols built in, 60 FPS sub-stepped Canvas physics, procedural Web Audio SFX & optional synth loop, and responsive mobile/desktop controls.

### Gameplay Instructions / Controls
- **Jump:** Tap screen, Left-Click, or press `Space` / `↑` / `W`.
- **Prism Shift (when charged):** Tap the bottom-right **SHIFT** button, Right-Click, or press `Shift` / `E` / `C`.
- **Pause / Resume:** Click `❚❚` or press `P` / `Esc`.
- **Instant Restart:** Press `R` on Game Over or Pause.

### Search Keywords
`color rush, color match, arcade, endless, neon, reflex, one tap, casual, skill, obstacle, mobile, high score, colorblind accessible`

---

## 2. Verified Artwork Inventory (`assets/`)

Dimensions verified against official CrazyGames and GameDistribution/GameMonetize submission requirements:

| File | Dimensions | Aspect | Target Portal Requirement |
| :--- | :--- | :--- | :--- |
| `assets/cover-landscape-1920x1080.png` | **1920 × 1080** | 16:9 | CrazyGames Landscape Cover (no border, title only) |
| `assets/cover-portrait-800x1200.png` | **800 × 1200** | 2:3 | CrazyGames Portrait Cover (no border, title only) |
| `assets/cover-square-800x800.png` | **800 × 800** | 1:1 | CrazyGames Square Cover (no border, title only) |
| `assets/icon-512x512.png` | **512 × 512** | 1:1 | GameDistribution / GameMonetize Square Icon |
| `assets/thumb-512x384.png` | **512 × 384** | 4:3 | GameDistribution / GameMonetize Landscape Thumbnail |
| `assets/thumb-200x120.png` | **200 × 120** | 5:3 | GameDistribution Compact Thumbnail |
| `assets/promo-1280x720.png` | **1280 × 720** | 16:9 | HD Promotional Card / YouTube / itch.io |
| `assets/promo-1280x550.png` | **1280 × 550** | ~2.33:1 | GameDistribution Promotional Banner |
| `assets/icon.svg` | Vector | 1:1 | Browser Favicon |

*Note: CrazyGames also requests a gameplay preview video/MP4 recorded during live play when submitting on the CrazyGames Developer Portal.*

---

## 3. Platform-Specific Build & Pending Integration Guide

Each folder inside `dist/` contains a self-contained root `index.html`, relative `./` asset paths, and **only its single platform adapter** (no competing ad SDKs are ever loaded together):

### A. CrazyGames (`dist/pj-color-rush-crazygames.zip`) — Ready for Portal QA
- Loads `<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>` in `<head>`.
- Initializes `CrazyGames.SDK.init()`, checks `SDK.environment` and `SDK.ad.hasAdblock()`.
- Calls `loadingStart()`, `loadingStop()`, `gameplayStart()`, `gameplayStop()`, `happytime()`.
- Calls `SDK.ad.requestAd('midgame' | 'rewarded', ...)` with full audio mute, UI blocking, duplicate reward prevention, and error fallback.
- Syncs save JSON with `SDK.data.getItem/setItem` when **Progress Save** is enabled in the CrazyGames dashboard (falls back cleanly to `localStorage` if disabled).
- **Bundle Size:** Well under CrazyGames' 20 MB mobile initial download limit (< 500 KB excluding external covers).

### B. GameDistribution (`dist/pj-color-rush-gamedistribution.zip`) — Pending Game ID
- **Pending Requirement:** Register the game on the GameDistribution Developer Portal to obtain your `gameId`.
- Before zipping/uploading, edit `sdk/platform-config.js` inside `dist/gamedistribution/` (or update `scripts/build.mjs`) and replace `'YOUR_GD_GAME_ID'` with your live GameDistribution `gameId`, then re-zip.
- Uses official `GD_OPTIONS`, `SDK_READY`, `SDK_GAME_PAUSE`, `SDK_GAME_START`, `SDK_REWARDED_WATCH_COMPLETE`, and `gdsdk.showAd()` / `gdsdk.showAd('rewarded')`.

### C. GameMonetize (`dist/pj-color-rush-gamemonetize.zip`) — Pending Game ID & Rewarded Verification
- **Pending Requirements:**
  1. Register the game on the GameMonetize Developer Portal to obtain your `gameId` hash and place it in `sdk/platform-config.js` (replacing `'YOUR_GM_GAME_ID'`).
  2. Official GameMonetize HTML5 SDK docs reviewed verify `SDK_OPTIONS` + `sdk.showBanner()` (`SDK_GAME_PAUSE` / `SDK_GAME_START`) for interstitial/midgame breaks, without a documented separate rewarded-video completion event. Accordingly, `adapter-gamemonetize.js` sets `canRewarded() === false` so rewarded buttons stay cleanly hidden rather than faking callbacks.

### D. Standalone (`dist/pj-color-rush-standalone.zip`) — Ready
- Zero external ad SDKs. Completely playable offline and on static hosts (Vercel, GitHub Pages, itch.io).

---

## 4. Pre-Submission QA Checklist
- [x] `index.html` is at the root of every ZIP archive and uses relative paths only.
- [x] Total initial download size is lightweight (< 2 MB).
- [x] Only one platform SDK per distribution package; zero competing networks.
- [x] Active gameplay is never interrupted by midgame ads; tutorial and first 3 runs are ad-free.
- [x] Audio mutes/suspends during ads (`adStarted`/`SDK_GAME_PAUSE`) and tab backgrounding (`visibilitychange`).
- [x] Rewarded ads grant bonuses strictly inside official completion callbacks, with single-use request nonce protection.
- [x] Ad buttons hide cleanly when monetization is disabled or blocked.
- [ ] Upload `dist/pj-color-rush-crazygames.zip` to CrazyGames QA Tool (`qa.crazygames.com`) to verify live portal SDK telemetry in a real portal iframe.
- [ ] Record a 15–30 second gameplay video clip for CrazyGames submission.
- [ ] Test on physical iPhone Safari and low-end Android Chrome in portrait & landscape orientations.
