#!/usr/bin/env bash
# Right Human deploy: git pull → npm ci → build web & admin → pm2 reload → nginx reload
#
#   cd /var/www/righthuman && ./deploy/deploy.sh
#   BRANCH=develop ./deploy/deploy.sh
#
# Requires api/.env, web/.env and admin/.env on the server (never committed).
set -Eeuo pipefail

APP_DIR="${APP_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
BRANCH="${BRANCH:-main}"
cd "$APP_DIR"

log() { printf '\n\033[1;32m==> %s\033[0m\n' "$*"; }
fail() { printf '\n\033[1;31m✗ %s\033[0m\n' "$*" >&2; exit 1; }
trap 'fail "Deploy failed at line $LINENO"' ERR

for f in api/.env web/.env admin/.env; do
  [[ -f "$f" ]] || fail "Missing $f (copy it from ${f}.example and fill it in)"
done

log "Pulling latest '$BRANCH'"
git fetch --prune origin "$BRANCH"
git checkout "$BRANCH"
git pull --ff-only origin "$BRANCH"

log "Installing dependencies (npm ci)"
npm ci --no-audit --no-fund

log "Database migrations (adds new tables only)"
npm run migrate -w api

# The web build (SSG/ISR) fetches data from the API, so the NEW API must be running
# before the web build starts — otherwise new endpoints return 404 and the build fails.
log "Reloading API first (web build reads from it)"
pm2 startOrReload deploy/ecosystem.config.cjs --only api --update-env
for i in $(seq 1 30); do
  curl -fsS http://127.0.0.1:5000/api/health >/dev/null 2>&1 && { echo "api: up"; break; }
  [[ $i -eq 30 ]] && echo "api: not healthy after 30s, continuing anyway"
  sleep 1
done

log "Building web (Next.js standalone)"
npm run build:web

# Run the web app from a release copy, so the next build (which wipes .next) never
# touches files of the running server.
log "Preparing web release"
rm -rf web/.release.next
cp -a web/.next/standalone web/.release.next
mkdir -p web/.release.next/web/.next
cp -a web/.next/static web/.release.next/web/.next/static
cp -a web/public web/.release.next/web/public
rm -rf web/.release.prev
[[ -d web/.release ]] && mv web/.release web/.release.prev
mv web/.release.next web/.release

log "Building admin (Vite)"
npm run build:admin

log "Reloading PM2 (api, web)"
pm2 startOrReload deploy/ecosystem.config.cjs --update-env
pm2 save

log "Testing and reloading nginx"
sudo nginx -t
sudo systemctl reload nginx

log "Health checks"
sleep 3
curl -fsS http://127.0.0.1:5000/api/health >/dev/null && echo "api: ok" || echo "api: health check FAILED"
curl -fsS -o /dev/null http://127.0.0.1:3000/ && echo "web: ok" || echo "web: health check FAILED"

log "Deploy finished"
