# Déploiement sur le VPS

Le site est 100 % statique : `pnpm build` produit `dist/` (pages, index Pagefind, sitemap, RSS).
Nginx tourne directement sur l'hôte, avec des certificats certbot.

## Première installation

1. Copier les deux fichiers de configuration et activer le site :
   ```sh
   sudo cp deploy/nginx/memento-dev.conf deploy/nginx/memento-dev.rules.conf /etc/nginx/sites-available/
   sudo ln -s /etc/nginx/sites-available/memento-dev.conf /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   ```
2. Obtenir les certificats ; certbot ajoute le bloc HTTPS et la redirection depuis HTTP :
   ```sh
   sudo certbot --nginx -d memento-dev.fr -d www.memento-dev.fr --redirect
   ```
3. Dans le bloc `listen 443` créé par certbot, ajouter une origine unique (www vers le domaine nu) et HSTS :
   ```nginx
   if ($host = www.memento-dev.fr) { return 301 https://memento-dev.fr$request_uri; }
   add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
   ```
   puis `sudo nginx -t && sudo systemctl reload nginx`.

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
