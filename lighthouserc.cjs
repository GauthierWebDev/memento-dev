// Lighthouse CI : chaque catégorie doit dépasser 95 sur un échantillon de chaque type de page.
module.exports = {
	ci: {
		collect: {
			staticDistDir: "./dist",
			url: [
				"http://localhost/index.html",
				"http://localhost/docs/react/hooks.html",
				"http://localhost/docs/merise/mcd.html",
				"http://localhost/docs.html",
				"http://localhost/domaines/front-end.html",
				"http://localhost/certifications/dwwm/at1/cp4.html",
			],
			numberOfRuns: 1,
			settings: { chromeFlags: "--headless=new --no-sandbox" },
		},
		assert: {
			assertions: {
				"categories:performance": ["error", { minScore: 0.95 }],
				"categories:accessibility": ["error", { minScore: 0.95 }],
				"categories:best-practices": ["error", { minScore: 0.95 }],
				"categories:seo": ["error", { minScore: 0.95 }],
			},
		},
		upload: { target: "filesystem", outputDir: ".lighthouseci/reports" },
	},
};
