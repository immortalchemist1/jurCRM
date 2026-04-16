#!/bin/sh
set -e

echo "==> Initialising database..."
node /app/setup-db.mjs

echo "==> Starting server..."
exec node --enable-source-maps /app/index.mjs
