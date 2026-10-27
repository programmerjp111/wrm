#!/usr/bin/env bash
# Deploy WRM (frontend + backend) to a server using Docker Compose.
#
# Usage:
#   ./deploy.sh staging   # uses env file .env.staging, branch "staging"
#   ./deploy.sh production # uses .env.production, branch "main"
#
set -euo pipefail

ENVIRONMENT="${1:-production}"
BRANCH="${BRANCH:-}"

case "$ENVIRONMENT" in
  staging)
    APP_DIR="${APP_DIR:-/var/www/wrm-staging}"
    BRANCH="${BRANCH:-staging}"
    ENV_FILE=".env.staging"
    FRONTEND_PORT="${FRONTEND_PORT:-5183}"
    BACKEND_PORT="${BACKEND_PORT:-5003}"
    ;;
  production)
    APP_DIR="${APP_DIR:-/var/www/wrm}"
    BRANCH="${BRANCH:-main}"
    ENV_FILE=".env"
    FRONTEND_PORT="${FRONTEND_PORT:-5173}"
    BACKEND_PORT="${BACKEND_PORT:-5000}"
    ;;
  *)
    echo "Usage: $0 [staging|production]"
    exit 1
    ;;
esac

REPO_URL="${REPO_URL:-https://github.com/<org>/<repo>.git}"

echo "==> Deploying $ENVIRONMENT (branch: $BRANCH) to $APP_DIR"

mkdir -p "$APP_DIR"
cd "$APP_DIR"

if [ ! -d ".git" ]; then
  git clone "$REPO_URL" .
fi

git fetch origin
git checkout "$BRANCH"
git pull --ff-only origin "$BRANCH"

if [ -f "$ENV_FILE" ]; then
  cp "$ENV_FILE" .env
  echo "Using $ENV_FILE"
else
  echo "ERROR: $ENV_FILE not found in $APP_DIR"
  exit 1
fi

echo "==> Building and starting containers"
docker compose build --no-cache
docker compose up -d

echo "==> Removing unused images"
docker image prune -f

echo "==> Waiting for services"
sleep 8

if curl -fsS "http://127.0.0.1:${BACKEND_PORT}/api/health" >/dev/null; then
  echo "Backend health: OK (port $BACKEND_PORT)"
else
  echo "WARNING: backend health check failed on port $BACKEND_PORT"
fi

if curl -fsS "http://127.0.0.1:${FRONTEND_PORT}" >/dev/null; then
  echo "Frontend: OK (port $FRONTEND_PORT)"
else
  echo "WARNING: frontend check failed on port $FRONTEND_PORT"
fi

echo "==> Deploy complete"
echo "Production domains:"
echo "  Frontend -> http://wrm.dynamicdreamz.com (proxy to 127.0.0.1:$FRONTEND_PORT)"
echo "  Backend  -> http://wrmadmin.dynamicdreamz.com (proxy to 127.0.0.1:$BACKEND_PORT)"
