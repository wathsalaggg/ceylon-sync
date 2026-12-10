#!/usr/bin/env bash
# Run the back end for the public site (https://ceylon-sync.pages.dev).
#
# Starts the FastAPI back end on 127.0.0.1:8000 and a Cloudflare quick tunnel to it, then prints
# the tunnel's public address. A quick tunnel gets a NEW address every time it starts: if it differs
# from BACKEND_URL in the Cloudflare Pages project "ceylon-sync" (Settings > Variables and Secrets),
# update BACKEND_URL there and redeploy (Deployments > ... > Retry deployment).
#
# Needs: backend/.venv set up (cd backend && uv sync), a filled-in .env, and cloudflared (https://github.com/cloudflare/cloudflared).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LOGS="${XDG_STATE_HOME:-$HOME/.local/state}/ceylon-sync"
mkdir -p "$LOGS"
CLOUDFLARED="$(command -v cloudflared || echo "$HOME/.local/bin/cloudflared")"

if ! curl -sf http://127.0.0.1:8000/health >/dev/null; then
  echo "Starting back end..."
  (cd "$ROOT/backend" && nohup .venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 >"$LOGS/backend.log" 2>&1 &)
  for _ in $(seq 1 20); do curl -sf http://127.0.0.1:8000/health >/dev/null && break; sleep 1; done
fi
curl -sf http://127.0.0.1:8000/health >/dev/null || { echo "Back end did not start; see $LOGS/backend.log"; exit 1; }

if pgrep -f "cloudflared tunnel .*127.0.0.1:8000" >/dev/null; then
  echo "Tunnel already running."
else
  echo "Starting Cloudflare quick tunnel..."
  nohup "$CLOUDFLARED" tunnel --no-autoupdate --url http://127.0.0.1:8000 >"$LOGS/tunnel.log" 2>&1 &
  sleep 10
fi

URL="$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' "$LOGS/tunnel.log" 2>/dev/null | tail -1 || true)"
echo "Back end public address: ${URL:-unknown (see $LOGS/tunnel.log)}"
echo "It must match BACKEND_URL in the Cloudflare Pages project 'ceylon-sync'."
