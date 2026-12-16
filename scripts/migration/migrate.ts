// Migration du contenu de la branche main (Vike/Solid) vers les collections Astro.
// Usage : node scripts/migration/migrate.ts
// shortcut: script à usage unique, à supprimer une fois la migration validée.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parse, stringify } from "yaml";
import { indentLines, rewriteBody, type Snippet } from "./convert.ts";

const SOURCE_BRANCH = "main";
const PAGES_ROOT = "app/pages/";
const PUBLIC_ROOT = "app/public/";

// Ordre des séries, repris de app/libs/navigation.ts sur main.
const SERIES_ORDER: Record<string, string[]> = {
	html: ["", "balise-head", "balises-de-base", "attributs", "formulaires"],
	javascript: ["", "syntaxe", "instructions", "types", "fonctions-et-portee", "dom"],
	react: ["", "initialisation", "jsx", "premier-composant", "state-et-cycle-de-vie", "hooks", "use-context", "use-reducer"],
	merise: ["", "dictionnaire-de-donnees", "mcd", "mld", "mpd"],
};

// Ébauche non publiée sur main : non reprise.
const SKIPPED_PAGES = new Set(["docs/javascript/evenements"]);

const PAGE_TARGETS: Record<string, string> = {
	index: "pages/accueil.mdx",
	docs: "pages/docs.mdx",
	certifications: "pages/certifications.mdx",
	"communaute/influenceurs": "pages/communaute/influenceurs.mdx",
	"communaute/partages": "pages/communaute/partages.mdx",
	"mentions-legales": "pages/mentions-legales.mdx",
	"politique-de-confidentialite": "pages/politique-de-confidentialite.mdx",
};

function git(args: string[]): string {
	return execFileSync("git", args, { encoding: "utf-8", maxBuffer: 64 * 1024 * 1024 });
}

function show(path: string): string {
	return git(["show", `${SOURCE_BRANCH}:${path}`]);
}

function toDay(isoDate: string): string {
	return isoDate.trim().slice(0, 10);
}

function lastCommitDate(paths: string[]): string {
	const dates = paths.map((path) => git(["log", SOURCE_BRANCH, "-1", "--format=%cI", "--", path]).trim()).filter(Boolean);
	return toDay(dates.sort().at(-1) ?? "");
}

function firstCommitDate(path: string): string {
	const dates = git(["log", SOURCE_BRANCH, "--follow", "--diff-filter=A", "--format=%cI", "--", path]).trim().split("\n");
	return toDay(dates.at(-1) ?? "");
}

// Remplace chaque « children: ( <jsx> ) » par sa source JSX en chaîne, pour pouvoir évaluer le module.
function stringifyJsxChildren(source: string): string {
	let result = source;
	let start = result.indexOf("children: (");
	while (start !== -1) {
		const open = start + "children: ".length;
		let depth = 0;
		let close = open;
		for (; close < result.length; close++) {
			if (result[close] === "(") depth++;
			if (result[close] === ")") depth--;
			if (depth === 0) break;
		}
		const jsx = result.slice(open + 1, close);
		if (jsx.includes("`") || jsx.includes("${")) throw new Error("Backtick inattendu dans un onglet JSX");
		result = `${result.slice(0, start)}children: String.raw\`${jsx}\`${result.slice(close + 1)}`;
		start = result.indexOf("children: (", start + 1);
	}
	return result;
}

async function loadTabs(path: string): Promise<Record<string, Snippet[]>> {
	const source = stringifyJsxChildren(show(path))
		.replace(/^import .*$/gm, "")
		.replace(/\(\s*<Snippet snippets=\{(\w+)\}\s*\/>\s*\)|<Snippet snippets=\{(\w+)\}\s*\/>/g, (_, first, second) => `({ snippets: ${first ?? second} })`);
	const module = await import(`data:text/javascript,${encodeURIComponent(source)}`);
	return Object.fromEntries(Object.entries(module.default as Record<string, () => { snippets: Snippet[] }>).map(([key, render]) => [key, render().snippets]));
}

function splitFrontmatter(source: string): { frontmatter: Record<string, unknown>; body: string } {
	const match = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
	if (!match) throw new Error("Frontmatter introuvable");
	return { frontmatter: parse(match[1] ?? ""), body: match[2] ?? "" };
}

interface Target {
	path: string;
	frontmatter: Record<string, unknown>;
}

