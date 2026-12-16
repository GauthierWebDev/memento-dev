import { isDialect, type Dialect } from "./dialect.ts";
import { splitStatements } from "./split-statements.ts";

export type Limits = {
	maxScriptBytes: number;
	maxStatements: number;
	maxRows: number;
	maxResultBytes: number;
	statementTimeoutMs: number;
};

export const DEFAULT_LIMITS: Limits = {
	maxScriptBytes: 20_000,
	maxStatements: 30,
	maxRows: 500,
	maxResultBytes: 1_000_000,
	statementTimeoutMs: 3_000,
};

export type QueryRequest = { dialect: Dialect; statements: string[] };

export type ParsedQueryRequest = { ok: true; request: QueryRequest } | { ok: false; error: string };

export function parseQueryRequest(body: unknown, limits: Limits): ParsedQueryRequest {
	if (typeof body !== "object" || body === null) return { ok: false, error: "La requête doit être un objet JSON." };
	const { dialect, script } = body as Record<string, unknown>;
	if (!isDialect(dialect)) return { ok: false, error: "Dialecte inconnu." };
	if (typeof script !== "string") return { ok: false, error: "Le script doit être du texte." };
	if (Buffer.byteLength(script) > limits.maxScriptBytes) return { ok: false, error: `Le script dépasse ${limits.maxScriptBytes} octets.` };
	const statements = splitStatements(script, dialect);
	if (statements.length === 0) return { ok: false, error: "Le script ne contient aucune requête." };
	if (statements.length > limits.maxStatements) return { ok: false, error: `Le script contient plus de ${limits.maxStatements} requêtes.` };
	return { ok: true, request: { dialect, statements } };
}

export type DisplayValue = string | number | boolean | null;

export type RowCollector = {
	/** Ajoute la ligne si elle tient dans les plafonds ; false signifie qu'il faut arrêter la lecture. */
	accept(row: DisplayValue[]): boolean;
	readonly rows: DisplayValue[][];
	readonly truncated: boolean;
};

export function createRowCollector(limits: Limits): RowCollector {
	const rows: DisplayValue[][] = [];
	let bytes = 0;
	let truncated = false;
	return {
		accept(row) {
			const rowBytes = Buffer.byteLength(JSON.stringify(row));
			if (truncated || rows.length >= limits.maxRows || bytes + rowBytes > limits.maxResultBytes) {
				truncated = true;
				return false;
			}
			rows.push(row);
			bytes += rowBytes;
			return true;
		},
		get rows() {
			return rows;
		},
		get truncated() {
			return truncated;
		},
	};
}

export function toDisplayValue(value: unknown): DisplayValue {
	if (value === null || value === undefined) return null;
	if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
	if (typeof value === "bigint") return value.toString();
	if (value instanceof Date) return value.toISOString();
	if (Buffer.isBuffer(value)) return `\\x${value.toString("hex")}`;
	return JSON.stringify(value);
}
