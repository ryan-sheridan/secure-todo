#!/bin/sh
# Initialise the SecureTodo SQLite database.
#   ./init-db.sh          create data/securetodo.db if it does not exist
#   ./init-db.sh --force  delete and recreate it (destroys all data)
#
# created by glm 5.3 flash (validated by me, ryan)
set -eu

cd "$(dirname "$0")/.."

DB_DIR="data"
DB_FILE="$DB_DIR/securetodo.db"

mkdir -p "$DB_DIR"

if [ -f "$DB_FILE" ] && [ "${1:-}" != "--force" ]; then
    echo "Database already exists: $DB_FILE"
    echo "(use ./database/init-db.sh --force to recreate it)"
    exit 0
fi

rm -f "$DB_FILE"
sqlite3 "$DB_FILE" < database/create.sql

echo "Created $DB_FILE"
sqlite3 "$DB_FILE" "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name;"
