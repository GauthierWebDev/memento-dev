// Version texte d'un flowchart Mermaid, pour les lecteurs d'écran et la recherche (Pagefind n'indexe pas les SVG).
// Ne couvre que la syntaxe utilisée dans content/diagrams : toute autre ligne est refusée.

export interface DiagramNode {
	id: string;
	title: string;
	items: string[];
}

export interface DiagramEdge {
	from: string;
	to: string;
	label: string | undefined;
}

const IGNORED_LINE = /^(flowchart \w+|accTitle:.*|accDescr:.*|end)$/;
const SUBGRAPH = /^subgraph (\w+)\s*\["?(.+?)"?\]$/;
const NODE = /^(\w+)\s*\["?(.+?)"?\]$/;
const EDGE = /^(\w+) -->(?:\|([^|]+)\|)? (\w+)$/;

const stripTags = (html: string) => html.replaceAll(/<[^>]+>/g, "");

function parseLabel(id: string, label: string): DiagramNode {
	const [title = "", content] = label.replace(/^<div class='table'>/, "").replace(/<\/div>$/, "").split("<hr>");
	return { id, title, items: content === undefined ? [] : content.split("<br>") };
}

export function describeFlowchart(source: string): { nodes: DiagramNode[]; edges: DiagramEdge[] } {
	const nodes: DiagramNode[] = [];
	const edgeLines: RegExpExecArray[] = [];
	let currentGroup: DiagramNode | undefined;

	for (const line of source.split("\n").map((text) => text.trim()).filter(Boolean)) {
		const subgraph = SUBGRAPH.exec(line);
		const node = NODE.exec(line);
		const edge = EDGE.exec(line);
		if (subgraph) {
			currentGroup = { id: subgraph[1] ?? "", title: subgraph[2] ?? "", items: [] };
			nodes.push(currentGroup);
		} else if (line === "end") {
			currentGroup = undefined;
		} else if (IGNORED_LINE.test(line)) {
			continue;
		} else if (node) {
			const parsed = parseLabel(node[1] ?? "", node[2] ?? "");
			nodes.push(parsed);
			currentGroup?.items.push(stripTags(parsed.title));
		} else if (edge) {
			edgeLines.push(edge);
		} else {
			throw new Error(`Ligne de schéma non décrite : « ${line} »`);
		}
	}

	const nameOf = (id: string) => stripTags(nodes.find((node) => node.id === id)?.title ?? id);
	const edges = edgeLines.map(([, from = "", label, to = ""]) => ({ from: nameOf(from), to: nameOf(to), label }));
	return { nodes, edges };
}
