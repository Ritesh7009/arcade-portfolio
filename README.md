# Arcade Portfolio — Ritesh Choubey

A proper full-stack portfolio in a light cream brutalist arcade design:
a playable Pong hero where the name is the court, selected work,
player profile, character-select stack, high scores and a working
contact form — all content served by a real API, not hardcoded into
the page.

- **Frontend:** React 19 + TypeScript (strict) + Vite + Tailwind CSS v4 + Framer Motion
- **Backend:** Node + Express 5 + TypeScript
- **Database:** SQLite via Node's built-in `node:sqlite` (Node 22.5+) — zero
  external setup. On older Node the server automatically falls back to a
  JSON file behind the same interface.

If the backend is unreachable, the frontend falls back to bundled content so
the page never looks broken; writes (score submit, contact form) report
errors honestly instead of faking success.

## Prerequisites

- **Node.js 20+** (22.5+ or 24 recommended for built-in SQLite) and npm.
  Check with `node --version`.
- Optional: Docker + Docker Compose for the one-command run.

## Run it locally (two terminals)

**Terminal 1 — backend** (API on http://localhost:4000):

```bash
cd backend
npm install
npm run dev
```

**Terminal 2 — frontend** (site on http://localhost:5173):

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. In development, Vite proxies `/api` calls to the
backend, so there is no CORS setup to fight with.

Production-style run without Docker:

```bash
# backend
cd backend && npm install && npm run build && npm start   # :4000
# frontend
cd frontend && npm install && npm run build && npm run preview  # :4173
```

## Run it with Docker (one command)

```bash
docker compose up --build
```

- Site: http://localhost:5173 (nginx serves the built frontend and proxies
  `/api` to the backend)
- API health: http://localhost:4000/api/health
- Scores and contact messages persist in the `arcade-data` Docker volume.

## The game

The hero court is playable Pong: you (left) vs RITESH (right), first to 11.
A demo rally auto-plays while idle; move the mouse over the court, use
arrow keys / W / S, or touch the left edge on mobile to take control.
Sound is off by default — toggle it under the court. When a match ends you
can submit your score to the Level 04 leaderboard.

## API

| Method | Route              | What it does                                  |
| ------ | ------------------ | --------------------------------------------- |
| GET    | `/api/health`      | Liveness + storage kind                       |
| GET    | `/api/projects`    | Selected-work entries                         |
| GET    | `/api/stack`       | The 16 character-select skills                |
| GET    | `/api/achievements`| Level 04 high-score entries                   |
| GET    | `/api/scores`      | Top 10 Pong leaderboard rows                  |
| POST   | `/api/scores`      | `{ name, score }` — validated (`0-11`), 201 on success |
| POST   | `/api/contact`     | `{ name, email, message }` — stored + optional webhook |

Errors always return `{ error, details? }` JSON with a 400/403/404/429/500
status. The leaderboard starts empty and populates from real player runs
across Pong, Snake, Breakout, and Dodge.

To read saved contact messages locally or inside Docker:

```bash
cd backend && npm run contacts
# or in Docker:
docker compose exec backend node dist/contacts.js
```

Run backend tests:

```bash
cd backend && npm test
```

## Editing content

All content lives in `backend/src/data.ts` (projects, skills, achievements,
seed scores). After editing, regenerate the frontend's offline fallback so
the two cannot drift:

```bash
cd backend && npm run gen:fallback
```

That rewrites `frontend/src/data/fallback.ts` from the seed. Do not edit
the fallback file by hand.

## Contact details

This project ships with **no contact details in code** — the Final Boss
contact form is the way in, and messages land in the backend database.
If you want your details shown on the page, fill them in
`frontend/src/config.ts` (`CONTACT`) and they will render in the Final
Boss section. They are your details; adding them is your call.

## Environment variables (backend)

Copy `backend/.env.example` to `backend/.env` to override:

- `PORT` — API port (default `4000`)
- `DB_PATH` — SQLite file path (default `./data/arcade.db`)
- `CORS_ORIGINS` — comma-separated allowed browser origins
  (default the Vite dev origins)
- `CONTACT_WEBHOOK_URL` — optional webhook URL that receives contact-form
  submissions as JSON `POST`s

Frontend: set `VITE_API_URL` at build time if the API lives on a different
domain than the site, e.g.
`VITE_API_URL=https://your-api.example.com npm run build`.

## Project structure

```
arcade-portfolio/
  frontend/    React 19 + TypeScript + Vite + Tailwind v4 + Framer Motion
    src/components/  Nav, Hero (Pong), SelectedWork, PlayerProfile,
                     CharacterSelect, HighScores, FinalBoss, ...
    src/api/         API client with offline fallback
    src/data/        generated fallback content (do not edit by hand)
    src/config.ts    contact placeholders + API base URL
  backend/     Node + Express 5 + TypeScript
    src/data.ts      seed content (single source of truth)
    src/routes.ts    API routes + validation
    src/db.ts        SQLite / JSON storage layer
    scripts/         fallback generator
  docker-compose.yml
```

## Deployment notes

- Frontend is a static build (`frontend/dist`) — any static host works.
  Point `/api` at the backend via the host's proxy rules, or build with
  `VITE_API_URL` set to the API's public URL.
- Backend is a plain Node server: `npm run build && npm start` behind any
  process manager or container host. Give it a persistent disk for
  `DB_PATH` if you want scores/messages to survive restarts, and set
  `CORS_ORIGINS` to your site's origin.
