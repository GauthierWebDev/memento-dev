import type { Dialect } from "./dialect.ts";

const DOLLAR_TAG = /^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/;

/**
 * Découpe un script en requêtes, sur les points-virgules hors chaînes, identifiants et commentaires.
 * Chaque requête est ensuite exécutée seule : PostgreSQL ferait sinon d'un envoi groupé une seule
 * transaction implicite, et une erreur annulerait les requêtes précédentes.
 */
export function splitStatements(script: string, dialect: Dialect): string[] {
	const statements: string[] = [];
	let start = 0;
	let hasCode = false;
	let index = 0;

	const pushStatement = (end: number) => {
		if (hasCode) statements.push(script.slice(start, end).trim());
		start = end + 1;
		hasCode = false;
	};

	while (index < script.length) {
		const character = script[index] as string;
		const next = script[index + 1];

		if (character === ";") {
			pushStatement(index);
			index += 1;
		} else if (isLineCommentStart(script, index, dialect)) {
			index = endOfLine(script, index);
		} else if (character === "/" && next === "*") {
			index = endOfBlockComment(script, index, dialect === "postgresql");
		} else if (character === "'") {
			hasCode = true;
			index = endOfQuoted(script, index, "'", usesBackslashEscapes(script, index, dialect));
		} else if (character === '"') {
			hasCode = true;
			index = endOfQuoted(script, index, '"', dialect === "mariadb");
		} else if (character === "`" && dialect === "mariadb") {
			hasCode = true;
			index = endOfQuoted(script, index, "`", false);
		} else if (character === "$" && dialect === "postgresql" && isDollarQuoteStart(script, index)) {
			hasCode = true;
			index = endOfDollarQuoted(script, index);
		} else {
			if (!/\s/.test(character)) hasCode = true;
			index += 1;
		}
	}
	pushStatement(script.length);
	return statements;
}

function isLineCommentStart(script: string, index: number, dialect: Dialect): boolean {
	const character = script[index];
	if (dialect === "mariadb" && character === "#") return true;
	if (character !== "-" || script[index + 1] !== "-") return false;
	// MariaDB n'ouvre un commentaire qu'avec « -- » suivi d'un blanc : « 3--1 » est une soustraction.
	if (dialect === "mariadb") {
		const following = script[index + 2];
		return following === undefined || /\s/.test(following);
	}
	return true;
}

function endOfLine(script: string, index: number): number {
	const newline = script.indexOf("\n", index);
	return newline === -1 ? script.length : newline + 1;
}

function endOfBlockComment(script: string, index: number, nested: boolean): number {
	let depth = 0;
	let position = index;
	while (position < script.length) {
		if (script[position] === "/" && script[position + 1] === "*") {
			depth = nested ? depth + 1 : 1;
			position += 2;
		} else if (script[position] === "*" && script[position + 1] === "/") {
			depth -= 1;
			position += 2;
			if (depth === 0) return position;
		} else {
			position += 1;
		}
	}
	return script.length;
}

function usesBackslashEscapes(script: string, quoteIndex: number, dialect: Dialect): boolean {
	if (dialect === "mariadb") return true;
	// En PostgreSQL, seules les chaînes E'…' interprètent l'antislash.
	const prefix = script[quoteIndex - 1];
	const beforePrefix = script[quoteIndex - 2];
	return (prefix === "E" || prefix === "e") && (beforePrefix === undefined || !/[A-Za-z0-9_]/.test(beforePrefix));
}

function endOfQuoted(script: string, index: number, quote: string, backslashEscapes: boolean): number {
	let position = index + 1;
	while (position < script.length) {
		const character = script[position];
		if (backslashEscapes && character === "\\") {
			position += 2;
		} else if (character === quote) {
			if (script[position + 1] === quote) {
				position += 2;
			} else {
				return position + 1;
			}
		} else {
			position += 1;
		}
	}
	return script.length;
}

function isDollarQuoteStart(script: string, index: number): boolean {
	const previous = script[index - 1];
	// « a$b$ » fait partie d'un identifiant, pas d'un bloc entre dollars.
	if (previous !== undefined && /[A-Za-z0-9_]/.test(previous)) return false;
	return DOLLAR_TAG.test(script.slice(index));
}

function endOfDollarQuoted(script: string, index: number): number {
	const tag = (DOLLAR_TAG.exec(script.slice(index)) as RegExpExecArray)[0];
	const closing = script.indexOf(tag, index + tag.length);
	return closing === -1 ? script.length : closing + tag.length;
}
