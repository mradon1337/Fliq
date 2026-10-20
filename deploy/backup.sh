#!/usr/bin/env bash
# Codzienna kopia bazy (uruchamia ją fliq-backup.timer). Kopia „na żywo” przez SQLite — bez zatrzymywania serwera.
# Trzyma 30 ostatnich dni w /var/backups/fliq. Kopię warto też wysyłać poza serwer (np. rclone do chmury).
set -euo pipefail

DB=/var/lib/fliq/fliq.db
DIR=/var/backups/fliq
FILE="$DIR/fliq-$(date +%Y-%m-%d).db"

mkdir -p "$DIR"
sqlite3 "$DB" ".backup '$FILE'"
gzip -f "$FILE"
find "$DIR" -name 'fliq-*.db.gz' -mtime +30 -delete
