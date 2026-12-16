import { createHash } from "node:crypto";

// Sources Mermaid (.mmd) et SVG pré-rendus par `pnpm diagrams`, rangés côte à côte.
export const DIAGRAMS_DIRECTORY = "content/diagrams";

const RECORDED_HASH = /^<!-- source-sha256: ([0-9a-f]{64}) -->/;

export function diagramHash(source: string): string {
	return createHash("sha256").update(source).digest("hex");
}

export function readRecordedHash(svg: string): string | undefined {
	return RECORDED_HASH.exec(svg)?.[1];
}

export function diagramPrefix(name: string): string {
	return `diagram-${name.replaceAll(/[^a-z0-9]+/gi, "-")}`;
}
