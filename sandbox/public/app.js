// Sandbox SQL : envoie le script à l'API et affiche chaque résultat. Tout passe par textContent : rien de ce
// que renvoie la base n'est interprété comme du HTML.
const SESSION_KEY = "memento-sandbox-session";
const DIALECT_KEY = "memento-sandbox-dialect";
const DIALECT_NAMES = { postgresql: "PostgreSQL", mariadb: "MariaDB" };

const form = document.getElementById("sandbox-form");
const script = document.getElementById("script");
const status = document.getElementById("status");
const results = document.getElementById("results");
const resetButton = document.getElementById("reset");
const runButton = form.querySelector('button[type="submit"]');

const selectedDialect = () => form.elements.dialect.value;
const savedSession = () => localStorage.getItem(SESSION_KEY) ?? "";

function selectDialect(dialect) {
	if (!(dialect in DIALECT_NAMES)) return;
	form.elements.dialect.value = dialect;
}

// Un lien « Essayer » de la documentation arrive avec ?dialect=…&query=… ; sinon on reprend le dernier dialecte.
const parameters = new URLSearchParams(location.search);
selectDialect(parameters.get("dialect") ?? localStorage.getItem(DIALECT_KEY));
if (parameters.has("query")) script.value = parameters.get("query");

form.addEventListener("change", () => localStorage.setItem(DIALECT_KEY, selectedDialect()));

async function call(path, body) {
	const response = await fetch(path, {
		method: "POST",
		headers: { "content-type": "application/json", "x-sandbox-session": savedSession() },
		body: JSON.stringify(body),
	});
	const payload = await response.json().catch(() => ({ error: "Réponse illisible du serveur." }));
	if (payload.sessionId) localStorage.setItem(SESSION_KEY, payload.sessionId);
	if (!response.ok) throw new Error(payload.error ?? `Erreur ${response.status}`);
	return payload;
}

function setBusy(busy, message) {
	runButton.disabled = busy;
	resetButton.disabled = busy;
	form.setAttribute("aria-busy", String(busy));
	status.textContent = message;
}

function element(tag, className, text) {
	const node = document.createElement(tag);
	if (className) node.className = className;
	if (text !== undefined) node.textContent = text;
	return node;
}

const plural = (count, word) => `${count} ${word}${count > 1 ? "s" : ""}`;

function renderTable(result, index) {
	const wrapper = element("div", "table-wrapper");
	wrapper.tabIndex = 0;
	const table = element("table");
	table.append(element("caption", "visually-hidden", `Résultat de la requête ${index + 1}`));
	const head = table.createTHead().insertRow();
	for (const column of result.columns) head.append(element("th", undefined, column));
	const body = table.createTBody();
	for (const row of result.rows) {
		const line = body.insertRow();
		for (const value of row) {
			const cell = line.insertCell();
			if (value === null) cell.append(element("span", "null", "NULL"));
			else cell.textContent = String(value);
		}
	}
	wrapper.append(table);
	return wrapper;
}

function renderResult(result, index) {
	const block = element("article", `result result-${result.status}`);
	block.append(element("pre", "statement", result.statement));
	if (result.status === "rows") {
		block.append(element("p", "summary", result.truncated ? `${result.rows.length} premières lignes affichées (résultat tronqué)` : plural(result.rows.length, "ligne")));
		if (result.columns.length > 0) block.append(renderTable(result, index));
	} else if (result.status === "done") {
		const affected = result.affectedRows === null ? "" : ` · ${plural(result.affectedRows, "ligne")} ${result.affectedRows > 1 ? "touchées" : "touchée"}`;
		block.append(element("p", "summary", `${result.command}${affected}`));
	} else if (result.status === "error") {
		block.append(element("p", "message", result.message));
	} else if (result.status === "timeout") {
		block.append(element("p", "message", "Requête interrompue : elle a dépassé 3 secondes."));
	} else {
		block.append(element("p", "summary", "Non exécutée : une requête précédente a échoué."));
	}
	return block;
}

async function run() {
	setBusy(true, `Exécution sur ${DIALECT_NAMES[selectedDialect()]}…`);
	try {
		const payload = await call("/api/run", { dialect: selectedDialect(), script: script.value });
		results.replaceChildren(...payload.results.map(renderResult));
		const failed = payload.results.some((result) => result.status === "error" || result.status === "timeout");
		setBusy(false, failed ? "Exécution terminée avec une erreur." : `${plural(payload.results.length, "requête")} ${payload.results.length > 1 ? "exécutées" : "exécutée"}.`);
	} catch (error) {
		results.replaceChildren();
		setBusy(false, error.message);
	}
}

form.addEventListener("submit", (event) => {
	event.preventDefault();
	run();
});

script.addEventListener("keydown", (event) => {
	if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
		event.preventDefault();
		if (!runButton.disabled) run();
	}
});

resetButton.addEventListener("click", async () => {
	setBusy(true, "Réinitialisation…");
	try {
		await call("/api/reset", { dialect: selectedDialect() });
		results.replaceChildren();
		setBusy(false, `La base ${DIALECT_NAMES[selectedDialect()]} est revenue à son état de départ.`);
	} catch (error) {
		setBusy(false, error.message);
	}
});
