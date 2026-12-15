import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import expressiveCode from "astro-expressive-code";
import { defineConfig, fontProviders } from "astro/config";

type FontStyle = "normal" | "italic";

// Fichiers woff2 Fontsource (sous-ensemble latin, qui couvre le français) servis par Astro : aucun appel réseau.
function fontsourceVariable(slug: string, styles: FontStyle[] = ["normal"]) {
	return {
		provider: fontProviders.local(),
		options: {
			variants: styles.map((style) => ({
				src: [`./node_modules/@fontsource-variable/${slug}/files/${slug}-latin-wght-${style}.woff2`],
				weight: "200 800",
				style,
			})),
		},
	} as const;
}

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
