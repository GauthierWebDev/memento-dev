# Déploiement sur le VPS

Le site est 100 % statique : `pnpm build` produit `dist/` (pages, index Pagefind, sitemap, RSS).
Nginx tourne directement sur l'hôte, avec des certificats certbot, et sert `/var/www/memento-dev`.

À chaque push sur `main`, la CI GitHub lance `pnpm verify`, puis le job `deploy` envoie ce même
`dist/` sur le VPS par rsync (utilisateur `deploy`, clé SSH dédiée). Pas de Docker, pas de Node sur le VPS.

La clé de `deploy` est bridée par `rrsync` dans `authorized_keys` : elle ne peut que synchroniser
`/var/www/memento-dev`. Pas de shell, pas de sortie du dossier, pas de tunnel, et `deploy` n'a pas `sudo`.
Si la clé fuitait, le pire possible serait de remplacer le contenu du site.

## Secrets GitHub (environnement `production`)

| Secret            | Contenu                                                               |
| ----------------- | --------------------------------------------------------------------- |
| `VPS_SSH_KEY`     | clé privée `memento-deploy` (voir plus bas)                           |
| `VPS_KNOWN_HOSTS` | lignes `ssh-keyscan` du VPS, empreinte vérifiée à la main             |
| `VPS_HOST`        | nom ou IP du VPS                                                      |
| `VPS_PORT`        | port SSH                                                              |
| `VPS_USER`        | `deploy`                                                              |
| `SANDBOX_SSH_KEY` | clé privée `memento-sandbox-deploy` (voir « Sandbox SQL »), facultatif |

## Migrer la prod depuis la v2 (Vike dans Docker)

Aujourd'hui (VPS Debian, utilisateur `debian`), `/etc/nginx/sites-enabled/memento-dev.fr` fait un
`proxy_pass` vers le conteneur `memento-prod` (Vike, `bun run preview`, port 3000), mis à jour par
l'ancien workflow Gitea. La bascule consiste à remplacer ce `proxy_pass` par un `root`.
Le conteneur reste allumé jusqu'à la fin : le retour arrière est un simple rechargement de nginx.

`www.memento-dev.fr` ne passe pas par le VPS : il pointe vers la redirection web de l'hébergeur DNS
(84.16.66.164, certificat `*.memento-dev.fr`), qui renvoie déjà vers `https://memento-dev.fr`. Rien à faire pour lui.

### 1. Sauvegarder la config actuelle (sur le VPS)

```sh
readlink -f /etc/nginx/sites-enabled/memento-dev.fr   # vrai fichier, noté <SITE> ensuite
sudo cp -L /etc/nginx/sites-enabled/memento-dev.fr ~/memento-dev.fr.v2.bak
```

La copie va dans le dossier personnel : une sauvegarde laissée dans `sites-enabled/` serait chargée par nginx.

### 2. Créer la clé (sur ta machine)

```sh
ssh-keygen -t ed25519 -N "" -C memento-dev-deploy -f ~/.ssh/memento-deploy
cat ~/.ssh/memento-deploy.pub   # à copier pour l'étape 3
```

### 3. Créer l'utilisateur de déploiement (sur le VPS)

```sh
sudo apt install rsync python3   # rrsync (fourni par rsync) est un script Python
command -v rrsync                # doit afficher /usr/bin/rrsync

# Sans mot de passe : connexion par clé uniquement.
sudo adduser --disabled-password --gecos "" deploy
sudo mkdir -p /var/www/memento-dev
sudo chown deploy:deploy /var/www/memento-dev

# La clé ne peut lancer que rrsync, enfermé dans /var/www/memento-dev ;
# « restrict » coupe aussi le terminal et les redirections de ports.
PUBKEY='ssh-ed25519 AAAA… memento-dev-deploy'   # contenu de memento-deploy.pub
sudo install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
echo "command=\"rrsync /var/www/memento-dev\",restrict $PUBKEY" | sudo tee /home/deploy/.ssh/authorized_keys >/dev/null
sudo chown deploy:deploy /home/deploy/.ssh/authorized_keys
sudo chmod 600 /home/deploy/.ssh/authorized_keys
```

