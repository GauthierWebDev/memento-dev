import { readFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { join } from "node:path";
import type { RunResult, SandboxService } from "../application/sandbox-service.ts";
import { isDialect } from "../domain/dialect.ts";
import { parseQueryRequest, type Limits } from "../domain/query-policy.ts";
import type { RateLimiter } from "../domain/rate-limiter.ts";
import { isSessionId } from "../domain/session-registry.ts";

export type HttpServerOptions = {
	service: SandboxService;
	limits: Limits;
	rateLimiter: RateLimiter;
	publicDirectory: string;
	/** Derrière nginx : l'adresse du visiteur vient de X-Real-IP, sinon de la connexion. */
	trustProxy: boolean;
	/** Origines autorisées à intégrer la sandbox en iframe, en plus d'elle-même. */
	frameAncestors: string;
	maxBodyBytes: number;
};

// Liste fermée : aucun chemin demandé n'est jamais résolu sur le disque.
const PUBLIC_FILES: Record<string, { file: string; type: string }> = {
	"/": { file: "index.html", type: "text/html; charset=utf-8" },
	"/app.js": { file: "app.js", type: "text/javascript; charset=utf-8" },
	"/style.css": { file: "style.css", type: "text/css; charset=utf-8" },
	"/favicon.svg": { file: "favicon.svg", type: "image/svg+xml" },
};

const FAILURES: Record<Exclude<RunResult, { ok: true }>["reason"], { status: number; error: string }> = {
	full: { status: 503, error: "La sandbox est pleine pour le moment, réessaie dans quelques minutes." },
	busy: { status: 409, error: "Une requête est déjà en cours dans cette session." },
	unavailable: { status: 503, error: "Ce moteur est momentanément indisponible, réessaie dans quelques instants." },
};

class HttpError extends Error {
	readonly status: number;
	constructor(status: number, message: string) {
		super(message);
		this.status = status;
	}
}

export function createHttpServer(options: HttpServerOptions) {
	const securityHeaders = {
		"content-security-policy": `default-src 'self'; frame-ancestors 'self' ${options.frameAncestors}; base-uri 'none'; form-action 'none'; object-src 'none'`,
		"x-content-type-options": "nosniff",
		"referrer-policy": "strict-origin-when-cross-origin",
	};

	const send = (response: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) => {
		response.writeHead(status, { ...securityHeaders, "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers });
		response.end(JSON.stringify(body));
	};

	const clientAddress = (request: IncomingMessage) => {
		const forwarded = request.headers["x-real-ip"];
		if (options.trustProxy && typeof forwarded === "string" && forwarded !== "") return forwarded;
		return request.socket.remoteAddress ?? "inconnue";
	};

	const sessionOf = (request: IncomingMessage) => {
		const header = request.headers["x-sandbox-session"];
		return isSessionId(header) ? header : undefined;
	};

	const readJson = async (request: IncomingMessage): Promise<unknown> => {
		if (!(request.headers["content-type"] ?? "").startsWith("application/json")) throw new HttpError(415, "Le corps doit être du JSON.");
		if (Number(request.headers["content-length"] ?? 0) > options.maxBodyBytes) throw new HttpError(413, "Le script est trop long.");
		const chunks: Buffer[] = [];
		let size = 0;
		for await (const chunk of request) {
			size += (chunk as Buffer).length;
			if (size > options.maxBodyBytes) throw new HttpError(413, "Le script est trop long.");
			chunks.push(chunk as Buffer);
		}
		try {
			return JSON.parse(Buffer.concat(chunks).toString("utf-8"));
		} catch {
			throw new HttpError(400, "Le corps n'est pas du JSON valide.");
		}
	};

	const handleRun = async (request: IncomingMessage, response: ServerResponse) => {
		const parsed = parseQueryRequest(await readJson(request), options.limits);
		if (!parsed.ok) return send(response, 400, { error: parsed.error });
		const result = await options.service.run(sessionOf(request), parsed.request);
		if (result.ok) return send(response, 200, { sessionId: result.sessionId, results: result.outcomes });
		const failure = FAILURES[result.reason];
		send(response, failure.status, { error: failure.error, ...("sessionId" in result ? { sessionId: result.sessionId } : {}) });
	};

	const handleReset = async (request: IncomingMessage, response: ServerResponse) => {
		const body = await readJson(request);
		const dialect = typeof body === "object" && body !== null ? (body as Record<string, unknown>).dialect : undefined;
		if (!isDialect(dialect)) return send(response, 400, { error: "Dialecte inconnu." });
		const result = await options.service.reset(sessionOf(request), dialect);
		if (result.ok) return send(response, 200, { sessionId: result.sessionId });
		const failure = FAILURES[result.reason];
		send(response, failure.status, { error: failure.error });
	};

	const serveFile = async (path: string, response: ServerResponse) => {
		const entry = PUBLIC_FILES[path];
		if (entry === undefined) return send(response, 404, { error: "Introuvable." });
		const content = await readFile(join(options.publicDirectory, entry.file));
		response.writeHead(200, { ...securityHeaders, "content-type": entry.type, "cache-control": "no-cache" });
		response.end(content);
	};

	const routes: Record<string, Record<string, (request: IncomingMessage, response: ServerResponse) => Promise<void>>> = {
		"/api/run": { POST: handleRun },
		"/api/reset": { POST: handleReset },
		"/api/health": { GET: async (_request, response) => send(response, 200, { ok: true }) },
	};

	return createServer(async (request, response) => {
		try {
			const path = new URL(request.url ?? "/", "http://sandbox").pathname;
			const route = routes[path];
			if (route === undefined) {
				if (request.method !== "GET" && request.method !== "HEAD") return send(response, 405, { error: "Méthode non autorisée." });
				return await serveFile(path, response);
			}
			const handler = route[request.method ?? ""];
			if (handler === undefined) return send(response, 405, { error: "Méthode non autorisée." }, { allow: Object.keys(route).join(", ") });
			if (request.method === "POST" && !options.rateLimiter.take(clientAddress(request))) {
				return send(response, 429, { error: "Trop de requêtes : patiente quelques secondes." }, { "retry-after": "5" });
			}
			await handler(request, response);
		} catch (error) {
			if (error instanceof HttpError) {
				// Corps refusé : on ferme la connexion plutôt que de lire le reste.
				response.setHeader("connection", "close");
				return send(response, error.status, { error: error.message });
			}
			console.error(error);
			if (!response.headersSent) send(response, 500, { error: "Erreur interne." });
		}
	});
}
