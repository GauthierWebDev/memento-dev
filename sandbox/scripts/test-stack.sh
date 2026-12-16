#!/usr/bin/env bash
# Démarre la pile de production (image construite, trois services) et la teste par son port local.
set -euo pipefail

cd "$(dirname "$0")/.."
export POSTGRES_ADMIN_PASSWORD="stack-test" MARIADB_ADMIN_PASSWORD="stack-test" SANDBOX_PORT=3196 SANDBOX_TAG=stack-test
COMPOSE=(docker compose -p memento-sandbox-stack -f compose.yaml)
URL="http://127.0.0.1:$SANDBOX_PORT"
failures=0

cleanup() { "${COMPOSE[@]}" down --volumes >/dev/null 2>&1 || true; }
trap cleanup EXIT

"${COMPOSE[@]}" build --quiet api
"${COMPOSE[@]}" up -d --wait --wait-timeout 180

check() {
	local label="$1" expected="$2" actual="$3"
	if [[ "$actual" == *"$expected"* ]]; then
		echo "ok    $label"
	else
		echo "ÉCHEC $label : attendu « $expected », reçu « $actual »"
		failures=$((failures + 1))
	fi
}

run() {
	curl -s -X POST "$URL/api/run" -H "content-type: application/json" -H "x-real-ip: $1" -d "{\"dialect\":\"$2\",\"script\":\"$3\"}"
}

check "santé de l'API" '{"ok":true}' "$(curl -s "$URL/api/health")"
check "requête PostgreSQL" '"rows":[["5"]]' "$(run 10.0.0.1 postgresql 'SELECT COUNT(*) FROM branch')"
check "requête MariaDB" '"rows":[["24"]]' "$(run 10.0.0.1 mariadb 'SELECT COUNT(*) FROM customer')"
check "page de la sandbox" "Sandbox SQL" "$(curl -s "$URL/")"
check "intégration limitée au site" "frame-ancestors 'self' https://memento-dev.fr" "$(curl -sI "$URL/")"

# Débit compté par visiteur (X-Real-IP posé par nginx) : la rafale de 20 s'épuise pour 10.0.0.2 seulement.
for _ in $(seq 1 20); do run 10.0.0.2 postgresql 'SELECT 1' >/dev/null; done
check "débit limité pour un visiteur" "Trop de requêtes" "$(run 10.0.0.2 postgresql 'SELECT 1')"
check "débit intact pour un autre visiteur" '"status":"rows"' "$(run 10.0.0.3 postgresql 'SELECT 1')"

# Un port publié apparaît avec « -> » dans docker ps ; les moteurs ne doivent en avoir aucun.
if docker ps --filter label=com.docker.compose.project=memento-sandbox-stack --format '{{.Names}} {{.Ports}}' | grep -E '(postgresql|mariadb).*->' >/dev/null; then
	echo "ÉCHEC un moteur publie un port"; failures=$((failures + 1))
else
	echo "ok    aucun port publié par les moteurs"
fi
if "${COMPOSE[@]}" exec -T postgresql wget -q -T 3 -O /dev/null http://1.1.1.1 2>/dev/null; then
	echo "ÉCHEC les moteurs ont un accès sortant"; failures=$((failures + 1))
else
	echo "ok    aucun accès sortant depuis les moteurs"
fi
if "${COMPOSE[@]}" exec -T api sh -c 'touch /application/intrus' 2>/dev/null; then
	echo "ÉCHEC le système de fichiers de l'API est modifiable"; failures=$((failures + 1))
else
	echo "ok    système de fichiers de l'API en lecture seule"
fi

# Un moteur qui s'arrête est relancé par Docker avec un tmpfs vide : l'API doit s'en remettre seule.
session_run() {
	curl -s -X POST "$URL/api/run" -H "content-type: application/json" -H "x-real-ip: $1" -H "x-sandbox-session: $2" -d "{\"dialect\":\"$3\",\"script\":\"$4\"}"
}
session="$(run 10.0.0.4 postgresql 'SELECT 1' | sed -E 's/.*"sessionId":"([^"]+)".*/\1/')"
session_run 10.0.0.4 "$session" mariadb 'SELECT 1' >/dev/null
"${COMPOSE[@]}" exec -T postgresql sh -c 'kill -INT 1'
"${COMPOSE[@]}" exec -T mariadb sh -c 'kill 1'
recovered=""
for attempt in $(seq 1 60); do
	sleep 3
	if [[ "$(run "10.1.0.$attempt" postgresql 'SELECT COUNT(*) FROM branch')" == *'"rows":[["5"]]'* &&
		"$(run "10.2.0.$attempt" mariadb 'SELECT COUNT(*) FROM customer')" == *'"rows":[["24"]]'* ]]; then
		recovered="oui"
		break
	fi
done
check "reprise après l'arrêt des moteurs" "oui" "$recovered"
check "ancienne session après la reprise (PostgreSQL)" '"rows":[["5"]]' "$(session_run 10.0.0.5 "$session" postgresql 'SELECT COUNT(*) FROM branch')"
check "ancienne session après la reprise (MariaDB)" '"rows":[["24"]]' "$(session_run 10.0.0.5 "$session" mariadb 'SELECT COUNT(*) FROM customer')"

if ((failures > 0)); then
	echo "$failures vérification(s) en échec"
	exit 1
fi
echo "Pile de la sandbox : tout est conforme."