Si `/etc/ssh/sshd_config` contient `AllowUsers` ou `AllowGroups`, y ajouter `deploy`
puis `sudo systemctl reload ssh`.

Test depuis ta machine :

```sh
rsync -e "ssh -i ~/.ssh/memento-deploy -p <PORT>" deploy@<VPS>:./   # liste le dossier (vide) : OK
ssh -i ~/.ssh/memento-deploy -p <PORT> deploy@<VPS> id               # doit être refusé par rrsync
```

Avec `rrsync`, le chemin côté VPS est relatif au dossier autorisé : toujours `deploy@<VPS>:./`,
un chemin absolu est refusé.

### 4. Enregistrer les secrets GitHub (sur ta machine)

Empreinte du serveur : `ssh-keyscan -p <PORT> <VPS>`, à comparer avec
`ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub` lancé sur le VPS (même `SHA256:…` que
`ssh-keyscan -p <PORT> <VPS> | ssh-keygen -lf -`). Puis :

```sh
gh secret set VPS_SSH_KEY --env production < ~/.ssh/memento-deploy
ssh-keyscan -p <PORT> <VPS> | gh secret set VPS_KNOWN_HOSTS --env production
gh secret set VPS_HOST --env production --body "<VPS>"
gh secret set VPS_PORT --env production --body "<PORT>"
gh secret set VPS_USER --env production --body "deploy"
```

### 5. Premier envoi de `dist/`

Dans GitHub, onglet Actions → CI → *Run workflow* sur `main` (ou `gh workflow run CI --ref main`).
Le site reste servi par le conteneur pendant ce temps : rien ne change pour les visiteurs.
Vérifier sur le VPS : `ls /var/www/memento-dev` doit lister `index.html`, `_astro/`, `pagefind/`…

### 6. Installer les règles et basculer nginx (sur le VPS)

Copier `deploy/nginx/memento-dev.rules.conf` dans `/etc/nginx/sites-available/`
(par `scp`, ou `curl -o` depuis le dépôt GitHub).

Puis `sudo nano <SITE>` : seul le premier bloc `server` (443) change, le bloc `listen 80` de certbot reste tel quel.
Le bloc 443 devient :

```nginx
server {
    server_name memento-dev.fr;

    root /var/www/memento-dev;
    include /etc/nginx/sites-available/memento-dev.rules.conf;

    # gzip, gzip_comp_level et gzip_types sont dans les règles : les laisser ici ferait
    # échouer nginx -t (« directive is duplicate »). On garde seulement l'en-tête Vary.
    gzip_vary on;

    http2 on;

    add_header Strict-Transport-Security "max-age=31536000" always;
    # Annonce HTTP/3 au navigateur, qui l'utilisera dès la requête suivante.
    add_header Alt-Svc 'h3=":443"; ma=86400' always;

    listen 443 quic reuseport;
    listen [::]:443 quic reuseport;
    listen [::]:443 ssl; # managed by Certbot
    listen 443 ssl; # managed by Certbot
    ssl_certificate /etc/letsencrypt/live/memento-dev.fr/fullchain.pem; # managed by Certbot
    ssl_certificate_key /etc/letsencrypt/live/memento-dev.fr/privkey.pem; # managed by Certbot
    include /etc/letsencrypt/options-ssl-nginx.conf; # managed by Certbot
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem; # managed by Certbot
}
```

Supprimés : les `gzip*` restants, les `proxy_set_header`, `client_max_body_size` et le `location /` du proxy.
HSTS est sans `includeSubDomains` : les autres sous-domaines ne sont pas servis par ce VPS.

