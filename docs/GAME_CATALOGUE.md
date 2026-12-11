# Game Catalogue Specification — PJ Game Studio

**Source of Truth:** [public/games.json](../public/games.json)

## 1. Publication Status Lifecycle

| Status | Visible in Public Portal | Visible in `npm run dev` Preview | Included in `dist/` Build | Monetizable |
| :--- | :--- | :--- | :--- | :--- |
| `published` | Yes | Yes | Yes | Deferred (Phase 3) |
| `testing` | No | Yes | No | No |
| `draft` | No | Yes | No | No |
| `maintenance` | No | Yes | No | No |
| `restricted` | No | Yes (with safety banner) | **Excluded** | **Disabled** |

---

## 2. Current Phase 1 Entries

| ID / Slug | Category | Status | Entry Path | Monetization | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `pj-color-rush` | Arcade | `published` | `games/pj-color-rush/index.html` | `false` | Local workspace game preserved intact |
| `pj-rock-paper-scissors` | Classic | `published` | `games/pj-rock-paper-scissors/index.html` | `false` | Non-gambling duel migrated cleanly |
| `pj-tic-tac-toe` | Strategy | `published` | `games/pj-tic-tac-toe/index.html` | `false` | Non-gambling board game; cells upgraded to accessible `<button>` elements |
| `pj-limbo` | Reflex | `published` | `games/pj-limbo/index.html` | `false` | Audited clean reflex obstacle jumper (NOT gambling); Bootstrap/Fonts CDNs replaced cleanly |
| `pj-chicken-roads` | Arcade | **`restricted`** | `games/pj-chicken-roads/index.html` | `false` | **Preserved original source contains simulated betting (`$1,000` balance, bet sizing, multipliers & Cash Out); excluded from public site & `dist/`.** |
| `pj-mines` | Puzzle | **`restricted`** | `games/pj-mines/index.html` | `false` | **Preserved original crypto-casino source contains Balance, Bet Amount, payout multipliers & Cash Out; excluded from public site & `dist/`.** |

---

## 3. Required Phase 2 Skill-Based Conversions for Restricted Games

1. **`pj-chicken-roads`:** Remove balance/currency/bet-amount/multiplier/cash-out UI and payout logic; rebuild on HTML5 Canvas as a real-time lane-crossing traffic dodge arcade scored strictly on lanes crossed, survival skill, and collectible stars.
2. **`pj-mines`:** Remove simulated balance/stakes/multiplier/cash-out mechanics; rebuild as an original Minesweeper-style logic puzzle with number clues, guaranteed safe first click, flooding cascades, flagging, and clear-time bests.
