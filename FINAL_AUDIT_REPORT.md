# Final Audit Report — Arcade Portfolio (`ritesh.dev`)

**Branch:** `feat/portfolio-production-upgrade` (never pushed directly to `main`)  
**Owner:** Ritesh Choubey  
**Target Architecture:** Frontend (`https://ritesh.dev` on Vercel) + Backend API (`https://api.ritesh.dev` on Render with persistent SQLite disk)

---

## Latest Verification Snapshot (17 Dec 2026)

- **Backend:** `npm run typecheck`, `npm run lint` (`oxlint`, 0 warnings/errors), `npm run check:fallback`, **13/13** `node:test` integration/reliability tests, and `tsc` build all **PASS**.
- **Frontend:** `npm run typecheck`, `npm run lint` (`oxlint`, 0 warnings/errors across 38 files), **17/17** Vitest tests, and `vite build` all **PASS**.
- **End-to-End (`e2e/verify.py`):** SQLite persistence + backup/restore, all **10** functional E2E checks, all **11** responsive widths (`320px`–`2560px`, zero horizontal overflow, full above-the-fold Hero cabinet at `1440×786`, `cabinetBottomPx = 771px`), `axe-core` WCAG 2.2 AA (`0` violations), and lab vitals (`LCP = 260 ms`, `CLS = 0.000016`) all **PASS**.

---

## 1. Executive Summary

Transformed the arcade portfolio from a Pong-first showcase with Java-only framing and a 1,000-line monolithic `Hero.tsx` into a recruiter-friendly, modular, accessible **Backend Developer** portfolio preserving its light-cream neo-brutalist arcade visual identity and all four playable canvas games (`pong`, `snake`, `breakout`, `dodge`).

All unit, API, fallback-sync, responsive (`320px`–`2560px`), Playwright E2E, Docker build, and lab Lighthouse audits passed after the final code edit, with zero console errors and zero failed network requests.

---

## 2. Issues Discovered (Baseline Audit)

1. **Above-the-Fold UX & Overlaps:** The initial hero placed the role introduction and primary CTAs *below* the playable game court, pushing recruiter context below the fold on both `1280×800` desktop and `375×812` mobile. Inside the Pong court, the floating role card (`Java Full-Stack Developer`) and vertical `PLAYER ONE` label overlapped paddles and name typography on mobile.
2. **Positioning & Metadata Drift:** Copy across hero, profile, SEO metadata, structured JSON-LD, `<noscript>`, `site.webmanifest`, and `Ritesh_Choubey_Resume.pdf` reflected outdated `"Java Full-Stack Developer"` positioning and `NetaWatch` claims not backed by its GitHub source.
3. **Privacy Exposure:** Personal phone number appeared in `frontend/src/config.ts`, `FinalBoss.tsx` rendering, and `Ritesh_Choubey_Resume.pdf`.
4. **Monolithic Game Component & Resource Overhead:** `frontend/src/components/Hero.tsx` combined game state, RAF loop, keyboard/touch listeners, audio lifecycle, and modals in ~1,000 lines without offscreen `IntersectionObserver` loop suspension, `visibilitychange` auto-pause, or `AudioContext.close()` cleanup.
5. **Project Representation:** `MandiSaathi` and `RepoSentry AI` were missing from featured work; real screenshots and structured Problem / Contribution / Challenges / Highlights case-study modals were absent.
6. **Skills & Achievements Structure:** `PlayerProfile.tsx` had a decorative `73%` progress bar, skills lacked clear category grouping and learning indicators for `Python`/`FastAPI`, and `Achievements` shared Level 04 directly with `Arcade Leaderboard` without distinguishing categories (`Finalist`, `Participant`, `Submitted project`, `Personal project`).
7. **Section Reveal Visibility & Heading Scale:** `whileInView` animations starting at `opacity: 0` left lower sections blank before scroll intersection triggers fired; `ACHIEVEMENTS` touched the right edge at `375px` before clamp refinement.
8. **Backend Hardening & Deployment Gaps:** Production SQLite fallback could silently fall back to ephemeral JSON if misconfigured; duplicate rapid submissions (`POST /scores`, `POST /contact`) returned HTTP `201`; webhook logs printed contact email/message bodies; `frontend/vercel.json`, `render.yaml`, `DEPLOYMENT.md`, and CI workflows were absent.

