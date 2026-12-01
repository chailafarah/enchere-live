# EnchèreLive

Site d'enchères en direct (WebSocket et SSE). Projet Web Temps Réel, ESGI 2026-2027.

## Membres du groupe

| Prénom | NOM | Classe |
|---|---|---|
| Chaimaa | faris | 5IWB |
| Farid | gouirah| 5IWB |

## Technologies

- **Front :** Vue 3, Vite, Vue Router, Tailwind CSS
- **Back :** Node.js, Express
- **Base de données :** PostgreSQL
- **Lancement :** Docker Compose, Nginx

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

4. Ouvrir http://localhost:8080

Pour arrêter : `docker compose down`

## Variables du `.env`

| Variable | Rôle | Valeur en local |
|---|---|---|
| `WEB_PORT` | Port du site sur votre machine | `8080` |
| `POSTGRES_USER` | Utilisateur de la base | `enchere` |
| `POSTGRES_PASSWORD` | Mot de passe de la base | `enchere` |
| `POSTGRES_DB` | Nom de la base | `enchere_live` |
