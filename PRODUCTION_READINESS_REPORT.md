# Arcade portfolio production readiness

## Screencast follow-up, 17 December 2026

PR #1 had already merged when this follow-up began. The feature branch was clean at `45b7ade`. The recording matched three subsequent static-hosting commits through `30bcdcf`. The feature branch incorporates those commits. Express and SQLite remain the default. Only an explicit `VITE_STATIC=true` build uses browser-local scores and mail drafts. This work leaves main, deployment branches and public hosting unchanged.

| Finding | Correction |
| --- | --- |
| Switching projects unmounted a working screenshot before the next one decoded. NetaWatch and KisanSarthi each showed about 1.8 seconds of empty preview in the recording. | SelectedWork and ProjectModal share ProjectPreview. Images preload near the work section, retain their native aspect ratio and transition after decoding. A loading label identifies the pending selection. Failed images use existing text details. The summary keeps the role and a shorter stack list. Case studies retain full details. ShopAura fills the available row. |
| Controls were below a tall court. Moving a pointer over a demo started a match. | Hero controls sit beside the scores on desktop and above them on phones. Play brings the court into view. Hover leaves demos running, vertical scrolling remains available during demos and Pong labels sit clear of paddles. The narrowest width exposed a clipped decorative surname, corrected by reducing its minimum font size. |
| The fixed desktop bar obscured headings. Achievements used a negative margin. Similar reveals and oversized contact text delayed access to content. | The bar retracts when scrolling down and returns on upward scroll, top-edge mouse movement or keyboard focus. Ranks align to the header. The ticker alternates direction, profile and milestone reveals vary, progress takes 550 ms, and the two-line contact heading leaves room for an internship invitation. Reduced motion is respected. |
| The skills panel defaulted to a learning item and described learning as project use. | Spring Boot is selected initially. Learning items omit the project list. The grid fills odd final rows, details fit their content and mobile selection scrolls the detail panel into view. |
| The recorded build used different contact and leaderboard behavior. A local score below the top ten could report success after being discarded. | README, DEPLOYMENT and the frontend example describe both modes. ScoreSubmission and HighScores identify browser-only storage. The client uses the game engine’s scoring limits and reports a failed write or a score outside the local top ten. |

### Verification for the follow-up

* **PASS** for Node 24 clean installs, type checks, lint, fallback synchronization, builds, 17 frontend tests and 13 backend tests. Both npm audits reported zero vulnerabilities.
* **PASS** for the production preview in Chromium at 11 widths, with no unexpected console or network failures. The new tests delay NetaWatch until KisanSarthi is selected, check the last decoded image, verify navigation recovery and measure the ranks and court watermark. Hover leaves Pong in demo. Mobile tests verify the court comes into view after Play and the selected skill appears after tapping the last tile. Axe reported no violations in the 320px and 1280px checks.
* **PASS** for SQLite restart, WAL backup and restore, preflight, contact persistence and score retrieval. Compose initially encountered a port collision with the local API test. Separate runs passed both image builds, startup, score retrieval after container recreation, Nginx checks and PDF delivery.
* **PASS** for the static build in Chromium at 320, 375, 1024, 1280 and 1440px. All four games, project selection, skill selection and email-draft labels were checked with no API calls. Local score tests cover refresh, ranking, storage rejection and a full board. External mail delivery was **NOT TESTED**.
* **PASS** for Lighthouse accessibility, best practices and SEO at 100 each. Lab LCP was 0.76–0.77 s with CLS 0 in three production preview runs. Real-user INP remains **NOT TESTED**. The Vite main chunk was 314.40 kB raw and 96.85 kB gzip. Playwright recorded 143,393 transferred JS bytes across the three initial scripts.
* **FAIL** for consistent Lighthouse performance of 95+. Production preview scores were 93, 87 and 89 with 303–524 ms of total blocking time. Three additional alternating comparisons used identical isolated Vite previews and a test-mode API. The previous commit 45b7ade scored 92, 95 and 93. This revision scored 89, 95 and 94. The median moved from 93 to 94. Both builds scored below the older audit on this machine. Style and layout were the largest main-thread cost on the production runs. These comparisons do not establish a real-user speed change.

