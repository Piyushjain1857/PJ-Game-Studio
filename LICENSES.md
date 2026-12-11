# Asset Licensing & Attribution — PJ Color Rush

**Copyright © 2026 PJ Game Studio. All rights reserved.**

## 1. Original Game Source Code
All HTML, CSS, and JavaScript game source files in this repository (`index.html`, `css/`, `js/`, `sdk/`, `scripts/`) are original works created for **PJ Color Rush** by **PJ Game Studio**.

## 2. Visual Graphics & Artwork
- **In-Game Graphics:** 100% original procedural vector shapes, particle effects, skins, and dynamic Canvas geometry rendered at runtime. No external images, sprite sheets, or third-party artwork are required or bundled.
- **Promotional Artwork & Icons (`assets/`):** All SVG icons (`assets/icon.svg`) and PNG covers/thumbnails (`assets/*.png`) were procedurally generated from original vector geometry via `scripts/generate_assets.py` specifically for **PJ Color Rush**.

## 3. Audio & Sound Effects
- **Sound Effects & Ambient Music:** 100% original procedural waveforms synthesized at runtime using the browser's standard **Web Audio API** (`js/audio.js`). Zero third-party audio samples, loops, or copyrighted music tracks are included.

## 4. External Third-Party SDKs (Portal Builds Only)
- **Standalone Build (`dist/standalone/`):** Contains zero third-party libraries or external network scripts.
- **CrazyGames Build (`dist/crazygames/`):** References the official CrazyGames HTML5 SDK v3 (`https://sdk.crazygames.com/crazygames-sdk-v3.js`) at runtime per CrazyGames developer requirements.
- **GameDistribution Build (`dist/gamedistribution/`):** Prepared for the official GameDistribution HTML5 SDK (`https://html5.api.gamedistribution.com/main.min.js`) per `github.com/gamedistribution/GD-HTML5`.
- **GameMonetize Build (`dist/gamemonetize/`):** Prepared for the official GameMonetize HTML5 SDK (`https://api.gamemonetize.com/sdk.js`) per `github.com/MonetizeGame/GameMonetize.com-SDK`.
