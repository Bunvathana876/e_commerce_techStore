#!/usr/bin/env bash
set -euo pipefail

BACKEND_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$BACKEND_DIR"

HOST="${HOST:-0.0.0.0}"
PORT="${PORT:-8000}"

if [ -x "$BACKEND_DIR/.venv/bin/uvicorn" ]; then
    exec "$BACKEND_DIR/.venv/bin/uvicorn" app.main:app --host "$HOST" --port "$PORT" --reload "$@"
else
    exec python3 -m uvicorn app.main:app --host "$HOST" --port "$PORT" --reload "$@"
fi
