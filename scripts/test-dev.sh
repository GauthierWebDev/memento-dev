#!/usr/bin/env bash
# Vérifie que le serveur de développement sert les pages principales (pas seulement le build).
set -euo pipefail

PORT="${DEV_TEST_PORT:-4350}"
LOG="$(mktemp)"
node node_modules/astro/bin/astro.mjs dev --port "$PORT" --ignore-lock >"$LOG" 2>&1 &
PID=$!
trap 'kill "$PID" 2>/dev/null || true; rm -f "$LOG"' EXIT

for _ in $(seq 1 60); do
	curl -s -o /dev/null "http://localhost:$PORT/" && break
	sleep 1
done

failures=0
for path in / /docs /docs/react /docs/react/hooks /docs/merise/mcd /domaines/conception /certifications /certifications/dwwm/at1/cp1 /communaute/influenceurs /mentions-legales /favoris /rss.xml; do
	status="$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:$PORT$path")"
	if [ "$status" = "200" ]; then echo "ok    $path"; else echo "ÉCHEC $path → $status"; failures=$((failures + 1)); fi
done

if [ "$failures" -ne 0 ]; then
	echo "Journal du serveur de développement :"; cat "$LOG"
	exit 1
fi
echo "Serveur de développement : tout est servi."