The follow-up is **PARTIALLY VERIFIED** for release. Review the feature branch separately from the merged PR. Check performance on a consistent runner and profile initial layout before publication. The ownership, content and hosting checks below still apply. Independent working-directory edits made during the review are excluded from this snapshot.

## Original production pass for PR #1

Reviewed 17 December 2026 on `feat/portfolio-production-upgrade` for [PR #1](https://github.com/Ritesh7009/arcade-portfolio/pull/1). The starting tree was clean. Local, remote and PR head agreed on `7842c2631642ef28d16683b1b2443fce02d1fb00`. No newer branch commits were present.

## Executive summary

The correction pass retains React, Vite, the cream arcade layout, all four games, Express and SQLite. The main release risks were false duplicates after write failures, development defaults in production, unchecked storage health and an unreadable container runtime manifest. These are covered by regression tests. No production data, DNS, hosting accounts, paid services or PR merge were touched.

## Evidence

| Verification | Baseline | Corrected build |
| --- | --- | --- |
| Backend type check and build | PASS | PASS |
| Backend API and storage tests | PASS — 7/7 | PASS — 13/13 |
| Frontend type check and production build | PASS | PASS |
| Frontend unit and component tests | PASS — 8/8 | PASS — 14/14 |
| Fallback consistency | PASS | PASS |
| Clean npm ci, lint and npm audit in both packages | NOT TESTED as a combined baseline | PASS — no reported vulnerabilities |
| Playwright Chromium | PASS — 11 widths, no reported console errors or failed requests | PASS — expanded scenarios, 11 widths, no unexpected console errors, HTTP errors or request failures |
| axe WCAG A/AA rules through 2.2 | NOT TESTED | PASS — no violations on the tested 320 and 1280 layouts |
| Docker Compose builds | PASS — both images | PASS — both images |
| Compose startup, API and storage across forced recreation | NOT TESTED | PASS — including Nginx proxy, PDF MIME, SPA, headers and missing resources |
| Process restart, WAL backup, integrity and restore | NOT TESTED as a complete drill | PASS |
| Hosted frontend build simulation | NOT TESTED | PASS — VERCEL=1 rejected missing base and embedded https://api.ritesh.dev when configured |
| Live Vercel, Render, TLS and DNS | NOT TESTED | NOT TESTED |

Local runtime was Node 24.16.0. Docker used the Node 24 Alpine image. npm outdated identified newer majors of TypeScript, Node types, Vite, its React plugin and Framer Motion. Existing compatible ranges were current. No forced upgrades were used. Run the [README verification sequence](README.md#testing--verification) to reproduce.

## Findings and corrections

| Cause | Change and regression coverage |
| --- | --- |
| Duplicate keys were registered before writing and the form retained a full payload indefinitely | Synchronous check, insert, then SHA-256 digest registration. Both endpoints exercise 503 then 201, simultaneous 201/409, TTL boundaries and independent users. A ref guards repeated clicks. Failed messages remain editable. The client requires a real 201 receipt, handles a timeout and rejects the honeypot decoy. |
| Shared sanitization erased line breaks | Single-line fields reject controls. Messages retain Unicode, punctuation, paragraphs and tabs, normalize CRLF/CR and strip unwanted controls. Tested Hindi text and a plus-address through the UI, API, SQLite, CLI and mock webhook. |
| Notification errors could disclose details | Only accepted contacts trigger an optional, time-limited POST. Redirects are blocked. Rejected requests and HTTP errors log only generic information, status or record ID. Mock tests check order and uniqueness. Real notifications were disabled. |
| A default origin list masked missing production settings and an override permitted fallback | Explicit normalized origins, strict runtime, URL, port, file and boolean validation. Production requires SQLite and absolute DB_PATH. Tested forbidden lookalike origin, allowed origin, preflight, no-origin health and container loopback. |
| Health was unconditional and backup instructions risked discarding WAL data | Health probes file access and both tables. A temporary nested directory held a production-style DB. The API accepted a contact and score. Live VACUUM INTO, integrity check, SIGTERM, restart, separate restore and private retrieval preserved both. Legacy Pong migration and unavailable SQLite are covered. No HTTP contacts reader exists. |
| Image builds did not test runtime ownership | Startup initially failed because the non-root process could not read the copied package manifest. Explicit file modes and static asset permissions fixed startup. The test recreates both services and reads back the score before removing just its disposable volume. |
| A paused frame still scheduled its successor | Pause, help, game over, hidden page and offscreen states stop the loop. Resize redraws paused content. Resume resets timing and caps the simulation step. Idle sound contexts are released. Canvas instrumentation observed zero continuing clears during 350 ms stationary samples. |
| Mixed raw scores favored high point scales | Pong opens first. Overall ranks 100 × points / game maximum before LIMIT 10, then newest ID. Raw values remain stored. Tests cover four maxima, score increments, impossible entries, ties and lower raw scores outranking larger values. Requests ignore stale responses and preserve the last board on temporary failures. Retry and post-submit refresh are covered. |
| Overflow clipping hid real defects | Fixed the 320px Achievements heading, narrow skill labels, contact text, long player labels, short-screen overlays and home link accessible name. Instructions now use grouped buttons, lock background scroll and retain focus. Local font files and preloads preserve typefaces without external font calls. |
| CI checked packages in isolation | Added lint, disposable API and preview orchestration, bounded readiness, axe, failure screenshots and JSON, advisory Lighthouse, image builds and container recreation. Dependency caches, read-only repository permissions and job deadlines are configured. |

Duplicate protection lasts 30 seconds for scores and five minutes for contacts with 2,000 entries per route. It is per process and resets on restart or eviction. The existing rate limits still apply to attempts. Client scores remain unverified. This design assumes one SQLite writer service. Notification retries and exactly-once delivery across restarts are outside that guarantee.

## Browser and accessibility review

Full-page screenshots were inspected at 320, 360, 375, 390, 430, 768, 1024, 1280, 1440, 1920 and 2560 pixels. The final checks found no page-wide overflow or offscreen heading. Desktop and emulated touch flows covered navigation, project and contact targets, all six case studies, image decoding, dialog focus and Escape, résumé download, skill selection, sound, game controls, keyboard input, filters, score and contact submission, back to top and offline recovery. The suite explicitly scopes intentional network aborts. It treats unexpected failures as test failures.

Pong, Snake, Breakout and Dodge were switched, played, paused, resized, resumed, scrolled offscreen and returned. Engine tests exercise ending states and the browser exercises Snake game over and rematch. Page visibility was simulated with visibilitychange in headless Chromium. Physical device gestures, background tab scheduling on actual devices, screen readers, other browser engines and comprehensive WCAG conformance are **PARTIALLY VERIFIED**. Automated results alone cannot establish conformance.

## Content and résumé

| Evidence | Status | Finding |
| --- | --- | --- |
| [MandiSaathi](https://github.com/Ritesh7009/MandiSaathi), [KisanSarthi](https://github.com/Ritesh7009/KisanSarthi), [NetaWatch](https://github.com/Ritesh7009/netawatch) | PARTIALLY VERIFIED | Public repositories and linked demos returned HTTP 200. READMEs support voice and market data, procurement and queueing, and the 543-MP observatory respectively. NetaWatch dependencies include React, Express, D3 and TopoJSON. Public sources do not establish individual authorship of every feature. |
| [NICSYS Tea](https://nicsys.ai.studio/) | PARTIALLY VERIFIED | Live URL returned 200. Existing WebP loaded. Client relationship and payment flow were not independently verified. No purchase was attempted. |
| RepoSentry AI | REQUIRES USER INPUT | The owner identifies it as a GitLab hackathon entry. No attributable public repository or authentic screenshot was found in the portfolio, public GitLab search or indexed results. Retained the existing summary without adding speculative links or imagery. |
| ShopAura and achievements | REQUIRES USER INPUT | ShopAura remains a Figma concept. Confirm design ownership, Algoverse finalist status, SIH participation, hackathon count, GigIdentity and Vessel claims against original records. No changes to credentials were made. |
| PDF structure, privacy and positioning | PASS | The download produced a selectable one-page PDF. Poppler rendering showed no clipping or phone number. Name, India, SATI Vidisha, B.Tech CSE (IoT), 2028, Backend Developer, Java and Spring Boot experience and Python/FastAPI learning agree with the portfolio. |
| Résumé links | PARTIALLY VERIFIED | Four annotations cover the website, mailto, GitHub and LinkedIn. The website and GitHub returned 200. LinkedIn returned 999 to automation. Mail was not sent. A 200 alone does not verify ownership or the deployed revision. |
| Academic and employment facts | REQUIRES USER INPUT | Both the PDF and profile show 7.3. Resolve the reported 7.5 alternative against the official transcript. Confirm 3skill dates (November 2025 through January 2026), duration and public contact email. No factual values were changed. |

**Domain warning — REQUIRES USER INPUT.** The public ritesh.dev page returned a parked resources title during the résumé link check. Verify owner control before publishing or circulating that link. No DNS changes were made.

## Performance evidence

| Metric | Previous audit | Final local run |
| --- | --- | --- |
| Lighthouse performance | 95 | 98 |
| Accessibility / best practices / SEO | 100 / 100 / 100 | 100 / 100 / 100 |
| FCP / LCP | 1.6 s / 1.6 s | 0.76 s / 0.76 s |
| CLS | 0 | 0 |
| Total blocking time | 240 ms | 160 ms |
| Speed index | 1.7 s | 0.95 s |
| Main JS raw / gzip | 309.41 / 95.17 kB | 311.77 / 96.09 kB |
| INP | NOT TESTED | NOT TESTED |

**PASS** for the requested Lighthouse categories and lab LCP and CLS. These are simulated local Chromium measurements using Lighthouse 13.9.0. The first correction run scored 94 for performance. After critical font preloads and avoiding redundant content updates, three trials scored 100 with LCP 757–760 ms and CLS 0. The table uses the final clean run after the last form and fallback edits. No real-user Core Web Vitals or INP were measured. CPU load and browser versions affect comparisons.

The last lab navigation transferred 321,769 bytes in 17 requests, including 144,520 bytes across three JS files and 110,396 bytes across six local font files. Motion and React chunks were 45.65 and 1.58 kB gzip. Game instructions and project details remained lazy at 1.42 and 1.82 kB gzip. Project screenshots are WebP, roughly 19–41 kB each. Playwright measured 152 ms LCP unthrottled and CLS under 0.001. Post-GC JS heap was 5,296,116 and 5,364,520 bytes after successive 12-switch batches. This short sample cannot exclude long-term leaks. Canvas draw counts measure work avoided, not system CPU percentage.

## Change inventory and delivery

See [implementation diff b271d97](https://github.com/Ritesh7009/arcade-portfolio/commit/b271d97779cd1eb94d138e477b62785a9966e113) for the full file list.

* Root changes cover Node version files, Git ignores, Compose, Render and the CI workflow. Both packages include manifests, locks, Dockerfiles, ignore rules and environment examples.
* Backend changes cover config, index, routes, database, backup and reliability tests. Frontend changes cover the entry page and fonts, Vite, Vercel, Nginx, API base and client, types, leaderboard, contact form, hero and game hooks, navigation, skills, dialogs, headings and tests.
* Browser and container coverage lives in e2e/portfolio_e2e.py, verify.py, requirements.txt and docker-smoke.sh. README.md, DEPLOYMENT.md, FINAL_AUDIT_REPORT.md and this report document the result.
* **PASS** for the [push workflow](https://github.com/Ritesh7009/arcade-portfolio/actions/runs/50104026252) and [PR workflow](https://github.com/Ritesh7009/arcade-portfolio/actions/runs/50104038589) on b271d97. Each passed backend, frontend, browser and containers. The local Vite development proxy also returned SQLite health 200. Git review excluded local databases, credentials, phone numbers, browser outputs and generated builds.

## Original release decision for PR #1

**PASS** for the engineering correction pass. Recommend merging after the latest PR head checks are green and the owner accepts the listed content uncertainties. Keep publication separate. Hosted configuration is **PARTIALLY VERIFIED** through configuration review, provider documentation, the hosted build simulation and local containers. Follow [DEPLOYMENT.md](DEPLOYMENT.md) to verify domain ownership, obtain approval for paid persistent storage, attach the disk, restrict CORS, verify TLS and www forwarding, rehearse a private restore and recheck live headers and URLs. No merge, purchase, live webhook, DNS change or public deployment was performed.
