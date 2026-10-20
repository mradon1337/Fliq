#!/usr/bin/env bash
# Uruchamiane na serwerze po wgraniu nowej wersji do /opt/fliq/releases/<wersja>:
# przełącza /opt/fliq/app na nową wersję, restartuje usługę i sprawdza /api/health.
# Jeśli nowa wersja nie wstanie — wraca do poprzedniej. Zostawia 5 ostatnich wersji (do ręcznego cofnięcia).
set -euo pipefail

RELEASE="${1:?Podaj nazwę wersji (folder w /opt/fliq/releases)}"
ROOT=/opt/fliq
NEW="$ROOT/releases/$RELEASE"
PREVIOUS="$(readlink -f "$ROOT/app" || true)"

[ -x "$NEW/Fliq.Server" ] || { echo "Brak $NEW/Fliq.Server"; exit 1; }

healthy() {
  for _ in $(seq 1 20); do
    if curl -fsS http://127.0.0.1:5000/api/health > /dev/null 2>&1; then return 0; fi
    sleep 1
  done
  return 1
}

ln -sfn "$NEW" "$ROOT/app"
sudo systemctl restart fliq

if healthy; then
  echo "Wersja $RELEASE działa."
else
  echo "Wersja $RELEASE nie odpowiada — wracam do poprzedniej."
  if [ -n "$PREVIOUS" ] && [ -d "$PREVIOUS" ]; then
    ln -sfn "$PREVIOUS" "$ROOT/app"
    sudo systemctl restart fliq
  fi
  exit 1
fi

# Sprzątanie: 5 najnowszych wersji zostaje
ls -1dt "$ROOT"/releases/*/ | tail -n +6 | xargs -r rm -rf
