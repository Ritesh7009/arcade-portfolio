# Production Deployment Guide

Architecture overview:
- **Frontend (`frontend/`)**: Hosted on Vercel at `https://ritesh.dev` (`www.ritesh.dev` redirecting cleanly).
- **Backend (`backend/`)**: Hosted on Render (or Railway) at `https://api.ritesh.dev` with a persistent disk mounted at `/data` for SQLite (`/data/arcade.db`).

---

## 1. Deploy Backend (`backend/` on Render)

> **Paid feature note:** Attaching a persistent disk on Render (or volume on Railway) for `/data/arcade.db` requires a paid plan (Render Starter web service + Persistent Disk). Render's Free tier uses an ephemeral filesystem where SQLite data resets on every restart/deploy.

### Option A — Render Blueprint (`render.yaml`)

1. Sign in to [Render](https://dashboard.render.com) and click **New → Blueprint**.
2. Connect the `https://github.com/Ritesh7009/arcade-portfolio` repository (or the release branch once merged to `main`).
3. Render automatically reads `render.yaml` from the repo root:
   - **Root Directory:** `backend`
   - **Build Command:** `npm ci && npm run build`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
   - **Disk:** `arcade-data` mounted at `/data` (1 GB)
4. Verify / add environment variables in the Render dashboard:

| Key | Value | Required |
| --- | --- | --- |
| `NODE_ENV` | `production` | Yes |
| `DB_PATH` | `/data/arcade.db` | Yes |
| `CORS_ORIGINS` | `https://ritesh.dev,https://www.ritesh.dev` | Yes |
| `CONTACT_WEBHOOK_URL` | Slack/Discord/ntfy webhook URL (keep secret) | Optional |

> `PORT` is injected automatically by Render; `backend/src/index.ts` reads `process.env.PORT`.
> Never set `ALLOW_JSON_FALLBACK=true` in production; `index.ts` enforces SQLite persistence when `NODE_ENV=production`.

### Option B — Railway (Equivalent)

1. Create a new service pointing to the `backend` root directory.
2. Attach a persistent Volume mounted at `/data`.
3. Set Build Command `npm ci && npm run build`, Start Command `npm start`, Healthcheck Path `/api/health`, and the same environment variables (`NODE_ENV=production`, `DB_PATH=/data/arcade.db`, `CORS_ORIGINS=https://ritesh.dev,https://www.ritesh.dev`, optional `CONTACT_WEBHOOK_URL`).

---

## 2. Attach `api.ritesh.dev` Custom Domain

1. In Render → Service **Settings → Custom Domains**, add `api.ritesh.dev`.
2. Copy the Render-issued CNAME target (e.g., `<service-name>.onrender.com`).
3. At your DNS provider for `ritesh.dev`, add the CNAME record for `api` using the exact value displayed in Render.
4. Click **Verify** in Render and wait for TLS certificate provisioning (`https://api.ritesh.dev/api/health` must return `{"status":"ok","store":"sqlite",...}`).

---

## 3. Deploy Frontend (`frontend/` on Vercel)

1. Sign in to [Vercel](https://vercel.com) and click **Add New… → Project**.
2. Import `Ritesh7009/arcade-portfolio`.
3. Configure project settings:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add Environment Variable (for **Production** and **Preview** if desired):
   - `VITE_API_URL=https://api.ritesh.dev` (no trailing slash)
5. Deploy (`frontend/vercel.json` handles SPA rewrites, asset caching, and security headers).

---

## 4. Connect `ritesh.dev` & `www.ritesh.dev`

1. In Vercel → Project **Settings → Domains**, add `ritesh.dev` and `www.ritesh.dev`.
2. Choose `ritesh.dev` as the primary domain and configure `www.ritesh.dev` to redirect (308) to `https://ritesh.dev`.
3. At your DNS registrar, configure the exact `A` / `CNAME` records issued by Vercel (do not guess IP addresses — use Vercel's displayed values).
4. Wait for TLS certificates to issue and confirm DNS propagation.

---

## 5. Post-Deployment Verification Checklist

Run these checks once both domains resolve over HTTPS:

```bash
# 1. Verify backend health and SQLite store
curl -fsS https://api.ritesh.dev/api/health

# 2. Verify HTTPS headers on frontend and resume availability
curl -I https://ritesh.dev/
curl -I https://ritesh.dev/Ritesh_Choubey_Resume.pdf

# 3. Verify CORS permits https://ritesh.dev and rejects unauthorized origins
curl -i -H "Origin: https://ritesh.dev" https://api.ritesh.dev/api/projects
```

Then verify in an incognito browser on `https://ritesh.dev`:
1. Play a round of Snake or Pong and submit a leaderboard score → hard-refresh (`Ctrl+Shift+R`) and trigger a backend redeploy or restart on Render → confirm the score persists from `/data/arcade.db`.
2. Submit the Contact form with a test message → confirm HTTP `201`, no console errors, and retrieve stored contact messages inside a Render Shell session:

```bash
cd backend && npm run contacts
```

> **Security note:** Contact submissions are never exposed via HTTP API; retrieve them only via Render Shell / SSH (`npm run contacts`) or optional server-side `CONTACT_WEBHOOK_URL`.

---

## 6. SQLite Backup, Restore, and Rollback

### Backup & Restore (`/data/arcade.db`)

Inside Render Shell (or Docker container):

```bash
# Safe consistent backup while server runs (creates single clean backup file)
node -e "const { DatabaseSync } = require('node:sqlite'); const db = new DatabaseSync('/data/arcade.db'); db.exec(\"VACUUM INTO '/data/arcade-backup.db'\"); db.close();"

# Restore (stop service first, then replace DB and remove stale WAL/SHM files)
rm -f /data/arcade.db-wal /data/arcade.db-shm
mv /data/arcade-backup.db /data/arcade.db
```

### Rolling Back Failed Deployments

- **Vercel:** Open Vercel → **Deployments**, click the `…` menu on the last known working deployment, and select **Instant Rollback**.
- **Render:** Open Render → **Events** / **Deploys**, locate the previous healthy deploy, and click **Rollback to this deploy** (note: `/data/arcade.db` remains intact on the persistent disk).

