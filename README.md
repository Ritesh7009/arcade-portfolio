# Ritesh Choubey — Backend Developer Portfolio (`ritesh.dev`)

Interactive developer portfolio built with a light-cream neo-brutalist arcade visual language (`#f5f0e4` cream, hard ink borders, offset shadows) paired with a real Node.js / Express / SQLite API, full project case studies, accessibility checks targeting WCAG 2.2 AA, and four playable canvas games.

- **Target Domain:** `https://ritesh.dev`
- **API Target:** `https://api.ritesh.dev`
- **Owner:** Ritesh Choubey ([github.com/Ritesh7009](https://github.com/Ritesh7009) · [linkedin.com/in/riteshkumarchoubey](https://www.linkedin.com/in/riteshkumarchoubey/))

---

## Overview & Key Features

- **Recruiter-First Hero + Modular Arcade Engine (`frontend/src/components/Hero/`):** Prominent above-the-fold identity (`Backend Developer`), concise intro, direct `View Projects`, `Download Resume`, and `Contact Me` actions, paired with 4 playable canvas mini-games (`Pong`, `Snake`, `Breakout`, `Dodge`).
- **Performance & Motion Discipline:** Pause, game over, tab hiding and offscreen `IntersectionObserver` suspend the `requestAnimationFrame` loop when scrolled away; `visibilitychange` auto-pauses active matches; Web Audio SFX stays `OFF` by default and releases its context when inactive; `prefers-reduced-motion` is respected across UI and game canvas physics; modal dialogs use lazy code-splitting and keyboard focus trapping.
- **Selected Work & Case Studies (`SelectedWork.tsx`, `ProjectModal.tsx`):** Showcases `MandiSaathi`, `NetaWatch`, `KisanSarthi`, `RepoSentry AI`, and `NICSYS Tea` (with `ShopAura` under Additional Projects), using optimized WebP screenshots, problem/contribution framing, project outcomes, and keyboard-accessible case study modals.
- **About, Categorized Skills, Achievements & Leaderboard:** Honest first-person bio (`3skill` internship + SATI Vidisha B.Tech CSE IoT ’28), category-filterable skills without fabricated percentages (`Python` and `FastAPI` clearly marked as learning), achievements separated from the optional client-submitted arcade leaderboard.
- **Hardened Node.js + SQLite Backend (`backend/`):** Built-in `node:sqlite` (`WAL` mode, startup directory writability check, fail-fast production check), per-game score bounds, in-memory rate limiting, duplicate-submission prevention (`409`), honeypot filtering, non-PII request logging, security headers, and bundled fallback consistency check (`check:fallback`).

---

## Running without a backend

The default build uses Express and SQLite. For an intentionally static preview, run `VITE_STATIC=true npm run build` in `frontend/` and serve `dist/`. It uses bundled content, keeps the best ten scores per game in that browser, and opens a draft in the visitor’s email app. The visitor must send the draft. Clearing browser storage removes local scores. Static builds never submit messages to the API or synchronize scores.

For the full deployment, leave `VITE_STATIC` unset or set it to `false` and follow [DEPLOYMENT.md](DEPLOYMENT.md). A temporary API failure in that build still offers retries.

## Project Screenshots

| Project | Live Preview Asset |
| --- | --- |
| **MandiSaathi** | [mandisaathi.webp](frontend/public/projects/mandisaathi.webp) |
| **NetaWatch** | [netawatch.webp](frontend/public/projects/netawatch.webp) |
| **KisanSarthi** | [kisansarthi.webp](frontend/public/projects/kisansarthi.webp) |
| **NICSYS Tea** | [nicsys-tea.webp](frontend/public/projects/nicsys-tea.webp) |

---

## Architecture

```
Browser (https://ritesh.dev)
  ├── Static React 19 + Vite + Tailwind v4 SPA (Vercel)
  ├── Graceful fallback bundle (frontend/src/data/fallback.ts)
  └── HTTPS JSON API requests (VITE_API_URL=https://api.ritesh.dev)
         │
         ▼
Express 5 TypeScript API (Render / Docker)
  ├── GET  /api/health
  ├── GET  /api/projects | /api/stack | /api/achievements
  ├── GET  /api/scores?game=pong|snake|breakout|dodge
  ├── POST /api/scores   (bounded, rate-limited, duplicate-guarded)
  ├── POST /api/contact  (validated, honeypot, webhook optional)
  └── SQLite persistence (node:sqlite -> /data/arcade.db)
```

---

## Repository Structure

```
.
├── backend/
│   ├── src/
│   │   ├── data.ts          # Source of truth for projects, stack & achievements
│   │   ├── db.ts            # SQLite store (WAL, dir check) + dev JSON fallback
│   │   ├── routes.ts        # Validation, rate limits, duplicate guards, webhooks
│   │   ├── contacts.ts      # CLI tool to read stored contact submissions
│   │   └── index.ts         # Express server, CORS, security headers, graceful shutdown
│   ├── scripts/
│   │   ├── gen-fallback.ts  # Generates frontend/src/data/fallback.ts from data.ts
│   │   └── check-fallback.ts# CI check verifying fallback.ts is in sync
│   ├── test/api.test.ts     # Node test runner API & persistence tests
│   └── Dockerfile
├── frontend/
│   ├── public/              # Static assets (Resume PDF, og-card.png, WebP screenshots)
│   ├── src/
│   │   ├── api/client.ts    # Typed API client with offline read fallback
│   │   ├── components/Hero/ # Refactored Hero intro, cabinet UI & custom hooks
│   │   ├── components/      # Nav, SelectedWork, ProjectModal, Profile, Skills, Contact
│   │   └── games/arcade.ts  # Pure canvas Pong/Snake/Breakout/Dodge engine
│   ├── Dockerfile & nginx.conf
│   └── vercel.json
├── e2e/portfolio_e2e.py     # Playwright E2E, responsive (320-2560px) & a11y suite
├── docker-compose.yml       # Full stack local container setup with persistent volume
├── render.yaml              # Render blueprint for backend + persistent disk
├── DEPLOYMENT.md            # Step-by-step Vercel + Render + ritesh.dev guide
└── .github/workflows/ci.yml # CI pipeline (backend + frontend tests, typecheck & builds)
```

---

## Local Development Setup

**Prerequisites:** Node.js `24.x` with built-in `node:sqlite` and bundled npm. Run `nvm use` at the repository root.

1. **Install dependencies:**
   ```bash
   cd backend && npm ci
   cd ../frontend && npm ci
   ```
2. **Configure environment (optional for local dev):**
   - Copy `backend/.env.example` to `backend/.env` if customising port, CORS, or webhook.
   - Leave `frontend/.env` unset locally so Vite's `/api` proxy routes cleanly to `http://localhost:4000`.
3. **Run backend & frontend in separate terminals:**
   ```bash
   # Terminal 1 (http://localhost:4000)
   cd backend && npm run dev

   # Terminal 2 (http://localhost:5173)
   cd frontend && npm run dev
   ```

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
| --- | --- | --- |
| `NODE_ENV` | `development` | Set to `production` when hosted; enforces SQLite persistence |
| `PORT` | `4000` | Port Express listens on (set automatically by hosting providers) |
| `DB_PATH` | `./data/arcade.db` | Production requires an explicit absolute SQLite file path (`/data/arcade.db` in Docker/Render) |
| `ALLOW_JSON_FALLBACK` | `false` | Only development/test can opt into JSON when SQLite is unavailable |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Development defaults only. Production requires explicit exact HTTPS origins. See DEPLOYMENT.md for loopback exceptions |
| `CONTACT_WEBHOOK_URL` | `""` | Optional private HTTPS JSON receiver after storage. Never send real submissions to a test webhook |

### Frontend (`frontend/.env`)

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_URL` | `""` (relative `/api`) | Set to `https://api.ritesh.dev` in production |

---

## Docker Setup

Run the complete frontend (Nginx) + backend (Node 24 + SQLite volume) stack locally:

```bash
docker compose up --build
```

- Frontend: `http://localhost:5173`
- API Health Check: `http://localhost:4000/api/health`
- Persistent data volume: `arcade-data` mapped to `/data`

---

## API Reference

| Method & Endpoint | Description | Notes |
| --- | --- | --- |
| `GET /api/health` | Health check (`status`, `store`, `time`) | 200 on storage access or 503 on failure |
| `GET /api/projects` | Portfolio case-study dataset | Featured + additional projects |
| `GET /api/stack` | Categorized technical skills | Languages, Backend, Frontend, Databases, Tools |
| `GET /api/achievements` | Reported achievement & project milestones | Category-labelled entries |
| `GET /api/scores?game=` | Top 10 leaderboard scores | Omit for percentage ranking or filter by `pong \| snake \| breakout \| dodge` |
| `POST /api/scores` | Submit score (`{ name, score, game }`) | Per-game score bounds, rate limit & 30s dedupe (`409`) |
| `POST /api/contact` | Submit inquiry (`{ name, email, message }`) | Honeypot checked, rate limit & 5m dedupe (`409`) |

---

## Testing & Verification

```bash
# Backend typecheck, API/DB tests, fallback sync check, production build
cd backend
npm run lint && npm run typecheck && npm run check:fallback && npm test && npm run build

# Frontend Vitest unit/component suite, typecheck, production build
cd ../frontend
npm test && npm run lint && npm run typecheck && npm run build

# Read stored contact messages locally
cd ../backend && npm run contacts
```

From the repository root after both builds, use free local ports 4000, 4173 and 5173. Run the two integration suites sequentially.

```bash
python3 -m pip install -r e2e/requirements.txt
python3 -m playwright install --with-deps chromium
python3 e2e/verify.py
bash e2e/docker-smoke.sh
```

The Python runner manages the production API, isolated databases, Vite preview and Playwright tests. It disables external notifications and tests recovery, preflight, accessibility, keyboard and touch flows, all 11 widths and intentional offline recovery. Set E2E_SCREENSHOT_DIR to keep screenshots in a specific directory. The Docker test creates and removes a separate project and volume. CI runs both suites and collects browser diagnostics on failure. Lighthouse runs as an advisory report without a score gate.

## Submission and ranking behavior

* Real writes require HTTP 201 and a positive record ID. The existing honeypot returns a decoy ID of zero without storing or notifying. Invalid input returns 400, confirmed repeats 409, rate limits 429 and unavailable storage 503. Timeout leaves storage uncertain. Retry the same submission to let the server detect recent duplicates.
* Each API process remembers up to 2,000 successful digests per route. Restart, expiration or eviction clears protection. Use a single instance. Contacts retain internal paragraphs and Unicode. Optional webhook delivery is best effort.
* Pong opens by default. New Pong entries require an 11-point win, Snake and Breakout accept multiples of 10 through 500, and Dodge accepts positive integers through 5,000. Overall orders by raw score divided by the game maximum times 100, then newest ID, before taking ten rows. The UI labels client submissions as unverified. Existing rows retain raw points.

See [FINAL_AUDIT_REPORT.md](./FINAL_AUDIT_REPORT.md) for measured verification results and owner review items.

---

## Updating Portfolio Content

`backend/src/data.ts` is the single source of truth for projects, stack, and achievements. After editing `backend/src/data.ts`, regenerate the frontend offline fallback bundle and confirm sync:

```bash
cd backend && npm run gen:fallback && npm run check:fallback
```

CI automatically runs `npm run check:fallback` and fails if `frontend/src/data/fallback.ts` is out of date.

---

## Deployment & Operations

See [DEPLOYMENT.md](./DEPLOYMENT.md) for complete step-by-step instructions covering Vercel (`ritesh.dev`), Render (`api.ritesh.dev`), persistent disk configuration, DNS records, HTTPS checks, SQLite backup/restore commands, and deployment rollback.