---

## 3. Issues Resolved & Improvements Implemented

### Architecture & Game Engine Refactoring
- Split `frontend/src/components/Hero.tsx` into modular components and hooks under `frontend/src/components/Hero/`:
  - `Hero.tsx`, `HeroIntroduction.tsx`, `GameSelector.tsx`, `GameCanvas.tsx`, `GameControls.tsx`, `GameInstructions.tsx`, `GameOverlay.tsx`, `ScoreSubmission.tsx`
  - `hooks/useGameSession.ts`, `hooks/useGameLoop.ts`, `hooks/useGameInput.ts`, `hooks/useGameAudio.ts`
- Added `IntersectionObserver` loop suspension when scrolled offscreen, `visibilitychange` auto-pause for active matches, `AudioContext.close()` cleanup on unmount, sound disabled by default (`OFF`), and keyboard isolation protecting form inputs and normal page scrolling.
- Code-split lazy dialogs (`GameInstructions` 3.50 kB, `ProjectModal` 5.77 kB) with `Tab` focus trapping, `Escape` handling, and trigger focus restoration.

### UI/UX & Content Positioning
- Positioned `"Backend Developer"` above the fold (`HeroIntroduction.tsx`) with intro (`"I build backend systems, real-time applications and AI-powered products. Currently exploring Python and FastAPI."`), CTAs (`View Projects`, `Download Resume`, `Contact Me`), and explicit skip-to-projects access.
- Simplified `Nav.tsx` labels (`Home`, `Projects`, `About`, `Skills`, `Achievements`, `Contact`, `Resume`) with accessible mobile drawer focus management.
- Redesigned `SelectedWork.tsx` + `ProjectModal.tsx` with prioritized featured projects (`MandiSaathi`, `NetaWatch`, `KisanSarthi`, `RepoSentry AI`, `NICSYS Tea`) and `ShopAura` under Additional Projects, backed by verified GitHub/live deployment facts and optimized WebP screenshots (`mandisaathi.webp`, `netawatch.webp`, `kisansarthi.webp`, `nicsys-tea.webp`).
- Updated `PlayerProfile.tsx` with first-person engineering bio and removed the decorative `73%` bar; updated `CharacterSelect.tsx` with category filters (`Languages`, `Backend`, `Frontend`, `Databases`, `Tools & Infrastructure`), `LEARNING` badges for `Python`/`FastAPI`, and `APPLIED IN` project tags without percentages.
- Separated `Achievements.tsx` (Level 04 primary section) from `HighScores.tsx` (secondary Bonus Stage with `CLIENT-SUBMITTED SCORES · UNVERIFIED` indicator and loading/offline/empty states).
- Removed the personal phone number from `frontend/src/config.ts`, `FinalBoss.tsx`, `Ritesh_Choubey_Resume.pdf`, and SEO metadata (git history untouched), while keeping Email, GitHub, LinkedIn, Resume download, and client/server validated contact form.
- Removed `opacity: 0` initial hiding across section headers and content blocks so all sections render visibly without waiting on scroll intersection triggers, and adjusted `SectionHeader.tsx` fluid clamp for clean mobile fit.

### Backend & SEO Improvements
- Hardened `backend/src/db.ts`, `routes.ts`, and `index.ts`: directory writability validation on startup, fail-fast SQLite enforcement when `NODE_ENV=production` (unless `ALLOW_JSON_FALLBACK=true`), `WAL` pragma, duplicate-submission `409` guards (`30s` scores, `5m` contacts), non-PII structured logging, security response headers, and startup env validation.
- Updated `backend/src/data.ts`, regenerated `frontend/src/data/fallback.ts`, and added `backend/scripts/check-fallback.ts` enforced in CI.
- Updated `frontend/index.html`, `frontend/public/site.webmanifest`, `frontend/public/og-card.png` (`1200×630`), `frontend/public/apple-touch-icon.png` (`180×180`), and `frontend/public/Ritesh_Choubey_Resume.pdf`.

