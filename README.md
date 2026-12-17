# Ritesh Choubey — Arcade portfolio

[Ritesh Choubey’s backend developer portfolio](https://ritesh.dev/) · [GitHub](https://github.com/Ritesh7009) · [LinkedIn](https://www.linkedin.com/in/riteshkumarchoubey/)

A React 19, TypeScript and Tailwind CSS portfolio with project case studies and four playable games. The public Render site serves a static Vite build. The browser stores the ten best scores per game. Clearing site storage removes these scores. The contact form opens a draft that the visitor sends from their email app. The optional Express and SQLite service supports shared scores and stored messages in full-stack mode.

## Preview the static site

Use Node.js 24. From the repository root on Linux or macOS, run

```bash
cd frontend
npm ci --include=dev
VITE_STATIC=true npm run build
npm run preview
```

Open [the preview](http://localhost:4173). For deployment settings and branch selection, see [DEPLOYMENT.md](DEPLOYMENT.md).

## Search visibility

The production build renders the homepage into HTML before upload. React adds game controls, saved player data and dialogs in the browser. Both builds use the same profile, projects and canonical address. The HTML includes the name, role, GitHub, LinkedIn, résumé and project links without waiting for API calls or JavaScript.

Use the [search checklist](DEPLOYMENT.md#search-indexing) after an approved release. Lighthouse checks technical signals. Search Console shows actual search impressions, clicks and average positions.

## Content and source files

| Path | Purpose |
| --- | --- |
| `backend/src/data.ts` | Edit projects, skills and achievements here |
| `frontend/src/data/fallback.ts` | Generated content used by the static site |
| `frontend/src/config.ts` | Contact links |
| `frontend/public/` | Résumé, project screenshots and sharing assets |
| `frontend/src/components/Hero/` | Arcade interface and controls |
| `frontend/src/games/arcade.ts` | Pong, Snake, Breakout and Dodge |

After changing the portfolio data, run these commands from the repository root and commit both the source and generated files.

```bash
cd backend
npm ci
npm run gen:fallback
npm run check:fallback
```

## Full-stack local development

Leave `VITE_STATIC` unset or set it to `false` to use the API. Rebuild after changing this setting.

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
| `GOOGLE_SITE_VERIFICATION` | unset | Optional public Search Console HTML verification value. Only set it for the owner’s account. |
| `VITE_STATIC` | unset | Set to `true` at build time for the static portfolio |
| `VITE_API_URL` | `""` (relative `/api`) | Leave blank for the local proxy or static site. Use an HTTPS origin for a separately hosted API |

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

## Optional API reference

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

## API submission and ranking behavior

* Real writes require HTTP 201 and a positive record ID. The existing honeypot returns a decoy ID of zero without storing or notifying. Invalid input returns 400, confirmed repeats 409, rate limits 429 and unavailable storage 503. Timeout leaves storage uncertain. Retry the same submission to let the server detect recent duplicates.
* Each API process remembers up to 2,000 successful digests per route. Restart, expiration or eviction clears protection. Use a single instance. Contacts retain internal paragraphs and Unicode. Optional webhook delivery is best effort.
* Pong opens by default. New Pong entries require an 11-point win, Snake and Breakout accept multiples of 10 through 500, and Dodge accepts positive integers through 5,000. Overall orders by raw score divided by the game maximum times 100, then newest ID, before taking ten rows. The UI labels client submissions as unverified. Existing rows retain raw points.