HTTP/2 et HTTP/3 demandent nginx ≥ 1.25.1 compilé avec `http_v3_module`
(`sudo nginx -V 2>&1 | grep -oE "http_v[23]_module"` ; Debian 13 : 1.26.3, les deux modules).
`reuseport` ne peut apparaître qu'une fois par adresse et port sur tout le serveur.
HTTP/3 passe en UDP : ouvrir le port, aussi dans le pare-feu réseau OVH s'il est activé.

```sh
sudo ufw allow 443/udp comment 'HTTP/3'
sudo nginx -t && sudo systemctl reload nginx
```

### 7. Vérifier (depuis ta machine)

```sh
curl -sI https://memento-dev.fr | head -1                      # 200
curl -sI https://memento-dev.fr/docs/react/hooks/ | grep -i location   # /docs/react/hooks
curl -sI https://memento-dev.fr/page-inexistante | head -1     # 404
curl -sI https://www.memento-dev.fr | grep -i location         # https://memento-dev.fr (inchangé)
curl -sI https://memento-dev.fr | grep -i strict               # HSTS présent
curl -sI --http2 https://memento-dev.fr -o /dev/null -w "%{http_version}\n"   # 2
curl -sI https://memento-dev.fr | grep -i alt-svc              # h3=":443"
curl -sI http://memento-dev.fr | grep -i location              # https://memento-dev.fr/
```

HTTP/3 : DevTools → Réseau → colonne « Protocole », recharger deux fois : `h3`
(le premier chargement passe en `h2`, `Alt-Svc` fait basculer les suivants).

Puis un tour dans le navigateur : recherche (Ctrl K), thème, favoris, bannière de consentement.

**Retour arrière** si quelque chose cloche :

```sh
sudo cp ~/memento-dev.fr.v2.bak <SITE>
sudo nginx -t && sudo systemctl reload nginx
```

### 8. Ranger la v2 (quelques jours plus tard)

```sh
cd <ancien dossier du clone> && docker compose -f compose.prod.yml down --rmi local
```

Supprimer ensuite l'ancien clone, ainsi que le runner et les secrets Gitea s'ils ne servent plus.
Le port 3000 n'est pas joignable depuis l'extérieur : rien à fermer dans le pare-feu.

## Sandbox SQL (`sandbox.memento-dev.fr`)

La sandbox (`sandbox/`) tourne à côté du site : une API Node et deux moteurs, PostgreSQL et MariaDB,
dans Docker Compose. Les moteurs n'ont ni port publié ni accès sortant ; leurs données vivent en mémoire.
L'API n'écoute que sur `127.0.0.1:3100`, derrière le nginx de l'hôte.

À chaque push sur `main` qui touche `sandbox/`, la CI publie l'image `ghcr.io/gauthierwebdev/memento-sandbox`
puis déclenche la mise à jour par une clé SSH qui ne peut faire que ça (`memento-sandbox-deploy`).
Tant que le secret `SANDBOX_SSH_KEY` n'existe pas, la CI publie l'image et s'arrête là.

### 1. Prérequis (sur le VPS)

```sh
free -h && nproc && df -h /   # la pile peut monter à ~1,8 Go (768 Mo par moteur, 256 Mo pour l'API)
docker compose version        # 2.20 ou plus (redémarrage de l'API quand un moteur redémarre)
```

### 2. DNS et image

- Chez l'hébergeur DNS : un enregistrement `A` `sandbox` → `179.237.98.241` (et `AAAA` si le VPS a une IPv6).
  Vérifier avec `dig +short sandbox.memento-dev.fr`.
- Après le premier passage de la CI sur `main` : GitHub → *Packages* → `memento-sandbox` → *Package settings*
  → *Change visibility* → **Public**. Le VPS la récupère alors sans identifiant.

### 3. Installer la pile (sur le VPS)

Depuis ta machine, à la racine du dépôt :

