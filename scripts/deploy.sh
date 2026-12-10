#!/usr/bin/env bash
# Publish the latest commit on main to https://ceylon-sync.pages.dev through the Cloudflare
# Pages deploy hook (CF_DEPLOY_HOOK in .env, a secret URL: never commit it).
# Push your commits first; the build takes about a minute.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
HOOK="$(grep '^CF_DEPLOY_HOOK=' "$ROOT/.env" | cut -d= -f2- || true)"
[ -n "$HOOK" ] || { echo "Set CF_DEPLOY_HOOK in .env (Cloudflare > ceylon-sync > Settings > Deploy hooks)."; exit 1; }
curl -sf -X POST -d "" "$HOOK" >/dev/null && echo "Build started. Live at https://ceylon-sync.pages.dev in about a minute."
