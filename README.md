# Memo-It

An offline-ready **Progressive Web App (PWA)** for daily brain training across **6 cognitive categories** (**12 playable mini-games**), complete with daily workouts, streak tracking, interactive category score graphs, and a personal Brain Score profile.

---

## Features

- **12 Brain Training Games Across 6 Cognitive Categories**:
  - **Memory**: *Pattern Matrix* (spatial tile recall) & *Sequence Echo* (color-tone sequence retention)
  - **Math**: *Speed Arithmetic* (rapid mental calculation) & *Number Balance* (expression comparison)
  - **Focus**: *Stroop Clash* (color-word interference with rule flips) & *Odd Signal* (visual outlier scanning)
  - **Logic**: *Pattern Sequence* (number progression deduction) & *Rule Switch* (adaptive card sorting)
  - **Speed**: *Flash Reflex* (millisecond reaction timing with decoys) & *Symbol Sprint* (rapid N-back matching)
  - **Language**: *Word Scramble* (anagram decoding) & *Synonym Clash* (synonym vs. antonym classification)
- **Daily Brain Training Circuit**:
  - Generates a deterministic 6-game daily workout every day (1 game from each category).
  - Guided workout stepper (`1/6` → `6/6`), progress ring, daily streak tracking, and a composite **Daily Score (0–1000)**.
- **Daily Score Graph by Category**:
  - Interactive SVG chart (`7D / 14D / 30D`) supporting **Bars** (category-colored segments + daily trend line) and **Lines** modes.
  - Filter by individual category or inspect any day to view every game's score grouped by category.
- **User Profile & Total Brain Score Analytics**:
  - **Total Brain Score Index (0–1000)** with Brain Tier progression (*Novice Spark* → *Grandmaster Mind*).
  - **Cognitive Skill Radar** (6-axis spider chart) and **Category Mastery Bars**.
  - **Total Brain Score Trend Graph** with optional per-category trend overlays.
  - Editable display name & avatar, Dark/Light theme toggle, Web Audio sound effects toggle, 1-click **14-Day Sample Graph** loader, and JSON backup export.
- **Offline-First PWA & Privacy**:
  - Built with `vite-plugin-pwa` (Workbox service worker, Web App Manifest, install prompt, and generated PNG/SVG icons).
  - All scores and profile data remain locally on your device (`localStorage`) with schema validation and strict CSP/security headers.

---

## Tech Stack

- **React 19** + **TypeScript 5.8** + **Vite 6**
- **vite-plugin-pwa** (Workbox offline caching & manifest generation)
- **Lucide React** for icons
- **Custom SVG Charts** (zero charting library overhead)
- **Web Audio API** synthesized sound effects
- **Vitest** + **React Testing Library** for unit and UI tests

---

## Project Structure

```text
memo-it/
├── index.html                                  # Viewport, PWA meta tags & strict CSP
├── vite.config.ts                              # Vite, VitePWA manifest/workbox & security headers
├── vitest.config.ts                            # Vitest + jsdom test configuration
├── scripts/
│   └── generate-icons.mjs                      # Pure Node PNG icon generator
├── public/
│   ├── favicon.svg
│   └── icons/                                  # 192, 512, maskable & apple-touch-icon PNGs
└── src/
    ├── main.tsx                                # Entrypoint + service worker registration
    ├── App.tsx                                 # Navigation shell, state & PWA install prompt
    ├── index.css                               # Responsive dark/light theme & game styles
    ├── types/brain.ts                          # Domain types for games, sessions & charts
    ├── data/categories.ts                      # 6 categories & 12 game definitions
    ├── lib/
    │   ├── scoring.ts                          # Daily workout seeding, scoring, streaks & graph series
    │   ├── storage.ts                          # Validated & sanitized localStorage persistence
    │   └── sound.ts                            # Offline Web Audio sound synthesizer
    ├── games/                                  # All 12 brain training games + GameRunner
    ├── components/
    │   ├── CategoryIcon.tsx
    │   ├── GameModal.tsx                       # Intro, live HUD, gameplay & post-game summary
    │   └── charts/
    │       ├── DailyCategoryGraph.tsx          # Daily score graph broken down by category
    │       ├── BrainRadarChart.tsx             # 6-category cognitive radar chart
    │       └── TotalBrainScoreGraph.tsx        # Cumulative Total Brain Score progression
    ├── views/
    │   ├── DailyView.tsx                       # Daily Brain Training hub & daily graph
    │   ├── GamesView.tsx                       # Full 12-game catalog with search & filters
    │   └── ProfileView.tsx                     # Profile summary, total score graphs & settings
    └── test/
        ├── scoring.test.ts                     # Scoring, workout, streak & sanitization tests
        └── app.test.tsx                        # End-to-end UI rendering & flow tests
```

---

## Getting Started

### Prerequisites

- Node.js 18+ (tested with Node 24) and npm

### Install & Run

```bash
cd memo-it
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
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run typecheck` | Run TypeScript type checks without emitting files |
| `npm run icons` | Regenerate all PWA PNG icons in `public/icons/` |
