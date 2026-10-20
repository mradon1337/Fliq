#!/usr/bin/env bash
# Ręczne wdrożenie z własnego komputera (Git Bash / Linux / macOS): build, wgranie, przełączenie wersji.
# Użycie: DEPLOY_HOST=fliq.example.pl ./deploy/deploy.sh   (opcjonalnie DEPLOY_USER, domyślnie „deploy”)
# Port SSH inny niż 22: wpis Host w ~/.ssh/config (np. Host fliq-vps … Port 10212) i DEPLOY_HOST=fliq-vps
# To samo robi automatycznie .github/workflows/ci.yml po oznaczeniu wersji tagiem v*.
set -euo pipefail

HOST="${DEPLOY_HOST:?Ustaw DEPLOY_HOST, np. DEPLOY_HOST=fliq.example.pl}"
USER_AT_HOST="${DEPLOY_USER:-deploy}@$HOST"
RELEASE="$(date +%Y%m%d-%H%M%S)-$(git rev-parse --short HEAD)"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/.publish"

cd "$ROOT/fliq.client"
npm ci
npm test
cd "$ROOT"
rm -rf "$OUT"
# Wersja samowystarczalna: na serwerze nie trzeba instalować .NET
dotnet publish Fliq.Server/Fliq.Server.csproj -c Release -r linux-x64 --self-contained -o "$OUT"

# tar przez SSH zamiast rsync — działa też w Git Bash na Windowsie
chmod +x "$OUT/Fliq.Server"
tar -C "$OUT" -czf - . | ssh "$USER_AT_HOST" "mkdir -p /opt/fliq/releases/$RELEASE && tar --no-same-owner -xzf - -C /opt/fliq/releases/$RELEASE && chmod +x /opt/fliq/releases/$RELEASE/Fliq.Server"
ssh "$USER_AT_HOST" "bash -s -- $RELEASE" < "$ROOT/deploy/activate.sh"