```sh
scp -P 614 sandbox/compose.yaml deploy/sandbox/memento-sandbox-deploy Perso:/tmp/
```

Puis sur le VPS :

```sh
sudo install -d -m 750 /opt/memento-sandbox
sudo install -m 644 /tmp/compose.yaml /opt/memento-sandbox/compose.yaml
sudo install -m 755 -o root -g root /tmp/memento-sandbox-deploy /usr/local/sbin/memento-sandbox-deploy
rm /tmp/compose.yaml /tmp/memento-sandbox-deploy

# Mots de passe d'administration des moteurs, générés une fois, lisibles par root seulement.
sudo sh -c 'umask 077; printf "POSTGRES_ADMIN_PASSWORD=%s\nMARIADB_ADMIN_PASSWORD=%s\n" "$(openssl rand -hex 32)" "$(openssl rand -hex 32)" > /opt/memento-sandbox/.env'

sudo /usr/local/sbin/memento-sandbox-deploy   # « Sandbox SQL à jour. »
curl -s http://127.0.0.1:3100/api/health       # {"ok":true}
```

### 4. Clé de déploiement de la sandbox

Sur ta machine :

```sh
ssh-keygen -t ed25519 -N "" -C memento-sandbox-deploy -f ~/.ssh/memento-sandbox-deploy
cat ~/.ssh/memento-sandbox-deploy.pub   # à copier pour l'étape suivante
```

Sur le VPS :

```sh
sudo adduser --disabled-password --gecos "" sandbox-deploy
# Le "" final interdit tout argument : seule la commande exacte est autorisée.
echo 'sandbox-deploy ALL=(root) NOPASSWD: /usr/local/sbin/memento-sandbox-deploy ""' | sudo tee /etc/sudoers.d/memento-sandbox >/dev/null
sudo chmod 440 /etc/sudoers.d/memento-sandbox && sudo visudo -c

PUBKEY='ssh-ed25519 AAAA… memento-sandbox-deploy'   # contenu de memento-sandbox-deploy.pub
sudo install -d -m 700 -o sandbox-deploy -g sandbox-deploy /home/sandbox-deploy/.ssh
echo "command=\"sudo -n /usr/local/sbin/memento-sandbox-deploy\",restrict $PUBKEY" | sudo tee /home/sandbox-deploy/.ssh/authorized_keys >/dev/null
sudo chown sandbox-deploy:sandbox-deploy /home/sandbox-deploy/.ssh/authorized_keys
sudo chmod 600 /home/sandbox-deploy/.ssh/authorized_keys
```

Si `/etc/ssh/sshd_config` contient `AllowUsers` ou `AllowGroups`, y ajouter `sandbox-deploy`.
Test depuis ta machine, puis secret GitHub :

```sh
ssh -i ~/.ssh/memento-sandbox-deploy -p 614 sandbox-deploy@179.237.98.241   # « Sandbox SQL à jour. »
gh secret set SANDBOX_SSH_KEY --env production < ~/.ssh/memento-sandbox-deploy
```

### 5. nginx et certificat (sur le VPS)

```sh
# Depuis ta machine : scp -P 614 deploy/nginx/sandbox.memento-dev.fr.conf Perso:/tmp/
sudo install -m 644 /tmp/sandbox.memento-dev.fr.conf /etc/nginx/sites-available/
sudo ln -s /etc/nginx/sites-available/sandbox.memento-dev.fr.conf /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d sandbox.memento-dev.fr --redirect
```

Puis `sudo nano /etc/nginx/sites-available/sandbox.memento-dev.fr.conf`, pour obtenir le fichier complet suivant
(HTTP/2, HTTP/3 et HSTS ajoutés au bloc 443 de certbot ; `quic` sans `reuseport`, déjà porté par memento-dev.fr) :

