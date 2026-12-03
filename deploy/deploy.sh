#!/usr/bin/env bash
# Deploys one environment on the VPS from its git checkout.
#   deploy/deploy.sh staging           # latest main
#   deploy/deploy.sh production v1.2.0 # a release tag
# Rollback: run it again with the previous tag.
set -euo pipefail

ENV="${1:?usage: deploy.sh <staging|production> [git-ref]}"
REF="${2:-origin/main}"
ROOT="/srv/athleteopcenter/${ENV}"
ENV_FILE="/etc/athleteopcenter/${ENV}.env"

[[ "$ENV" == "staging" || "$ENV" == "production" ]] || { echo "unknown environment: $ENV" >&2; exit 1; }
[[ -f "$ENV_FILE" ]] || { echo "missing $ENV_FILE" >&2; exit 1; }

cd "$ROOT"
git fetch --tags --prune origin
git checkout --force --detach "$REF"
echo "Deploying $(git rev-parse --short HEAD) to $ENV"

# API
cd "$ROOT/backend"
npm ci --no-audit --no-fund
npm run build
npm prune --omit=dev --no-audit --no-fund

# Admin panel (static files Nginx serves)
if [[ -d "$ROOT/admin" ]]; then
  cd "$ROOT/admin"
  npm ci --no-audit --no-fund
  npm run build -- --mode "$ENV"
fi

# Zero-downtime reload: PM2 restarts cluster instances one at a time.
cd "$ROOT"
pm2 startOrReload deploy/ecosystem.config.cjs --only "api-${ENV}" --update-env
pm2 save

# Wait for the new instances to be ready.
PORT=$([[ "$ENV" == "production" ]] && echo 3000 || echo 3001)
for i in {1..30}; do
  if curl -fsS "http://127.0.0.1:${PORT}/athlete-op/ready" > /dev/null; then echo "ready"; exit 0; fi
  sleep 1
done
echo "API did not become ready: check pm2 logs api-${ENV}" >&2
exit 1
