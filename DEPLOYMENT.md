# Deploying ritesh.dev

The intended production setup is Vercel for the static React app and **one** Render web service for Express and SQLite. This is a release runbook. Running the tests requires neither provider, DNS changes nor a subscription.

## 1. Release prerequisites

* Review [production readiness](PRODUCTION_READINESS_REPORT.md), the résumé and the exact PR head. Require green checks before an owner-approved merge. Keep the production branch on main.
* Render requires a [paid web service and persistent disk](https://render.com/docs/disks) for durable SQLite. Check current pricing before authorizing anything. The free filesystem is ephemeral. Keep one instance, plan for restart downtime and take an independent encrypted backup before every migration.
* Use Node 24.x and npm ci. Verify the exact release locally with the README commands. Never load production contact data or webhook credentials into a preview or CI job.

## 2. Backend on Render

After release approval, connect the repository under **New → Blueprint** and select the reviewed main revision of [render.yaml](render.yaml). Review the initial deployment and billing before applying it. The blueprint disables automatic deploys. Use a manual deploy for future releases. Check the [Blueprint fields](https://render.com/docs/blueprint-spec) and [runtime selection](https://render.com/docs/node-version).

| Setting | Value |
| --- | --- |
| Root, runtime | backend, Node 24.x |
| Build | `npm ci --include=dev && npm run build` (TypeScript is a build dependency) |
| Start | `npm start` |
| Health | `/api/health` |
| Disk | arcade-data, 1 GB initially, mounted at /data |
| NODE_ENV | production |
| NODE_VERSION | 24.x |
| PORT | Render-provided integer, 1–65535 |
| DB_PATH | /data/arcade.db |
| ALLOW_JSON_FALLBACK | false |
| CORS_ORIGINS | https://ritesh.dev,https://www.ritesh.dev |
| CONTACT_WEBHOOK_URL | Leave unset or blank unless a trusted HTTPS JSON receiver has been approved |

Confirm the mount in the dashboard and shell before accepting writes. An absolute path alone cannot guarantee persistence. The process must be able to create and write the directory, DB, WAL and SHM files. Check free space and monitor 503 responses. Health checks test file access and query both tables. They cannot guarantee the next write will succeed.

CORS values are exact serialized origins, with no trailing slash, path, wildcard or empty entry. Browser requests from other origins receive 403. Origin-free requests such as health probes work. CORS provides no authentication. Do not expose the contacts CLI over HTTP. The only HTTP production exceptions are explicitly listed localhost and 127.0.0.1 origins on ports 5173 (Compose) and 4173 (local preview). Keep them out of hosted settings.

## 3. Domains and frontend

1. Under Render service settings add api.ritesh.dev as a [custom domain](https://render.com/docs/custom-domains). Use the exact CNAME target supplied by Render, verify ownership and wait for HTTPS before building the frontend.
2. Import the same repository in Vercel. Select frontend as root, Vite preset, [Node 24.x](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), install `npm ci --include=dev`, build `npm run build`, output dist. Enable system environment variables so the build sees VERCEL=1. Set production VITE_API_URL=https://api.ritesh.dev and leave VITE_STATIC unset or false. Rebuild when changing either value. A build with VITE_STATIC=true uses email drafts and browser storage, bypassing the API. Vite embeds this public value. Never expose credentials via VITE_ variables.
3. Keep previews isolated with their own API and exact allowlist. Random preview hosts have no production CORS access. Disable previews if no separate environment exists.
4. In [Vercel Domains](https://vercel.com/docs/domains/working-with-domains/add-a-domain) add ritesh.dev as primary and www.ritesh.dev as a permanent redirect to it. Use only the displayed DNS values for apex and www. Verify certificates and the 308 redirect. The canonical URL is https://ritesh.dev/.
5. Review [Vercel configuration](https://vercel.com/docs/project-configuration/vercel-json) and [route syntax](https://vercel.com/docs/errors/invalid-route-source). Only extensionless SPA paths should rewrite. Missing files and API paths must not return a successful HTML shell. Hashed assets cache for a year, screenshots for a week, and the résumé revalidates. Nginx provides the local equivalent with an API proxy.

## 4. Owner release checks

Run read-only checks after domain cutover.

```bash
curl -fsS https://api.ritesh.dev/api/health
curl -i -X OPTIONS https://api.ritesh.dev/api/contact -H 'Origin: https://ritesh.dev' -H 'Access-Control-Request-Method: POST' -H 'Access-Control-Request-Headers: content-type'
curl -i https://api.ritesh.dev/api/projects -H 'Origin: https://untrusted.example'
curl -I https://www.ritesh.dev/
for path in / /about /robots.txt /sitemap.xml /og-card.png /Ritesh_Choubey_Resume.pdf /assets/missing.js /api/missing; do
  curl -sSI "https://ritesh.dev$path"
done
```

Expect SQLite health 200, preflight 204 with exact allowed origin, forbidden origin 403, www 308, valid resources 200 with correct MIME and both missing resources 404. Inspect nosniff, frame, referrer, permissions and cache headers. Check the actual PDF and social card. Verify durable writes across a restart in staging with synthetic submissions and notifications disabled.

## 5. Private operations

From the backend working directory in an authorized private shell after building, run `npm run contacts` (Docker equivalent `docker compose exec backend node dist/contacts.js`). It prints private messages. Do not pipe to shared logs or tickets. A real 201 with positive id confirms storage only. The optional webhook sends name, email, message, timestamp and ID after insertion. Review receiver compatibility and retention. It has a five-second timeout, no redirects and no automatic retries. A rejected delivery leaves the message available in SQLite. Verify through the CLI if delivery is uncertain.

### WAL-safe backup and recovery

Use a new destination each time. In a private shell with adequate disk space, from the built backend directory run

```bash
umask 077
snapshot="/data/arcade-$(date -u +%Y%m%dT%H%M%SZ).db"
node dist/backup.js "$DB_PATH" "$snapshot"
```

The script uses SQLite VACUUM INTO for a consistent committed snapshot, checks integrity and verifies both tables. Never copy just the live main file. Encrypt and transfer the verified snapshot to owner-controlled storage independent of the disk. Restrict access, set a retention policy and rehearse restores. Never publish backups as CI artifacts.

1. Quiesce writes. Save a fresh recovery point. Put the verified snapshot on the attached disk through a private channel.
2. Run `node dist/backup.js "$snapshot" /data/arcade-restored.db` with an unused target path. Check counts privately. The script refuses existing destinations and sidecars.
3. Stop the old writer before switching. Set DB_PATH to the restored file and restart the single service. Verify health, scores and private retrieval. Reconcile any submissions after the snapshot before reopening traffic. Preserve the previous DB and its matching WAL/SHM together until recovery is confirmed.
4. For code rollback, select the previous verified deployment in Vercel or Render and verify schema compatibility first. Application rollback does not restore SQLite. Revert DB_PATH only after stopping the writer and accounting for any intervening writes.

The automated rehearsal in `python3 e2e/verify.py` uses only temporary databases. The Docker smoke test removes only its own generated Compose project and volume. Never use volume deletion on a real deployment.
