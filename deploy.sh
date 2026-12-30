#!/usr/bin/env bash
# Deploy WRM (frontend + backend) to a server using Docker Compose.
#
# Usage:
#   ./deploy.sh staging   # uses env file .env.staging, branch "staging"
#   ./deploy.sh production # uses .env, branch "main"
#
set -euo pipefail

ENVIRONMENT="${1:-production}"
BRANCH="${BRANCH:-}"

case "$ENVIRONMENT" in
  staging)
    APP_DIR="${APP_DIR:-/var/www/html/wrm-staging}"
    BRANCH="${BRANCH:-staging}"
    ENV_FILE=".env.staging"
    ;;
  production)
    APP_DIR="${APP_DIR:-/var/www/wrm}"
    BRANCH="${BRANCH:-main}"
    ENV_FILE=".env"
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

git fetch origin --prune
git checkout "$BRANCH"
git reset --hard "origin/$BRANCH"

if [ -f "$ENV_FILE" ]; then
  cp "$ENV_FILE" .env
  echo "Using $ENV_FILE"
else
  echo "ERROR: $ENV_FILE not found in $APP_DIR"
  exit 1
fi

# Load chosen ports from .env
set -a
# shellcheck source=/dev/null
. ./.env
set +a
BACKEND_PORT="${BACKEND_PORT:-5000}"
FRONTEND_PORT="${FRONTEND_PORT:-5173}"

echo "==> Building and starting containers (backend:$BACKEND_PORT frontend:$FRONTEND_PORT)"
docker compose -f docker-compose.yml -f docker-compose.local.yml build --no-cache
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d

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
echo "Adjust your reverse proxy/Nginx to:"
echo "  Frontend -> http://127.0.0.1:${FRONTEND_PORT}"
echo "  Backend  -> http://127.0.0.1:${BACKEND_PORT}"
