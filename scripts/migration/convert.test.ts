import { describe, expect, it } from "vitest";
import { codeFence, jsxToMarkdown, rewriteBody, snippetsToMdx } from "./convert";

describe("codeFence", () => {
	it("utilise trois backticks par défaut", () => {
		expect(codeFence("const a = 1;", "js")).toBe("```js\nconst a = 1;\n```");
	});

	it("utilise des tildes si l'info contient des backticks", () => {
		expect(codeFence("a();", 'js title="Le hook `useContext`"')).toBe('~~~js title="Le hook `useContext`"\na();\n~~~');
	});

	it("allonge la clôture si le code contient des backticks", () => {
		expect(codeFence("const a = `x`;\n```", "md")).toBe("````md\nconst a = `x`;\n```\n````");
	});
});

describe("jsxToMarkdown", () => {
	it("convertit une liste avec gras et code en Markdown", () => {
		const jsx = `<ul>
	<li>
		<strong>Document</strong> : Le livre entier, qui contient tous les
		chapitres.
	</li>
	<li>
		Mot de passe : <code>password</code>
	</li>
</ul>`;
		expect(jsxToMarkdown(jsx)).toBe("- **Document** : Le livre entier, qui contient tous les chapitres.\n- Mot de passe : `password`");
	});

	it("gère les listes imbriquées et les espaces explicites {\" \"}", () => {
		const jsx = `<ul>
	<li>
		<strong>Entrée</strong>
		<ul>
			<li>
				Erreur :{" "}
				<code>
					Mot de passe invalide
				</code>
			</li>
		</ul>
	</li>
</ul>`;
		expect(jsxToMarkdown(jsx)).toBe("- **Entrée**\n  - Erreur : `Mot de passe invalide`");
	});
});

describe("snippetsToMdx", () => {
	it("produit un bloc de code titré pour un seul extrait", () => {
		expect(snippetsToMdx([{ name: "index.html", codeLanguage: "html", code: "<p></p>", withLineNumbers: true }])).toBe(
			'```html title="index.html" showLineNumbers\n<p></p>\n```',
		);
	});

	it("produit des onglets pour plusieurs extraits, code ou texte", () => {
		const mdx = snippetsToMdx([
			{ name: "JSX", codeLanguage: "jsx", code: "<App />" },
			{ name: "Analogie", children: "<ul><li>Texte</li></ul>" },
		]);
		expect(mdx).toBe(['<Tabs>', '<Tab label="JSX">', "", "```jsx\n<App />\n```", "", "</Tab>", '<Tab label="Analogie">', "", "- Texte", "", "</Tab>", "</Tabs>"].join("\n"));
	});
});

describe("rewriteBody", () => {
	const tabs = { example: [{ name: "JS", codeLanguage: "js", code: "a();" }] };

	it("retire les imports et remplace les appels aux onglets", () => {
		const body = 'import Callout from "@/components/Callout";\nimport tabs from "./tabs";\n\nTexte.\n\n<tabs.example />\n';
		expect(rewriteBody(body, tabs)).toBe('Texte.\n\n```js title="JS"\na();\n```\n');
	});

	it("reprend l'indentation d'un appel placé dans un composant", () => {
		const body = '<Callout type="note">\n    <tabs.example />\n\n    Suite.\n</Callout>';
		expect(rewriteBody(body, tabs)).toBe('<Callout type="note">\n    ```js title="JS"\n    a();\n    ```\n\n    Suite.\n</Callout>');
	});

	it("renomme QuickLinks.QuickLink en QuickLink", () => {
		expect(rewriteBody("<QuickLinks.QuickLink\n  title=\"A\"\n/>", {})).toBe('<QuickLink\n  title="A"\n/>');
	});

	it("échoue si un onglet référencé n'existe pas", () => {
		expect(() => rewriteBody("<tabs.missing />", tabs)).toThrow("missing");
	});
});
