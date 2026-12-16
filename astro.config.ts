import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { pluginLineNumbers } from "@expressive-code/plugin-line-numbers";
import expressiveCode from "astro-expressive-code";
import { defineConfig, fontProviders } from "astro/config";

type FontStyle = "normal" | "italic";

// Fichiers woff2 Fontsource (sous-ensemble latin, qui couvre le français) servis par Astro : aucun appel réseau.
function fontsourceVariable(slug: string, styles: [FontStyle, ...FontStyle[]] = ["normal"]) {
	const variant = (style: FontStyle) => ({
		src: [`./node_modules/@fontsource-variable/${slug}/files/${slug}-latin-wght-${style}.woff2`] as [string],
		weight: "200 800",
		style,
	});
	const [first, ...others] = styles;
	return {
		provider: fontProviders.local(),
		options: { variants: [variant(first), ...others.map(variant)] as [ReturnType<typeof variant>, ...ReturnType<typeof variant>[]] },
	};
}

export default defineConfig({
	site: "https://memento-dev.fr",
	// URL identiques au site actuel : /docs/react/hooks, sans slash final.
	trailingSlash: "never",
	build: { format: "file" },
	// Texte rendu tel qu'écrit : pas de guillemets ni d'apostrophes typographiques ajoutés.
	markdown: { smartypants: false },
	integrations: [
		expressiveCode({
			themes: ["github-dark-default", "github-light-default"],
			// Le thème suit l'attribut data-theme posé par le sélecteur de thème, pas la préférence système.
			themeCssSelector: (theme) => `[data-theme="${theme.type}"]`,
			useDarkModeMediaQuery: false,
			plugins: [pluginLineNumbers()],
			// Le contenu utilise « pseudocode » pour des algorithmes en français : affiché en texte brut.
			shiki: { langAlias: { pseudocode: "txt" } },
			defaultProps: { showLineNumbers: false },
			styleOverrides: {
				codeFontFamily: "var(--font-mono)",
				uiFontFamily: "var(--font-body)",
				borderRadius: "var(--radius-md)",
				lineNumbers: { foreground: "var(--color-text-muted)" },
			},
		}),
		mdx(),
		// Les favoris sont propres à chaque navigateur : rien à indexer.
		sitemap({ filter: (page) => !page.endsWith("/favoris") }),
	],
	fonts: [
		{
			name: "Bricolage Grotesque",
			cssVariable: "--font-heading",
			...fontsourceVariable("bricolage-grotesque"),
			fallbacks: ["sans-serif"],
		},
		{
			name: "Atkinson Hyperlegible Next",
			cssVariable: "--font-body",
			...fontsourceVariable("atkinson-hyperlegible-next", ["normal", "italic"]),
			fallbacks: ["sans-serif"],
		},
		{
			name: "Atkinson Hyperlegible Mono",
			cssVariable: "--font-mono",
			...fontsourceVariable("atkinson-hyperlegible-mono"),
			fallbacks: ["monospace"],
		},
	],
});
