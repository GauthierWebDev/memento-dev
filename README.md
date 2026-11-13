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
design/            Sources du design system (tokens.json, fichiers de conception)
src/
├─ build/          Outillage de build (plugins Vite, génération du thème)
├─ modules/        Domaines métier, en architecture hexagonale
├─ pages/          Couche Vike : routes, layouts, hooks de données
├─ server/         Application Hono
└─ ui/             Composants et thème du design system
tests/e2e/         Audit d'accessibilité et de validité HTML
```

## Design system

Les couleurs, typographies, espacements, rayons et gabarits viennent de `design/tokens.json`. Le plugin `memento:design-tokens` les transforme en thème Tailwind (`src/ui/theme/tokens.generated.css`, non versionné) à chaque build et à chaque modification en développement.

Seuls les tokens du design system existent comme utilitaires : `bg-surface`, `text-ink-muted`, `text-body`, `p-5` (24 px, soit `space-5`), `w-sidebar`, `rounded-md`, `shadow-pop`… Le thème sombre est appliqué par défaut, le thème clair suit `prefers-color-scheme`, et l'attribut `data-theme` sur `<html>` force l'un ou l'autre.

Un test vérifie, dans chaque thème, le contraste de tous les couples texte/fond prévus par le design system (RGAA 3.2 et 3.3).
