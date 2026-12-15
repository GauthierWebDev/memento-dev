import { expect, test } from "@playwright/test";

// URL de l'ancien site (routes de la branche main au moment de la migration) : elles doivent toutes rester servies.
// /docs/javascript/evenements (ébauche non publiée) est redirigée en 301 par nginx, voir deploy/nginx.conf.
const LEGACY_URLS = [
	"/",
	"/certifications",
	"/certifications/dwwm",
	"/certifications/dwwm/at1",
	"/certifications/dwwm/at1/cp1",
	"/certifications/dwwm/at1/cp2",
	"/certifications/dwwm/at1/cp3",
	"/certifications/dwwm/at1/cp4",
	"/certifications/dwwm/at2",
	"/certifications/dwwm/at2/cp5",
	"/certifications/dwwm/at2/cp6",
	"/certifications/dwwm/at2/cp7",
	"/certifications/dwwm/at2/cp8",
	"/communaute/influenceurs",
	"/communaute/partages",
	"/docs",
	"/docs/html",
	"/docs/html/attributs",
	"/docs/html/balise-head",
	"/docs/html/balises-de-base",
	"/docs/html/formulaires",
	"/docs/javascript",
	"/docs/javascript/dom",
	"/docs/javascript/fonctions-et-portee",
	"/docs/javascript/instructions",
	"/docs/javascript/syntaxe",
	"/docs/javascript/types",
	"/docs/merise",
	"/docs/merise/dictionnaire-de-donnees",
	"/docs/merise/mcd",
	"/docs/merise/mld",
	"/docs/merise/mpd",
	"/docs/react",
	"/docs/react/hooks",
	"/docs/react/initialisation",
	"/docs/react/jsx",
	"/docs/react/premier-composant",
	"/docs/react/state-et-cycle-de-vie",
	"/docs/react/use-context",
	"/docs/react/use-reducer",
	"/mentions-legales",
	"/politique-de-confidentialite",
];

for (const url of LEGACY_URLS) {
	test(`l'ancienne URL ${url} est toujours servie`, async ({ request }) => {
		const response = await request.get(url, { maxRedirects: 0 });
		expect(response.status()).toBe(200);
	});
}
