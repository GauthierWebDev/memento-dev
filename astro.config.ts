import { readFile } from "node:fs/promises";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import expressiveCode from "astro-expressive-code";
import { defineConfig, fontProviders } from "astro/config";

// Polices lues depuis node_modules (Fontsource) : aucun appel réseau au build.
const fontsourceProvider = fontProviders.npm({
	remote: false,
	readFile: (path) => readFile(path, "utf-8").catch(() => null),
});

export default defineConfig({
	site: "https://memento-dev.fr",
	// URL identiques au site actuel : /docs/react/hooks, sans slash final.
	trailingSlash: "never",
	build: { format: "file" },
	integrations: [expressiveCode(), mdx(), sitemap()],
	fonts: [
		{
			name: "Bricolage Grotesque",
			cssVariable: "--font-heading",
			provider: fontsourceProvider,
			options: { package: "@fontsource-variable/bricolage-grotesque" },
			weights: ["200 800"],
			subsets: ["latin"],
			fallbacks: ["sans-serif"],
		},
		{
			name: "Atkinson Hyperlegible Next",
			cssVariable: "--font-body",
			provider: fontsourceProvider,
			options: { package: "@fontsource-variable/atkinson-hyperlegible-next" },
			weights: ["200 800"],
			styles: ["normal", "italic"],
			subsets: ["latin"],
			fallbacks: ["sans-serif"],
		},
		{
			name: "Atkinson Hyperlegible Mono",
			cssVariable: "--font-mono",
			provider: fontsourceProvider,
			options: { package: "@fontsource-variable/atkinson-hyperlegible-mono" },
			weights: ["200 800"],
			subsets: ["latin"],
			fallbacks: ["monospace"],
		},
	],
});
