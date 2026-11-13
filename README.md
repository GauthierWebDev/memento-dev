# Memento Dev

> Souviens-toi que tu développeras.

Synthèses et ressources open-source sur le développement informatique.

## Stack

- [Vike](https://vike.dev) + [SolidJS](https://www.solidjs.com) (SSR), serveur [Hono](https://hono.dev) déclaré dans `+server.ts`
- [Tailwind CSS v4](https://tailwindcss.com), thème généré depuis le design system (`design/tokens.json`)
- [Vitest](https://vitest.dev) (unitaires et composants), [Playwright](https://playwright.dev) + axe-core + html-validate (audit RGAA)
- [Biome](https://biomejs.dev) pour le lint et le formatage
- pnpm, Node.js 24

## Commandes

| Commande                      | Rôle                                                     |
| ----------------------------- | -------------------------------------------------------- |
| `pnpm dev`                    | Serveur de développement                                 |
| `pnpm build`                  | Build de production                                      |
| `pnpm start`                  | Lance le serveur de production (`dist/server/index.mjs`) |
| `pnpm lint` / `pnpm lint:fix` | Vérifie / corrige lint et formatage                      |
| `pnpm typecheck`              | Vérification TypeScript                                  |
| `pnpm test`                   | Tests unitaires et de composants                         |
| `pnpm test:e2e`               | Audit RGAA de bout en bout (thèmes sombre et clair)      |
| `pnpm verify`                 | Toutes les vérifications de la CI, en local              |

## Organisation

```
content/           Documents MDX (un dossier par page) et navigation.json
design/            Sources du design system (tokens.json, fichiers de conception)
public/            Polices, images de partage
src/
├─ build/          Outillage de build (plugins Vite, génération du thème)
├─ modules/        Domaines métier, en architecture hexagonale (content, seo)
├─ pages/          Couche Vike : routes, layouts, hooks de données
├─ server/         Application Hono
└─ ui/             Composants et thème du design system
tests/e2e/         Tests de bout en bout, audit RGAA et documents de test (fixtures)
```

## Écrire du contenu

Chaque page est un fichier `content/<chemin>/index.mdx` : `content/docs/react/hooks/index.mdx` est servi à `/docs/react/hooks`. Les images et composants propres à une page se rangent dans son dossier.

```mdx
---
title: Les hooks de React
description: Une à deux phrases, reprises par les moteurs de recherche.
tags: [React, Frontend]
updatedAt: 2026-11-13 # facultatif, date de dernière mise à jour
image: /opengraph/react.png # facultatif, image de partage 1200 × 630
---

## Première section

![Texte alternatif](./schema.png)
```

- Les titres `##` et `###` alimentent le sommaire ; les emoji restent dans le texte mais disparaissent de l'interface.
- Les images locales (`./…`) sont redimensionnées (380, 760, 1520 px) et converties en WebP au build.
- Blocs de code : ` ```tsx title="App.tsx" {2} ` (nom de fichier, ligne surlignée) ; un langage inconnu fait échouer le build.
- Composants disponibles sans import : `<Callout type="note|tip|warning|question|danger" title="…" collapsible>` (pour une `question`, le titre porte la question et le corps la réponse, repliée derrière « Voir la réponse »), `<CodeTabs label="…">`, `<Remember>`, `<Steps>`.
- `content/navigation.json` décrit la navigation : un lien vers une page inexistante fait échouer le build.

## Design system

Les couleurs, typographies, espacements, rayons et gabarits viennent de `design/tokens.json`. Le plugin `memento:design-tokens` les transforme en thème Tailwind (`src/ui/theme/tokens.generated.css`, non versionné) à chaque build et à chaque modification en développement.

Seuls les tokens du design system existent comme utilitaires : `bg-surface`, `text-ink-muted`, `text-body`, `p-5` (24 px, soit `space-5`), `w-sidebar`, `rounded-md`, `shadow-pop`… Le thème sombre est appliqué par défaut, le thème clair suit `prefers-color-scheme`, et l'attribut `data-theme` sur `<html>` force l'un ou l'autre.

Un test vérifie, dans chaque thème, le contraste de tous les couples texte/fond prévus par le design system (RGAA 3.2 et 3.3).

## Déploiement

La CI (`.gitea/workflows/ci.yaml`) lance lint, types, tests et audit RGAA sur `main`, `dev` et les pull requests. Sur `main`, si tout passe, le job `deploy` se connecte au VPS en SSH, récupère `main` et reconstruit le conteneur :

```bash
docker compose -f compose.prod.yml up -d --build --remove-orphans
```

- L'image (`Dockerfile`) sert les pages pré-rendues, les assets et l'application SSR avec Node.js 24, sous l'utilisateur `node`.
- Le port publié sur l'hôte vient de `PORT` dans le `.env` du VPS ; le conteneur écoute sur 3000.
- Les assets versionnés sont mis en cache un an, les pages sont revalidées à chaque visite (ETag) ; chaque réponse porte des en-têtes de sécurité.
- Les pages HTML portent une Content-Security-Policy : leurs scripts inline sont autorisés par empreinte SHA-256, calculée à partir de chaque page servie. Un script inline ajouté au `<head>` est donc couvert sans configuration.
- Le bundle serveur embarque ses dépendances : l'image ne contient pas de `node_modules`.
- Secrets Gitea attendus : `SSH_PRIVATE_KEY`, `VPS_USER`, `VPS_HOST`, `VPS_PORT`, `VPS_PATH`.
- Mesure d'audience : Umami, configuré par `VITE_UMAMI_SCRIPT_URL` et `VITE_UMAMI_WEBSITE_ID` (`.env.production`).
