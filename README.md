# 🌊 Pool Care

A small personal app to manage the maintenance of a home pool:

- **Pool details** — size, volume, surface, sanitizer type, location.
- **Equipment** — pump, sand filter, heating panels (e.g. Solaris), etc.
- **Water tests** — snap a photo of a test strip; Claude reads the colors and extracts
  the chemistry (free chlorine, pH, alkalinity, hardness, cyanuric acid, bromine).
- **History** — every sample is stored with its photo, readings, and timestamp.
- **Advice** — ask Claude for step-by-step treatment recommendations based on your
  readings and your pool's volume.

It's a mobile-first web app (installable as a PWA) backed by a small Node + SQLite server.

## Architecture

```
client/   React + Vite, mobile-first UI (Dashboard, Test, History, Pool, Equipment)
server/   Express + SQLite (better-sqlite3) API + Claude integration
```

- **Strip analysis** uses the Claude vision API with **structured outputs** to return
  validated readings.
- **Treatment advice** uses Claude with **adaptive thinking**.
- Model defaults to `claude-opus-4-8` (override with `CLAUDE_MODEL`).

## Prerequisites

- Node.js 18+ (20+ recommended)
- An Anthropic API key — https://console.anthropic.com/

## Setup

```bash
# 1. Install dependencies for both client and server
npm run install:all

# 2. Configure your API key
cp server/.env.example server/.env
#   then edit server/.env and set ANTHROPIC_API_KEY=sk-ant-...

# 3. Run both the API and the web app in dev mode
npm run dev
```

- Web app: http://localhost:5173
- API: http://localhost:3001

The Vite dev server proxies `/api` and `/uploads` to the backend, so just open the
web app URL.

## Production

```bash
npm run build      # builds the client into client/dist
npm start          # serves the API + the built client on PORT (default 3001)
```

Then open http://localhost:3001.

## Data & privacy

- Everything is stored locally in `server/data/` — `pool.db` (SQLite) and uploaded
  strip photos under `server/data/uploads/`. Both are git-ignored.
- Strip photos and readings are sent to the Anthropic API only when you analyze a strip
  or request advice.

## Notes

- Ideal ranges shown in the UI are typical residential-chlorine-pool targets; adjust to
  taste in `client/src/lib/ranges.js`.
- Claude's chemical-dosing suggestions are estimates — always add chemicals gradually,
  re-test after circulating, and never mix chemicals.