---

## 4. Files Created & Modified

### Created
- `.github/workflows/ci.yml`
- `DEPLOYMENT.md`
- `FINAL_AUDIT_REPORT.md`
- `backend/scripts/check-fallback.ts`
- `e2e/portfolio_e2e.py`
- `frontend/.env.example`
- `frontend/vercel.json`
- `frontend/vitest.config.ts`
- `frontend/public/apple-touch-icon.png`
- `frontend/public/projects/{mandisaathi,netawatch,kisansarthi,nicsys-tea}.webp`
- `frontend/src/api/client.test.ts`
- `frontend/src/components/Achievements.tsx`
- `frontend/src/components/Hero/{Hero,HeroIntroduction,GameSelector,GameCanvas,GameControls,GameInstructions,GameOverlay,ScoreSubmission}.tsx`
- `frontend/src/components/Hero/hooks/{useGameAudio,useGameInput,useGameLoop,useGameSession}.ts`
- `frontend/src/components/Portfolio.test.tsx`
- `frontend/src/components/ProjectModal.tsx`
- `frontend/src/games/arcade.test.ts`
- `frontend/src/test/setup.ts`
- `render.yaml`

### Modified / Deleted
- Modified: `README.md`, `docker-compose.yml`, `backend/.env.example`, `backend/Dockerfile`, `backend/package.json`, `backend/scripts/gen-fallback.ts`, `backend/src/{data,db,index,routes}.ts`, `backend/test/api.test.ts`, `frontend/index.html`, `frontend/nginx.conf`, `frontend/package.json`, `frontend/package-lock.json`, `frontend/public/{Ritesh_Choubey_Resume.pdf,og-card.png,site.webmanifest}`, `frontend/src/{App,config,types}.ts` / `App.tsx`, `frontend/src/data/fallback.ts`, `frontend/src/components/{CharacterSelect,FinalBoss,HighScores,Nav,PlayerProfile,SectionHeader,SelectedWork}.tsx`, `frontend/vite.config.ts`
- Deleted: monolithic `frontend/src/components/Hero.tsx` (replaced by `frontend/src/components/Hero/*`)

---

## 5. Verification Results (historical run at 7842c26)

