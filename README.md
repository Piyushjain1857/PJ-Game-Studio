# PJ Game Studio — Play. Enjoy. Repeat.

**Developer:** Piyush Jain (`@Piyushjain1857`)  
**Repository:** `Piyushjain1857/PJ-Game-Studio`  
**Platform:** Free online browser gaming portal & multi-game HTML5 monorepo  

---

## Overview

**PJ Game Studio** is a scalable, mobile-first browser gaming platform powered by **React.js + Vite** for the dynamic web portal and pure **HTML5, CSS3, Vanilla JavaScript, HTML5 Canvas, and Web Audio API** for all individual games—with zero gambling mechanics, zero backend dependencies, and automated single-game portal exports.

### Included Published Games (6)
1. **PJ Color Rush** (`pj-color-rush`) — Neon color-matching arcade with 10 obstacles, Prism Shift, Perfect Passes, x5 combos, 24 skins, and retention systems.
2. **PJ Chicken Roads** (`pj-chicken-roads`) — Real-time moving traffic road-crossing arcade with collectible stars, 5 heroes, 4 environments, and Daily Challenges.
3. **PJ Limbo** (`pj-limbo`) — Skill-based jump/duck timing reflex game with moving laser gates, Precision Timing zones, x5 combos, and unlockable visual themes.
4. **PJ Mines** (`pj-mines`) — Minesweeper-inspired logic puzzle with guaranteed safe first moves, Easy/Medium/Hard boards, Daily Puzzles, flagging, and chord reveals.
5. **PJ Tic Tac Toe** (`pj-tic-tac-toe`) — Classic 3×3 + 4×4/5×5 grid strategy vs Minimax Hard AI or Local 2P, Tournament mode, Undo, and unlockable themes.
6. **PJ Rock Paper Scissors** (`pj-rock-paper-scissors`) — Best-of-3/5/7, Local 2P, 3-stage Neon Cup Tournament, streaks, history, and 8 achievements.

---

## Quick Start Commands

```bash
# Install dependencies
npm install

# Run local development server (syncs shared runtime + launches Vite)
npm run dev

# Validate catalogue, paths, security & syntax
npm run game:validate

# Build production portal into dist/
npm run build

# Preview production portal locally
npm run preview

# Run full automated test suite
npm test
```

## Game Creation & Portal Export Commands

```bash
# Create a new starter draft game safely
npm run game:create -- --name "PJ Snake" --category "Arcade"

# Export an individual game for a specific platform
npm run game:export -- --id pj-color-rush --platform crazygames
npm run game:export -- --id pj-mines --platform standalone

# Export all eligible games & platforms
npm run game:export:all
```

---

## Documentation Index
- [ARCHITECTURE.md](./ARCHITECTURE.md) — Monorepo design, shared runtime & catalogue architecture
- [MONETIZATION.md](./MONETIZATION.md) — SDK adapters, pacing rules & pending portal approvals
- [PUBLISHING.md](./PUBLISHING.md) — Cloudflare Pages, GitHub setup & portal submission checklists
- [PRIVACY.md](./PRIVACY.md) — Zero personal data policy & LocalStorage disclosure
- [LICENSES.md](./LICENSES.md) — Asset licensing & imported repository attributions
- [TEST_REPORT.md](./TEST_REPORT.md) — Executed automated tests vs manual verification matrix
- [docs/IMPORTED_REPOSITORIES.md](./docs/IMPORTED_REPOSITORIES.md) — Exact GitHub source URLs & imported commit SHAs
