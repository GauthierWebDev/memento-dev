// Conversion du MDX de l'ancienne application (Vike/Solid) vers le MDX d'Astro.
// shortcut: ce script ne sert qu'à la migration depuis main ; à supprimer une fois la migration validée.

export interface CodeSnippet {
	name: string;
	codeLanguage: string;
	code: string;
	withLineNumbers?: boolean;
}

export interface ProseSnippet {
	name: string;
	/** Source JSX du contenu de l'onglet. */
	children: string;
}

export type Snippet = CodeSnippet | ProseSnippet;

// CommonMark interdit les backticks dans l'info d'une clôture en backticks : on passe alors aux tildes.
export function codeFence(code: string, info: string): string {
	const marker = info.includes("`") ? "~" : "`";
	const longestRun = Math.max(0, ...[...code.matchAll(marker === "`" ? /`+/g : /~+/g)].map((match) => match[0].length));
	const fence = marker.repeat(Math.max(3, longestRun + 1));
	return `${fence}${info}\n${code}\n${fence}`;
}

type JsxNode = string | { tag: string; children: JsxNode[] };

// Règles d'espacement du JSX : chaque ligne est rognée, les lignes vides disparaissent, le reste est joint par une espace.
function cleanJsxText(text: string): string {
	const lines = text.split(/\r\n|\n|\r/);
	return lines
		.map((line, index) => {
			let cleaned = line;
			if (index > 0) cleaned = cleaned.trimStart();
			if (index < lines.length - 1) cleaned = cleaned.trimEnd();
			return cleaned;
		})
		.filter((line) => line.length > 0)
		.join(" ");
}

function parseJsx(jsx: string): JsxNode[] {
	const root: { tag: string; children: JsxNode[] } = { tag: "root", children: [] };
	const stack = [root];
	for (const match of jsx.matchAll(/<(\/?)(\w+)\s*>|\{" "\}|[^<{]+/g)) {
		const current = stack.at(-1);
		if (!current) throw new Error("JSX mal formé");
		const [token, closing, tag] = match;
		if (tag && closing) {
			if (current.tag !== tag) throw new Error(`Balise fermante inattendue : ${tag}`);
			stack.pop();
		} else if (tag) {
			const element = { tag, children: [] };
			current.children.push(element);
			stack.push(element);
		} else if (token === '{" "}') {
			current.children.push(" ");
		} else {
			const text = cleanJsxText(token);
			if (text) current.children.push(text);
		}
	}
	if (stack.length !== 1) throw new Error("Balise non fermée dans le JSX");
	return root.children;
}

function renderInline(nodes: JsxNode[]): string {
	return nodes
		.map((node) => {
			if (typeof node === "string") return node;
			const content = renderInline(node.children);
			if (node.tag === "strong") return `**${content}**`;
			if (node.tag === "code") return `\`${content}\``;
			throw new Error(`Balise non prise en charge dans un texte : ${node.tag}`);
		})
		.join("");
}

function renderList(list: { children: JsxNode[] }, depth: number): string[] {
	return list.children.flatMap((item) => {
		if (typeof item === "string" || item.tag !== "li") throw new Error("Une liste ne doit contenir que des <li>");
		const nestedLists = item.children.filter((child) => typeof child !== "string" && child.tag === "ul");
		const inline = item.children.filter((child) => !nestedLists.includes(child));
		return [
			`${"  ".repeat(depth)}- ${renderInline(inline).trim()}`,
			...nestedLists.flatMap((nested) => renderList(nested as { children: JsxNode[] }, depth + 1)),
		];
	});
}

export function jsxToMarkdown(jsx: string): string {
	return parseJsx(jsx)
		.map((node) => (typeof node !== "string" && node.tag === "ul" ? renderList(node, 0).join("\n") : renderInline([node]).trim()))
		.filter((block) => block.length > 0)
		.join("\n\n");
}

function codeInfo(snippet: CodeSnippet, title?: string): string {
	return [snippet.codeLanguage, title === undefined ? "" : ` title="${title}"`, snippet.withLineNumbers ? " showLineNumbers" : ""].join("");
}

function assertSafeAttribute(value: string): string {
	if (value.includes('"')) throw new Error(`Guillemet interdit dans un libellé d'onglet : ${value}`);
	return value;
}

export function snippetsToMdx(snippets: Snippet[]): string {
	const [first] = snippets;
	if (snippets.length === 1 && first && "code" in first) return codeFence(first.code, codeInfo(first, assertSafeAttribute(first.name)));

	const tabs = snippets.flatMap((snippet) => [
		`<Tab label="${assertSafeAttribute(snippet.name)}">`,
		"",
		"code" in snippet ? codeFence(snippet.code, codeInfo(snippet)) : jsxToMarkdown(snippet.children),
		"",
		"</Tab>",
	]);
	return ["<Tabs>", ...tabs, "</Tabs>"].join("\n");
}

// MDX désactive le code indenté : un bloc délimité garde son sens à n'importe quelle indentation.
export function indentLines(text: string, indent: string): string {
	return text
		.split("\n")
		.map((line) => (line ? indent + line : line))
		.join("\n");
}

export function rewriteBody(body: string, tabs: Record<string, Snippet[]>): string {
	return body
		.replace(/^import\s.*\n/gm, "")
		.replace(/^\n+/, "")
		.replace(/^([ \t]*)<tabs\.(\w+)\s*\/>$/gm, (_, indent: string, key: string) => {
			const snippets = tabs[key];
			if (!snippets) throw new Error(`Onglets introuvables : tabs.${key}`);
			return indentLines(snippetsToMdx(snippets), indent);
		})
		.replaceAll("QuickLinks.QuickLink", "QuickLink");
}
