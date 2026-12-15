# Déploiement sur le VPS

Le site est 100 % statique : `pnpm build` produit `dist/` (pages, index Pagefind, sitemap, RSS).
Nginx tourne directement sur l'hôte, avec des certificats certbot.

## Première installation

1. Copier les deux fichiers de configuration :
   ```sh
   sudo cp deploy/nginx/memento-dev.conf deploy/nginx/memento-dev.rules.conf /etc/nginx/sites-available/
   sudo ln -s /etc/nginx/sites-available/memento-dev.conf /etc/nginx/sites-enabled/
   ```
2. Obtenir les certificats : `sudo certbot --nginx -d memento-dev.fr -d www.memento-dev.fr`.
3. Vérifier puis recharger : `sudo nginx -t && sudo systemctl reload nginx`.

`http2 on;` demande nginx 1.25.1 ou plus récent. Sur une version plus ancienne, remplacer par `listen 443 ssl http2;`.

## Mise en ligne d'une version

```sh
pnpm install --frozen-lockfile
pnpm build
rsync -a --delete dist/ utilisateur@vps:/var/www/memento-dev/
```

Le build doit disposer de tout l'historique git (`git clone` complet, ou `fetch-depth: 0` en CI) :
les dates de mise à jour des documentations en dépendent.

## Vérifier les règles nginx en local

`pnpm test:nginx` lance les règles de `memento-dev.rules.conf` dans un conteneur nginx contre `dist/`
(anciennes URL, redirections 301, 404, cache, en-têtes). Docker est nécessaire.
