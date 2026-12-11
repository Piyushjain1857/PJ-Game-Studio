# Game Catalogue Specification — PJ Game Studio (Phase 1.5)

**Source of Truth:** [public/games.json](../public/games.json)  
**Compliance Manifest (Dev Only):** [docs/open-source-audit.json](./open-source-audit.json)

## 1. Publication & Commercial Readiness Rules

A catalogue entry MUST satisfy **ALL** of the following before appearing on the public website or production `dist/` output:
1. `status === "published"`
2. `licenseStatus === "approved"`
3. `assetLicenseStatus === "approved"`
4. `commercialUseVerified === true`

Games failing any check remain in `"draft"` (open-source Phase 1.5 candidates) or `"restricted"` (Phase 1 casino audits), excluded from production `dist/` and accessible solely via `npm run dev` Dev Preview.

---

## 2. Catalogue Inventory (`12` Imported Entries in `public/games.json`)

| Slug | Title | Origin / Phase | Status | License / Assets | Commercial Verified |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `pj-color-rush` | PJ Color Rush | Workspace Original (Phase 1) | `published` | Proprietary Original / Approved | `true` |
| `pj-rock-paper-scissors` | PJ Rock Paper Scissors | Owner GitHub (Phase 1) | `published` | Owner First-Party / Approved | `true` |
| `pj-tic-tac-toe` | PJ Tic Tac Toe | Owner GitHub (Phase 1) | `published` | Owner First-Party / Approved | `true` |
| `pj-limbo` | PJ Limbo | Owner GitHub (Phase 1) | `published` | Owner First-Party / Approved | `true` |
| `pj-chicken-roads` | PJ Chicken Roads | Owner GitHub (Phase 1) | `restricted` | Owner / Needs Skill Conversion | `false` |
| `pj-mines` | PJ Mines | Owner GitHub (Phase 1) | `restricted` | Owner / Needs Skill Conversion | `false` |
| `pj-merge-2048` | PJ Merge 2048 | `gabrielecirulli/2048` (Phase 1.5) | `draft` | MIT / Clear Sans (Apache-2.0) | `true` |
| `pj-snake-evolution` | PJ Snake Evolution | `patorjk/JavaScript-Snake` (Phase 1.5) | `draft` | MIT (+ TuiCss MIT) | `true` |
| `pj-block-puzzle` | PJ Block Puzzle | `jakesgordon/javascript-tetris` (Phase 1.5) | `draft` | MIT / Conditional IP Review | `false` |
| `pj-sky-dash` | PJ Sky Dash | `Seralto/flappy-bird` (Phase 1.5) | `draft` | MIT / Conditional (Vector Temp) | `false` |
| `pj-dino-adventure` | PJ Dino Adventure | `wayou/t-rex-runner` (Phase 1.5) | `draft` | BSD-3 / Conditional Sprites | `false` |
| `pj-galaxy-attack` | PJ Galaxy Attack | `jackrugile/radius-raid-js13k` (Phase 1.5) | `draft` | MIT / Procedural Canvas + JSFXR | `true` |

---

## 3. Non-Imported Candidates Tracked Outside `public/` (`4` Blocked/Deferred)

| Candidate | Source Repository | Audit Status | Reason Excluded From `public/games/` & `public/games.json` |
| :--- | :--- | :--- | :--- |
| `pj-hex-puzzle` | `Hextris/hextris` | **`blocked`** | GNU GPL v3 strong copyleft incompatible with proprietary commercial portal licensing + embedded AdSense (`ca-pub-9107422120987163`) & GA |
| `pj-nitro-racing` | `BKcore/HexGL` | **`blocked`** | Core game files carry explicit `CC-BY-NC 3.0` NonCommercial license headers contradicting MIT root + unverified 3D assets |
| `pj-tower-builder` | `iamkun/tower_game` | `conditional` (deferred) | Bundled *Tower Bloxx*-styled PNG sprites, BGM, and `wenxue` font lack verified commercial rights + embeds GA & WeChat UI |
| `pj-quantum-tycoon` | `particle-clicker/particle-clicker` | `conditional` (deferred) | Depends on external `//` CDNs (AngularJS 1.3, jQuery, Bootstrap 3, FontAwesome), GA, CERN Webfest branding, and unverified assets |