| Check | Status | Measured Details |
| --- | --- | --- |
| **Backend Typecheck (`tsc --noEmit`)** | PASS | Exit code `0`, 0 errors |
| **Backend Fallback Sync (`check:fallback`)** | PASS | `frontend/src/data/fallback.ts` verified in sync with `backend/src/data.ts` |
| **Backend API & DB Tests (`npm test`)** | PASS | 7 / 7 tests passed (`node:test`): `/health`, `/projects`, `/stack`, `/achievements`, per-game score bounds (`pong`, `snake`, `breakout`, `dodge`), duplicate `409` guards, contact validation & honeypot, SQLite persistence across reopen, `requireSqlite` failure test, rate limits, fallback sync |
| **Backend Production Build (`npm run build`)** | PASS | `tsc` compiled cleanly with exit code `0` |
| **Frontend Vitest Suite (`npm test`)** | PASS | 8 / 8 tests passed across 3 files (`arcade.test.ts`, `client.test.ts`, `Portfolio.test.tsx`) |
| **Frontend Typecheck (`tsc --noEmit`)** | PASS | Exit code `0`, 0 errors |
| **Frontend Production Build (`npm run build`)** | PASS | Bundle sizes: `index` JS `309.41 kB` (`95.17 kB` gzip; down from `431.23 kB` / `135.09 kB` gzip baseline), `motion` `137.98 kB` (`45.65 kB` gzip), `react` `4.21 kB` (`1.58 kB` gzip), lazy `ProjectModal` `5.77 kB`, lazy `GameInstructions` `3.50 kB`, CSS `36.08 kB` (`7.93 kB` gzip) |
| **Playwright E2E (`e2e/portfolio_e2e.py`)** | PASS | Tested production build (`vite preview` + built Node API) across all 11 viewports (`320`..`2560px`): zero horizontal overflow, H1 visible above fold, zero phone numbers, `0` console errors, `0` failed requests; game switching/pause/reset/instructions dialog, Case Study modal + `Escape` focus restoration, Resume PDF (`%PDF`), contact `201`, mobile drawer, and offline fallback all passed |
| **Docker Compose Build (`docker compose build`)** | PASS | Built `arcade-portfolio-backend` & `arcade-portfolio-frontend` images cleanly (`19.9s`); note: ran prior to final minor `SectionHeader.tsx` heading clamp tweak |
| **Lighthouse Lab Audit (127.0.0.1:4173)** | PASS | Laboratory scores (throttled simulated headless run, *not* real-user CrUX field data): **Performance 95**, **Accessibility 100**, **Best Practices 100**, **SEO 100**; FCP `1.6 s`, LCP `1.6 s`, CLS `0`, TBT `240 ms`, Speed Index `1.7 s`. Playwright unthrottled lab run: LCP `664 ms`, CLS `0.052`, FCP `664 ms` |
| **External Links Availability** | PARTIALLY VERIFIED | `mandisaathi.ai.studio`, `netawatch.ai.studio`, `kisansarthi.ai.studio`, `nicsys.ai.studio`, `github.com/Ritesh7009` + public repos all returned `HTTP 200`. LinkedIn returned HTTP `999` (automated crawler block; normal for LinkedIn) |
| **Live Production Deployment (`ritesh.dev` / `api.ritesh.dev`)** | NOT TESTED | Intentional per constraint — hosting accounts, DNS records, and public deploys were not modified autonomously |

---

## 6. Historical Deployment Readiness & Environment Variables

### Frontend (Vercel — Root Directory `frontend`)
- Build: `npm run build` | Output: `dist` | Config: `frontend/vercel.json`
- Env vars:
  - `VITE_API_URL=https://api.ritesh.dev` (required in production)

### Backend (Render / Railway — Root Directory `backend`)
- Build: `npm ci && npm run build` | Start: `npm start` | Health check: `/api/health` | Config: `render.yaml`
- Env vars:
  - `NODE_ENV=production` (required; enforces SQLite)
  - `DB_PATH=/data/arcade.db` (required; mount persistent 1 GB disk at `/data`)
  - `CORS_ORIGINS=https://ritesh.dev,https://www.ritesh.dev` (required)
  - `CONTACT_WEBHOOK_URL` (optional secret webhook URL; keep out of git)
  - `PORT` (automatically assigned by Render/Railway)

> **Paid hosting notice:** Persistent disk storage for SQLite (`/data/arcade.db`) requires a paid Render Web Service tier + Persistent Disk (Starter or higher) or a Railway Volume; Render Free tier instances reset ephemeral disk state on restart.

---

## 7. Information Requiring User Verification (`REQUIRES USER INPUT`)

1. **`RepoSentry AI` Repository / Links / Screenshots:** `RepoSentry AI` could not be inspected because no public GitHub repository exists under `Ritesh7009/RepoSentry*` and no local folder was found on this machine. The portfolio currently describes only automated static analysis + AI-assisted remediation in GitLab workflows with `liveUrl: null`, `repoUrl: null`, and `screenshotUrl: null`. Confirm if exact details or a screenshot/link should be added.
2. **Resume PII Review (`frontend/public/Ritesh_Choubey_Resume.pdf`):** Personal phone number was removed and location uses `"India"`. Please review `Ritesh_Choubey_Resume.pdf` to confirm remaining details (email `7009allthings@gmail.com`, CGPA `7.3`, SATI Vidisha graduation year `2028`, `3skill` internship dates) are accurate and approved for public download.
3. **Production Deployment Authorization:** Once you merge `feat/portfolio-production-upgrade` → `main`, follow `DEPLOYMENT.md` to import into Vercel (`ritesh.dev`) and Render (`api.ritesh.dev`) and configure DNS records.

