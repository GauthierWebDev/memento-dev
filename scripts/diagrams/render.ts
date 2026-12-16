// Rend les schémas Mermaid de content/diagrams en SVG (pnpm diagrams).
// Le rendu passe par Chromium (Playwright) : il est fait ici une fois, pas à chaque build.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createMermaidRenderer } from "mermaid-isomorphic";
import { DIAGRAMS_DIRECTORY, diagramHash, diagramPrefix } from "../../src/lib/diagrams.ts";

const FONT_FAMILY = "Atkinson Hyperlegible Next Variable";
const FONT_CSS = pathToFileURL("node_modules/@fontsource-variable/atkinson-hyperlegible-next/index.css");

// Les couleurs et la police suivent les variables du site ; les valeurs de repli servent pendant le rendu.
const THEME_CSS = `
	.node rect, .node polygon, .node path { fill: var(--color-surface, #f4f2ff) !important; stroke: var(--color-border-strong, #555) !important; }
	.cluster rect { fill: transparent !important; stroke: var(--color-border-strong, #555) !important; }
	.flowchart-link { stroke: var(--color-text-muted, #555) !important; }
	marker path { fill: var(--color-text-muted, #555) !important; stroke: var(--color-text-muted, #555) !important; }
	.nodeLabel, .edgeLabel, .cluster-label, .label, span, p { color: var(--color-text, #111) !important; font-family: var(--font-body, "${FONT_FAMILY}"), sans-serif !important; }
	.edgeLabel, .edgeLabel p, .labelBkg { background-color: var(--color-bg, #fff) !important; }
	.table { text-align: left; }
	.table hr { margin: 4px 0; border: 0; border-top: 1px solid var(--color-border-strong, #555); }
`;

// Mermaid ne préfixe pas certains identifiants (boucles réflexives) : ils seraient dupliqués entre schémas d'une même page.
function prefixStrayIds(svg: string, prefix: string): string {
	const strayIds = [...svg.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1] ?? "").filter((id) => !id.includes(prefix));
	return strayIds.reduce(
		(result, id) => result.replaceAll(`id="${id}"`, `id="${prefix}-${id}"`).replaceAll(`#${id})`, `#${prefix}-${id})`).replaceAll(`href="#${id}"`, `href="#${prefix}-${id}"`),
		svg,
	);
}

const render = createMermaidRenderer();
const sources = readdirSync(DIAGRAMS_DIRECTORY, { recursive: true, encoding: "utf-8" }).filter((path) => path.endsWith(".mmd"));

for (const source of sources) {
	const name = source.replace(/\.mmd$/, "");
	const code = readFileSync(join(DIAGRAMS_DIRECTORY, source), "utf-8");
	const [result] = await render([code], {
		prefix: diagramPrefix(name),
		css: FONT_CSS,
		mermaidConfig: { theme: "base", fontFamily: FONT_FAMILY, themeCSS: THEME_CSS, flowchart: { htmlLabels: true } },
	});
	if (result?.status !== "fulfilled") throw new Error(`${source} : ${String(result?.reason)}`);
	writeFileSync(join(DIAGRAMS_DIRECTORY, `${name}.svg`), `<!-- source-sha256: ${diagramHash(code)} -->\n${prefixStrayIds(result.value.svg, diagramPrefix(name))}\n`);
	console.log(`${name}.svg`);
}
