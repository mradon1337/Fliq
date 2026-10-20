#!/usr/bin/env bash
# Ręczne wdrożenie z własnego komputera (Git Bash / Linux / macOS): build, wgranie, przełączenie wersji.
# Użycie: DEPLOY_HOST=fliq.example.pl ./deploy/deploy.sh   (opcjonalnie DEPLOY_USER, domyślnie „deploy”)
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

rsync -az --delete "$OUT/" "$USER_AT_HOST:/opt/fliq/releases/$RELEASE/"
ssh "$USER_AT_HOST" "bash -s -- $RELEASE" < "$ROOT/deploy/activate.sh"
