# EnchèreLive

Site d'enchères en direct (WebSocket et SSE). Projet Web Temps Réel, ESGI 2026-2027.

**Site en ligne :** https://enchere-live.belgiumcentral.cloudapp.azure.com

**Présentation :** [3 slides en PDF](docs/presentation.pdf)

## Membres du groupe

| Prénom | NOM | Classe |
|---|---|---|
| Chaimaa | FARIS | 5IWB |
| Farid | GOUIRAH | 5IWB |

## Technologies

- **Front :** Vue 3, Vite, Vue Router, Tailwind CSS
- **Back :** Node.js, Express
- **Base de données :** PostgreSQL, Prisma
- **Lancement :** Docker Compose, Nginx, Caddy (HTTPS du site déployé)

## Lancer le projet

Il faut seulement Docker.

1. Cloner le projet :

   ```bash
   git clone https://github.com/chailafarah/enchere-live.git
   cd enchere-live
   ```

2. Créer le fichier `.env` :

   ```bash
   cp .env.example .env
   ```

3. Lancer :

   ```bash
   docker compose up --build -d
   ```

   Les tables sont créées automatiquement au démarrage.

4. Charger les fixtures :

   ```bash
   docker compose exec back npm run seed
   ```

5. Ouvrir http://localhost:8080

Pour arrêter : `docker compose down`

## Fixtures et comptes de test

La commande `docker compose exec back npm run seed` vide la base puis la remplit avec des données de test. On peut la relancer à tout moment, par exemple avant une démo, pour remettre les ventes à zéro.

| Rôle | Email | Mot de passe |
|---|---|---|
| Admin (commissaire-priseur) | `admin@enchere.test` | `Admin123!` |
| User (enchérisseur) | `chaimaa@enchere.test` | `User123!` |
| User (enchérisseur) | `farid@enchere.test` | `User123!` |

On peut aussi créer un compte enchérisseur sur la page `/inscription`. Il est supprimé si on relance les fixtures.

Les fixtures contiennent aussi :

- 4 lots : 2 en vente pendant 10 et 15 minutes, 1 prévu dans une heure, 1 terminé
- des offres, des messages de chat, 2 actualités et 2 notifications pour Chaimaa

## Variables du `.env`

| Variable | Rôle | Valeur en local |
|---|---|---|
| `WEB_PORT` | Port du site sur votre machine | `8080` |
| `POSTGRES_USER` | Utilisateur de la base | `enchere` |
| `POSTGRES_PASSWORD` | Mot de passe de la base | `enchere` |
| `POSTGRES_DB` | Nom de la base | `enchere_live` |
| `DB_PORT` | Port de la base sur votre machine, pour Prisma en développement | `5433` |
| `DATABASE_URL` | Adresse de la base pour Prisma en développement, hors Docker | `postgresql://enchere:enchere@localhost:5433/enchere_live` |
| `JWT_SECRET` | Clé qui signe le jeton de connexion. Mettre une longue valeur aléatoire en production | `secret-de-developpement-a-changer` |
| `COOKIE_SECURE` | `true` pour n'envoyer le cookie de connexion qu'en HTTPS, sur le site déployé | `false` |
| `COMPOSE_PROFILES` | `prod` pour lancer aussi le service HTTPS, sur le site déployé | vide |
| `DOMAIN` | Nom de domaine du site déployé, utilisé pour le certificat HTTPS | `localhost` |

Dans Docker, le back n'utilise pas `DATABASE_URL` du `.env` : `docker-compose.yml` construit l'adresse à partir des variables `POSTGRES_*`.

## Déployer sur Azure

Le site tourne sur une machine virtuelle Ubuntu, avec le même Docker Compose qu'en local. Les ports 80 et 443 doivent être ouverts et la machine doit avoir un nom DNS.

1. Sur la machine, installer Docker :

   ```bash
   curl -fsSL https://get.docker.com | sudo sh
   ```

2. Cloner le projet et créer le `.env` :

   ```bash
   git clone https://github.com/chailafarah/enchere-live.git
   cd enchere-live
   cp .env.example .env
   ```

3. Modifier ces variables dans le `.env` :

   | Variable | Valeur sur le site déployé |
   |---|---|
   | `POSTGRES_PASSWORD` | un mot de passe créé avec `openssl rand -hex 32` |
   | `JWT_SECRET` | une autre valeur créée avec `openssl rand -hex 32` |
   | `COOKIE_SECURE` | `true` |
   | `COMPOSE_PROFILES` | `prod` |
   | `DOMAIN` | le nom DNS de la machine, sans `https://` |

4. Lancer le site et charger les fixtures :

   ```bash
   sudo docker compose up --build -d
   sudo docker compose exec back npm run seed
   ```

Le certificat HTTPS est créé automatiquement au premier lancement.

## Modifier la base de données

1. Lancer la base : `docker compose up -d db`
2. Modifier `back/prisma/schema.prisma`
3. Créer la migration, depuis le dossier `back` :

   ```bash
   npx prisma migrate dev --name nom-du-changement
   ```

4. Commiter le schéma et le nouveau dossier dans `back/prisma/migrations`
