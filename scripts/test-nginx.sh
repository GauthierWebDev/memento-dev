#!/usr/bin/env bash
# Vérifie les règles nginx de production contre le build (dist/) dans un conteneur nginx.
set -euo pipefail

PORT="${NGINX_TEST_PORT:-4340}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CONTAINER="memento-dev-nginx-test"
CONFIG="$(mktemp)"
trap 'docker rm -f "$CONTAINER" >/dev/null 2>&1 || true; rm -f "$CONFIG"' EXIT

cat > "$CONFIG" <<CONF
server {
	listen 80;
	root /usr/share/nginx/html;
	include /etc/nginx/memento-dev.rules.conf;
}
CONF

docker run -d --rm --name "$CONTAINER" -p "$PORT:80" \
	-v "$ROOT/dist:/usr/share/nginx/html:ro" \
	-v "$ROOT/deploy/nginx/memento-dev.rules.conf:/etc/nginx/memento-dev.rules.conf:ro" \
	-v "$CONFIG:/etc/nginx/conf.d/default.conf:ro" \
	nginx:stable-alpine >/dev/null
for _ in $(seq 1 20); do curl -s -o /dev/null "http://localhost:$PORT/" && break; sleep 0.5; done

failures=0
expect() {
	local path="$1" status="$2" location="${3:-}"
	local result
	result="$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "http://localhost:$PORT$path")"
	local expected="$status ${location:+http://localhost:$PORT$location}"
	if [ "$result" != "${expected% }" ] && [ "$result" != "$expected" ]; then
		echo "ÉCHEC $path : attendu « $expected », obtenu « $result »"
		failures=$((failures + 1))
	else
		echo "ok    $path → $result"
	fi
}

expect / 200
expect /docs/react/hooks 200
expect /certifications/dwwm/at1/cp1 200
expect /docs/react/ 301 /docs/react
expect /docs/react/hooks.html 301 /docs/react/hooks
expect "/docs/react/hooks/?utm=1" 301 "/docs/react/hooks?utm=1"
expect /docs/javascript/evenements 301 /docs/javascript
expect /sitemap.xml 301 /sitemap-index.xml
expect /docs/inexistante 404
expect /rss.xml 200
expect /pagefind/pagefind.js 200

# Réponse lue en entier avant grep -q : avec pipefail, curl coupé par grep ferait échouer le test au hasard.
if ! grep -qi "x-content-type-options: nosniff" <<<"$(curl -sI "http://localhost:$PORT/docs/inexistante")"; then
	echo "ÉCHEC en-têtes de sécurité absents de la 404"; failures=$((failures + 1))
fi
if ! grep -q "Page introuvable" <<<"$(curl -s "http://localhost:$PORT/docs/inexistante")"; then
	echo "ÉCHEC la 404 ne sert pas 404.html"; failures=$((failures + 1))
fi
asset="$(cd "$ROOT/dist" && ls _astro/*.css | head -1)"
if ! grep -qi "cache-control:.*immutable" <<<"$(curl -sI "http://localhost:$PORT/$asset")"; then
	echo "ÉCHEC cache immuable absent sur /$asset"; failures=$((failures + 1))
fi

docker exec "$CONTAINER" nginx -t >/dev/null 2>&1 || { echo "ÉCHEC nginx -t"; failures=$((failures + 1)); }

# Le bloc server de production doit être valide tel quel, avant certbot.
if docker run --rm \
	-v "$ROOT/deploy/nginx/memento-dev.conf:/etc/nginx/conf.d/default.conf:ro" \
	-v "$ROOT/deploy/nginx/memento-dev.rules.conf:/etc/nginx/sites-available/memento-dev.rules.conf:ro" \
	nginx:stable-alpine nginx -t >/dev/null 2>&1; then
	echo "ok    bloc server de production valide (nginx -t)"
else
	echo "ÉCHEC bloc server de production invalide"; failures=$((failures + 1))
fi
[ "$failures" -eq 0 ] && echo "Règles nginx : tout est conforme." || { echo "$failures échec(s)"; exit 1; }
