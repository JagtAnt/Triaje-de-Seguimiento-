#!/usr/bin/env bash
# dev-local.sh — Levanta la app completa en local, sin AWS:
#   - Backend: dev-server.js (router real + datos en memoria + Bedrock SIMULADO) en 127.0.0.1:4000
#   - Frontend: Vite en modo "real" apuntando a ese backend, en http://localhost:3000
# Ctrl+C detiene los dos. Los datos se pierden al reiniciar (memoria).
#
# Uso (desde la raiz del repo):  bash scripts/dev-local.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
API_PORT="${DEV_PORT:-4000}"
WEB_PORT="${WEB_PORT:-3000}"

cd "$ROOT"
[ -d node_modules ] || npm ci
[ -d frontend/node_modules ] || (cd frontend && npm ci)

cleanup() { kill 0 2>/dev/null || true; }
trap cleanup EXIT INT TERM

echo "▶ Backend local (IA simulada) en http://127.0.0.1:${API_PORT}"
DEV_PORT="$API_PORT" node dev-server.js &

# Esperar a que el backend responda
for _ in $(seq 1 30); do
  curl -fsS "http://127.0.0.1:${API_PORT}/health" >/dev/null 2>&1 && break
  sleep 0.3
done

echo "▶ Frontend en http://localhost:${WEB_PORT}  (ábrelo en Chrome; usa incógnito para ver la guía de primera visita)"
cd frontend
VITE_API_MODE=real VITE_API_BASE_URL="http://127.0.0.1:${API_PORT}" \
  npx vite --port="$WEB_PORT" --strictPort --host=127.0.0.1
