import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { latestDocs } from "../domain/catalog";
import { getCatalog } from "../lib/catalog";
import { SITE_NAME } from "../site";

const FEED_SIZE = 20;

export async function GET(context: APIContext) {
	const { docs, technos } = await getCatalog();
	return rss({
		title: `${SITE_NAME} : dernières documentations`,
		description: "Synthèses et ressources pour développeurs, en français.",
		site: context.site ?? "https://memento-dev.fr",
		customData: "<language>fr-FR</language>",
		items: latestDocs(docs, FEED_SIZE).map((doc) => ({
			title: doc.title,
			description: doc.description,
			link: doc.url,
			pubDate: doc.updatedAt,
			categories: [technos.find((techno) => techno.id === doc.techno)?.title ?? doc.techno, ...doc.tags],
		})),
	});
}
