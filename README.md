# Memento Dev

Synthèses et documentations pour développeurs web, en français : [memento-dev.fr](https://memento-dev.fr).

Contenu sous licence [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.fr), code sous licence MIT.

## Développer

Node.js 24 et pnpm sont nécessaires.

```sh
pnpm install
pnpm dev          # serveur de développement (la recherche n'y fonctionne qu'après un build)
pnpm build        # site statique dans dist/, puis index de recherche Pagefind
pnpm preview      # sert dist/
pnpm verify       # toute la CI : types, tests unitaires, build, e2e, dev, nginx, Lighthouse
```

`pnpm test:nginx` demande Docker. Le déploiement est décrit dans [deploy/README.md](deploy/README.md).

## Écrire une documentation

Une documentation est un fichier MDX dans `content/docs/<techno>/`. L'introduction d'une techno est `index.mdx` et vit à `/docs/<techno>`.

```mdx
---
title: Les hooks de React
description: Une phrase qui résume la documentation.
techno: react            # identifiant déclaré dans content/technos.yaml
order: 6                 # position dans la série
sidebarLabel: Hooks      # optionnel : libellé court dans la navigation
series: react-avance     # optionnel : la techno sert de série par défaut
domains: [conception]    # optionnel : redéfinit les domaines de la techno
status: published        # ou draft (visible uniquement en développement)
tags: [React, Hooks]
createdAt: 2025-04-11
---
```

La date de mise à jour vient du dernier commit git du fichier. Le temps de lecture et tous les compteurs du site sont calculés.

Composants disponibles sans import : `Callout` (`type` : `note`, `info`, `warning`, `question`, `tip`), `Tabs` et `Tab` (`label`), `QuickLinks` et `QuickLink`, `Image`.
Les blocs de code utilisent [Expressive Code](https://expressive-code.com) : `title="fichier.js"`, `showLineNumbers`, `{2-4}` pour surligner des lignes.

## Organisation

- `content/` : documentations, certifications, pages et données (domaines, technos, communauté).
- `src/content.config.ts` : schémas des collections.
- `src/domain/` : règles métier sans dépendance à Astro (compteurs, séries, dates, SEO, favoris), testées avec Vitest.
- `src/lib/` : lecture des collections et de l'historique git.
- `src/components/`, `src/pages/` : interface et routes Astro.
- `e2e/` : tests Playwright, dont l'audit d'accessibilité de toutes les pages.