```nginx
# Sandbox SQL (sandbox.memento-dev.fr) : nginx de l'hôte devant l'API, publiée sur 127.0.0.1:3100.
limit_req_zone $binary_remote_addr zone=memento_sandbox:10m rate=10r/s;

server {
    server_name sandbox.memento-dev.fr;

    client_max_body_size 64k;

    http2 on;

    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header Alt-Svc 'h3=":443"; ma=86400' always;

    location / {
        limit_req zone=memento_sandbox burst=20 nodelay;
        limit_req_status 429;

        proxy_pass http://127.0.0.1:3100;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 120s;
    }

    listen 443 quic;
    listen [::]:443 quic;
    listen [::]:443 ssl; # managed by Certbot
    listen 443 ssl; # managed by Certbot
    ssl_certificate /etc/letsencrypt/live/sandbox.memento-dev.fr/fullchain.pem; # managed by Certbot
    ssl_certificate_key /etc/letsencrypt/live/sandbox.memento-dev.fr/privkey.pem; # managed by Certbot
    include /etc/letsencrypt/options-ssl-nginx.conf; # managed by Certbot
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem; # managed by Certbot
}
server {
    if ($host = sandbox.memento-dev.fr) {
        return 301 https://$host$request_uri;
    } # managed by Certbot

    listen 80;
    listen [::]:80;
    server_name sandbox.memento-dev.fr;
    return 404; # managed by Certbot
}
```

```sh
sudo nginx -t && sudo systemctl reload nginx
```

### 6. Vérifier (depuis ta machine)

```sh
curl -s https://sandbox.memento-dev.fr/api/health          # {"ok":true}
curl -sI https://sandbox.memento-dev.fr | grep -i frame    # frame-ancestors 'self' https://memento-dev.fr
curl -s -X POST https://sandbox.memento-dev.fr/api/run -H 'content-type: application/json' \
  -d '{"dialect":"mariadb","script":"SELECT COUNT(*) FROM customer"}'   # "rows":[["24"]]
```

### Entretien

- `sandbox/compose.yaml` modifié : le recopier dans `/opt/memento-sandbox/` (étape 3), puis `sudo /usr/local/sbin/memento-sandbox-deploy`.
- Redémarrer la pile remet toutes les bases à zéro (données en mémoire) : c'est voulu.
- Logs : `cd /opt/memento-sandbox && sudo docker compose logs --tail 100 api`.

## Première installation sur un VPS neuf

Pas pour la migration ci-dessus : ce fichier ne contient que le bloc HTTP, et certbot n'y ajoute HTTPS qu'à l'étape 2.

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
3. Dans le bloc `listen 443` créé par certbot, ajouter une origine unique (www vers le domaine nu) :
   ```nginx
   if ($host = www.memento-dev.fr) { return 301 https://memento-dev.fr$request_uri; }
   ```
   ainsi que HSTS, HTTP/2 et HTTP/3 comme à l'étape 6 de la migration, puis `sudo nginx -t && sudo systemctl reload nginx`.
4. Suivre les étapes 2 à 5 de la migration (clé, utilisateur `deploy`, secrets, premier envoi).

## Mise en ligne manuelle (dépannage)

```sh
pnpm install --frozen-lockfile
pnpm build
rsync -rlz --checksum --delete-delay --delay-updates -e "ssh -i ~/.ssh/memento-deploy -p <PORT>" dist/ deploy@<VPS>:./
```

Le build doit disposer de tout l'historique git (`git clone` complet, ou `fetch-depth: 0` en CI) :
les dates de mise à jour des documentations en dépendent.

Si `memento-dev.rules.conf` change, le recopier à la main sur le VPS puis recharger nginx :
le job `deploy` n'envoie que `dist/`.

## Vérifier les règles nginx en local

`pnpm test:nginx` lance les règles de `memento-dev.rules.conf` dans un conteneur nginx contre `dist/`
(anciennes URL, redirections 301, 404, cache, en-têtes). Docker est nécessaire.