function targetOf(route: string, frontmatter: Record<string, unknown>, dates: { createdAt: string; updatedAt: string }): Target | undefined {
	const common = { title: frontmatter["title"], description: frontmatter["description"] };
	const tags = (frontmatter["tags"] as string[] | undefined) ?? [];
	const pageTarget = PAGE_TARGETS[route];
	if (pageTarget) return { path: pageTarget, frontmatter: common };

	const doc = route.match(/^docs\/([\w-]+)(?:\/([\w-]+))?$/);
	if (doc) {
		const [, techno = "", slug = ""] = doc;
		const order = (SERIES_ORDER[techno] ?? []).indexOf(slug) + 1;
		if (order === 0) throw new Error(`Ordre inconnu pour ${route}`);
		return {
			path: `docs/${techno}/${slug || "index"}.mdx`,
			frontmatter: { ...common, techno, order, tags, ...dates },
		};
	}

	const certification = route.match(/^certifications\/(\w+)(?:\/at(\d+))?(?:\/cp(\d+))?$/);
	if (certification) {
		const [, acronym = "", activity, competency] = certification;
		const kind = competency ? "competency" : activity ? "activity" : "certification";
		const order = Number(competency ?? activity ?? 0);
		const path = ["certifications", acronym, activity && `at${activity}`, competency ? `cp${competency}.mdx` : "index.mdx"].filter(Boolean).join("/");
		return { path, frontmatter: { ...common, kind, order, tags, ...dates } };
	}
	return undefined;
}

// Contrôle indépendant du convertisseur : chaque ligne de prose d'origine doit rester, dans l'ordre.
function assertProsePreserved(route: string, originalBody: string, migratedBody: string, tabs: Record<string, Snippet[]>): void {
	const originalLines = originalBody
		.split("\n")
		.filter((line) => !/^import\s/.test(line) && !/^\s*<tabs\.\w+\s*\/>$/.test(line) && line.trim() !== "")
		.map((line) => line.replaceAll("QuickLinks.QuickLink", "QuickLink"));
	const migratedLines = migratedBody.split("\n");
	let cursor = 0;
	for (const line of originalLines) {
		const found = migratedLines.indexOf(line, cursor);
		if (found === -1) throw new Error(`${route} : ligne perdue ou modifiée → ${line}`);
		cursor = found + 1;
	}
	// Seuls les onglets utilisés par la page sont vérifiés : un tabs.tsx peut en définir d'autres.
	const usedKeys = [...originalBody.matchAll(/<tabs\.(\w+)\s*\/>/g)].map((match) => match[1] ?? "");
	for (const snippet of usedKeys.flatMap((key) => tabs[key] ?? [])) {
		const codePresent = (code: string) => ["", "  ", "    "].some((indent) => migratedBody.includes(indentLines(code, indent)));
		if ("code" in snippet && !codePresent(snippet.code)) throw new Error(`${route} : code de l'onglet « ${snippet.name} » altéré`);
		if ("children" in snippet) {
			const words = snippet.children.replace(/<[^>]+>|\{" "\}/g, " ").split(/\s+/).filter(Boolean);
			let position = 0;
			for (const word of words) {
				position = migratedBody.indexOf(word, position);
				if (position === -1) throw new Error(`${route} : mot perdu dans l'onglet « ${snippet.name} » → ${word}`);
			}
		}
	}
}

function writeContent(path: string, frontmatter: Record<string, unknown>, body: string): void {
	const target = join("content", path);
	mkdirSync(dirname(target), { recursive: true });
	writeFileSync(target, `---\n${stringify(frontmatter, { lineWidth: 0 })}---\n\n${body}`);
}

function copyPublicAssets(files: string[]): number {
	const assets = files.filter((file) => file.startsWith(PUBLIC_ROOT) && !file.endsWith("robots.txt"));
	for (const asset of assets) {
		const target = join("public", asset.slice(PUBLIC_ROOT.length));
		mkdirSync(dirname(target), { recursive: true });
		writeFileSync(target, execFileSync("git", ["show", `${SOURCE_BRANCH}:${asset}`], { maxBuffer: 64 * 1024 * 1024 }));
	}
	return assets.length;
}

const files = git(["ls-tree", "-r", "--name-only", SOURCE_BRANCH]).split("\n");
const pages = files.filter((file) => file.startsWith(PAGES_ROOT) && file.endsWith("/+Page.mdx"));
let migrated = 0;

for (const page of pages) {
	const route = page.slice(PAGES_ROOT.length, -"/+Page.mdx".length);
	if (SKIPPED_PAGES.has(route)) continue;
	const { frontmatter, body } = splitFrontmatter(show(page));
	const tabsPath = page.replace("+Page.mdx", "tabs.tsx");
	const hasTabs = files.includes(tabsPath);
	const tabs = hasTabs ? await loadTabs(tabsPath) : {};
	const dates = { createdAt: firstCommitDate(page), updatedAt: lastCommitDate(hasTabs ? [page, tabsPath] : [page]) };
	const target = targetOf(route, frontmatter, dates);
	if (!target) throw new Error(`Aucune destination pour ${route}`);

	const migratedBody = rewriteBody(body, tabs);
	assertProsePreserved(route, body, migratedBody, tabs);
	writeContent(target.path, target.frontmatter, migratedBody);

	const reread = splitFrontmatter(`---\n${stringify(target.frontmatter, { lineWidth: 0 })}---\n${migratedBody}`).frontmatter;
	if (reread["title"] !== frontmatter["title"] || reread["description"] !== frontmatter["description"]) throw new Error(`${route} : titre ou description altéré`);
	migrated++;
}

console.log(`${migrated} pages migrées, ${copyPublicAssets(files)} fichiers publics copiés.`);
