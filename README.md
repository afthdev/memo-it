# Memo-It

An offline-ready **Progressive Web App (PWA)** featuring **122 interactive mini-games** across **8 genres** — **100 brain-scored cognitive games** across 7 cognitive domains plus an unscored local multiplayer **Party & 2-Player Cup** mode (**22 games** for 1–6 players on one device, with AI Bot & Face-to-Face table support).

---

## Features

- **122 Playable Mini-Games Across 8 Genres**:
  - **Memory (13)**: *Pattern Matrix*, *Sequence Echo*, *Digit Span*, *Pair Flip*, *N-Back Pulse*, *Trail Recall*, *Pair Vault*, *Word Vault*, *Chroma Recall*, *Chronos Order*, *Missing Piece*, *Dual Echo*, *Emblem Roster*
  - **Math (15)**: *Speed Arithmetic*, *Number Balance*, *Operator Forge*, *Fraction Forge*, *Sum Grid*, *Percent Pulse*, *Estimate Rush*, *Prime Hunter*, *Equation Craft*, *Roman Rush*, *Ratio Scale*, *Clock Drift*, *Mosaic*, *Bridges*, *Atoms*
  - **Focus (14)**: *Stroop Clash*, *Odd Signal*, *Flanker Flow*, *Signal Gate*, *Target Hunt*, *Orbit Track*, *Schulte Sprint*, *Flicker Spot*, *Flash Count*, *Digit Cancel*, *Split Watch*, *Trail Switch*, *Snap*, *Sets*
  - **Logic (17)**: *Pattern Sequence*, *Rule Switch*, *Matrix Logic*, *Deductive Lab*, *Mirror Rotate*, *Tower Sort*, *Logic Gates*, *Lights Toggle*, *Weight Deduce*, *Truth Tellers*, *Mini Latin 4×4*, *Rank Deduce*, *Triad Set*, *Kings*, *Mambo*, *Tower*, *LITS*
  - **Speed (12)**: *Flash Reflex*, *Symbol Sprint*, *Cipher Key*, *Twin Check*, *Rapid Tap*, *Direction Dash*, *Number Order*, *Odd or Even*, *Pulse Stop*, *Rapid Sort*, *Glyph Dash*, *Size Clash*
  - **Language (12)**: *Word Scramble*, *Synonym Clash*, *Analogy Bridge*, *Odd Word Out*, *Spelling Guard*, *Word Chain*, *Context Cloze*, *Affix Forge*, *Rhyme Radar*, *Idiom Lab*, *Missing Letter*, *One-Letter Step*
  - **Spatial & Visual (17)**: *Cube Net Fold*, *Mirror Sketch*, *Silhouette Fit*, *Block Counter*, *Paper Fold Punch*, *Angle Eye*, *Compass Maze*, *Shadow Cast*, *Shape Slice*, *Hue Bridge*, *Hidden Figure*, *Map Compass*, *Area Eye*, *Shikaku*, *Pipes*, *Kami*, *Plates*
  - **Party — Local Multiplayer & 2-Player Cup, Unscored (22)**: *Reflex Duel* (1–2P), *Tap Tug-of-War* (2P), *Word Bomb* (2–6P), *Spy Signal* (3–6P), *Mind Sync* (2–4P), *Dots & Boxes* (2–4P), *Four in a Row* (1–2P), *Pair Battle* (2–4P), *Math Showdown* (2P), *Forbidden Word* (2–6P), *Color Slap* (2P), *Last Stone* (2P), *Dice Greed* (2–4P), *Air Hockey* (1–2P), *Ping Pong* (1–2P), *Spinner War* (1–2P), *Sumo Clash* (1–2P), *Penalty Kicks* (1–2P), *Snakes Arena* (1–2P), *Ultimate Tic-Tac-Toe* (1–2P), *Guess the Person* (1–2P), *Guess the Animal* (1–2P)
- **2-Player Cup Tournament, AI Bot & Face-to-Face Mode**:
  - Chain 3 or 5 head-to-head games into a continuous **2-Player Cup** championship right inside the Party tab (with randomized lineup shuffling, **1P vs AI Bot** mode, and **180° Face-to-Face** flip for shared-table play).
- **Daily Brain Training Circuit**:
  - Generates a deterministic 7-game daily workout every day (1 game from each of the 7 scored cognitive categories — Party games are excluded).
  - Guided workout progress ring, daily streak tracking, and composite **Daily Score (0–1000)**.
- **Daily Score Graph & Cognitive Analytics**:
  - Interactive SVG **Daily Score by Category** (`7D / 14D / 30D`, Bars & Lines), **7-Axis Cognitive Skill Radar**, and **Total Brain Score Trend**.
  - Party games never affect your Brain Score, streaks, or charts.
- **Offline-First PWA & Privacy**:
  - Built with `vite-plugin-pwa` (Workbox service worker, Web App Manifest, install prompt, and generated PNG/SVG icons).
  - All scores and profile data remain locally on your device (`localStorage`) with schema validation and strict CSP/security headers.

---

## Tech Stack

- **React 19** + **TypeScript 5.8** + **Vite 6**
- **vite-plugin-pwa** (Workbox offline caching & manifest generation)
- **Lucide React** for icons
- **Custom SVG Charts & 100 Bespoke Vector Illustrations**
- **Web Audio API** synthesized sound effects
- **Vitest** + **React Testing Library** for unit and UI tests

---

## Getting Started

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173` in your browser.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server on `127.0.0.1:5173` |
| `npm run build` | Type-check (`tsc -b`) and build the PWA bundle to `dist/` |
| `npm run preview` | Preview the production PWA build on `127.0.0.1:4173` |
| `npm test` | Run all Vitest unit and UI tests |
| `npm run typecheck` | Run TypeScript type checks without emitting files |
