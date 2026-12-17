#!/usr/bin/env bash
# Create a dedicated Compose project with a new volume. Never use the default project.
set -euo pipefail
export COMPOSE_PROJECT_NAME="arcade-test-$(date +%s)-$$"
export CONTACT_WEBHOOK_URL="" CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
trap 'docker compose down --volumes --rmi local' EXIT
trap 'docker compose logs --tail=20' ERR
docker compose build
docker compose up -d --wait --wait-timeout 90
base=http://127.0.0.1:5173
curl -fsS "$base/api/health" | grep '"store":"sqlite"'
curl -fsS -H 'Origin: http://localhost:5173' -H 'Content-Type: application/json' \
    -d '{"name":"CONTAINER","game":"snake","score":40}' "$base/api/scores" | grep CONTAINER
docker compose up -d --force-recreate --wait --wait-timeout 90
curl -fsS "$base/api/scores?game=snake" | grep CONTAINER
curl -fsSI "$base/Ritesh_Choubey_Resume.pdf" | grep -i 'content-type: application/pdf'
curl -fsS "$base/about" | grep 'id="root"'
curl -fsSI "$base/" | grep -i 'X-Content-Type-Options: nosniff'
for path in /missing.js /assets/missing /projects/not-found.webp /missing.pdf /api/missing; do
    test "$(curl -sS -o /dev/null -w '%{http_code}' "$base$path")" = 404
done
