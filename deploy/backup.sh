#!/usr/bin/env bash
# Dagelijkse databaseback-up om 02:30 (servertijd) naar ./backups.
# Let op: kopieer ./backups ook naar een andere locatie (zie DEPLOYMENT.md §5).
set -euo pipefail
echo "Back-updienst gestart, bewaart ${BACKUP_KEEP_DAYS} dagen."
while true; do
  now=$(date +%H%M)
  if [ "$now" = "0230" ]; then
    f="/backups/dlm_os-$(date +%Y%m%d-%H%M).dump"
    pg_dump -h db -U dlm -d dlm_os -Fc -f "$f.tmp" && mv "$f.tmp" "$f" && echo "Back-up: $f"
    find /backups -name 'dlm_os-*.dump' -mtime +"${BACKUP_KEEP_DAYS}" -delete
    sleep 60
  fi
  sleep 30
done
