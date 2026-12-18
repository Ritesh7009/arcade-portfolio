# Deploying ritesh.dev

The [portfolio](https://ritesh.dev/) uses a Static Site. The frontend reads bundled content, saves scores in browser storage and opens contact drafts in the visitor's mail app. No database or API service is required for this deployment.

## Render settings

| Setting | Value |
| --- | --- |
| Repository | `Ritesh7009/arcade-portfolio` |
| Deployment branch | `main` |
| Root directory | `frontend` |
| Build command | `npm ci --include=dev && npm run build` |
| Publish directory | `dist` |
| Node.js | 24.x |
| Build environment | `VITE_STATIC=true`, leave `VITE_API_URL` unset |
| Auto-deploy | Off |

Vite embeds public environment values during the build. Never put secrets in a `VITE_` variable.

## Release and verify

1. Run the [static preview](README.md#preview-the-static-site) and review CI on the intended revision. For content changes, commit the regenerated frontend data.
2. Merge the reviewed changes into `main` and check the commit on that branch. Auto-deploy is off.
3. In the Render dashboard, open `ritesh-arcade-portfolio` and choose **Manual Deploy → Deploy latest commit**. Confirm the deployed commit matches the intended revision.
4. Check the Render URL first. Open a project, download the résumé, play a game and reload to check local scores. Verify the contact form opens a draft without sending it.
5. For `ritesh.dev` and `www.ritesh.dev`, compare Name.com DNS records with the values in Render's **Custom Domains** settings. Check certificate status, HTTPS and the redirect to the preferred hostname. See [Render custom domains](https://render.com/docs/custom-domains).
6. If a release fails, restore the last working deployment in Render and reconcile the branch before the next release.

## Search indexing

Vite generates `/projects/<id>/` pages and `/sitemap.xml` from the bundled project data. After content changes, regenerate the fallback and run `node scripts/check-static.mjs` from `frontend` after building with `VITE_STATIC=true`.

1. Use [Google Search Console](https://search.google.com/search-console/) to check whether you already have access to the property. For verification without DNS changes, add the URL-prefix property `https://ritesh.dev/` and choose [HTML tag verification](https://support.google.com/webmasters/answer/9008080). If already verified, keep the existing verification method.
2. If using the HTML tag, set `GOOGLE_SITE_VERIFICATION` in the frontend build environment to only the public content value from your own Google account. Do not paste the entire tag or a private credential. Leave the value in place across releases. A build without the value omits the tag.
3. After an approved deployment, inspect the page source at [ritesh.dev](https://ritesh.dev/). Check for one main heading with Ritesh Choubey, the project list inside the root element, a canonical URL of `https://ritesh.dev/` and the verification tag if configured. Ensure the www hostname redirects permanently to the same URL. The Render preview address should never replace it in public profile links.
4. Verify the property. Submit [sitemap.xml](https://ritesh.dev/sitemap.xml) under Sitemaps. The sitemap lists the homepage. The résumé remains downloadable and crawlable from the page. In URL Inspection, run **Test live URL**, review the rendered HTML, then [request indexing](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl) once. Check Google’s selected canonical after indexing.
5. Link to `https://ritesh.dev/` in the website fields of your GitHub and LinkedIn profiles and in relevant project documentation you maintain. Keep the public name and role consistent. Review impressions, clicks and average position under **Performance → Search results** for Ritesh Choubey, Ritesh Kumar Choubey, Ritesh Dev, Ritesh7009 and Ritesh. Compare like periods and countries. Indexing and ranking depend on the search engine and query.

## Optional API deployment

Only use this section if enabling shared scores or server-side contact storage. Configure a separate Node service with durable SQLite storage. Build the frontend with `VITE_STATIC` unset and `VITE_API_URL` set to the API's HTTPS origin. Adjust allowed origins to match the actual frontend domains.

| Setting | Value |
| --- | --- |
| Root, runtime | backend, Node 24.x |
| Build | `npm ci --include=dev && npm run build` (TypeScript is a build dependency) |
| Start | `npm start` |
| Health | `/api/health` |
| Disk | arcade-data, 1 GB initially, mounted at /data |
| NODE_ENV | production |
| NODE_VERSION | 24.x |
| PORT | Service-provided integer, 1–65535 |
| DB_PATH | /data/arcade.db |
| ALLOW_JSON_FALLBACK | false |
| CORS_ORIGINS | https://ritesh.dev,https://www.ritesh.dev |
| CONTACT_WEBHOOK_URL | Leave unset or blank unless a trusted HTTPS JSON receiver has been approved |

Confirm the mount in the dashboard and shell before accepting writes. An absolute path alone cannot guarantee persistence. The process must be able to create and write the directory, DB, WAL and SHM files. Check free space and monitor 503 responses. Health checks test file access and query both tables. They cannot guarantee the next write will succeed.

CORS values are exact serialized origins, with no trailing slash, path, wildcard or empty entry. Browser requests from other origins receive 403. Origin-free requests such as health probes work. CORS provides no authentication. Do not expose the contacts CLI over HTTP. The only HTTP production exceptions are explicitly listed localhost and 127.0.0.1 origins on ports 5173 (Compose) and 4173 (local preview). Keep them out of hosted settings.

## Optional API operations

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
4. For code rollback, select the previous verified deployment on the hosting provider and verify schema compatibility first. Application rollback does not restore SQLite. Revert DB_PATH only after stopping the writer and accounting for any intervening writes.

The automated rehearsal in `python3 e2e/verify.py` uses only temporary databases. The Docker smoke test removes only its own generated Compose project and volume. Never use volume deletion on a real deployment.
