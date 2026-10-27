#!/bin/sh
set -e

# Wait a bit for MySQL to accept connections (compose healthcheck already covers this)
if [ "$RUN_MIGRATIONS" = "true" ]; then
  echo "Running database migrations..."
  npx sequelize-cli db:migrate || echo "Migrations failed or already applied"
fi

exec "$@"
