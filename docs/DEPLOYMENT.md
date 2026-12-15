# Préparation au déploiement

## État actuel

Le frontend React/Vite peut être compilé comme site statique. Le dépôt est un monorepo npm : l’installation se fait à la racine et le frontend se compile avec `npm run build --workspace @jememari/web` (sortie dans `apps/web/dist`). Node.js `22.12` ou supérieur est requis.

Le déploiement public complet sur Vercel est **bloqué par le stockage de l’API** : `apps/server` utilise SQLite via `better-sqlite3` et écrit les photos dans `apps/server/storage/media`. Le système de fichiers des fonctions Vercel n’est pas un stockage durable partagé pour ces données. Une publication dans cet état pourrait perdre mariages, RSVP et photos lors d’un redémarrage ou d’un changement d’instance.

## Architecture à finaliser avant Vercel production

1. Remplacer SQLite par une base distante persistante (par exemple PostgreSQL) et ajouter des migrations versionnées.
2. Remplacer les écritures locales de photos par un stockage objet durable.
3. Déployer l’API sous une origine stable et configurer le routage `/api/*` et `/media/*`, ou porter l’API vers les fonctions Vercel après migration du stockage.
4. Aligner les cookies de session, `APP_ORIGIN`, CORS et les règles `SameSite`/`Secure` sur les domaines de production.
5. Configurer les secrets uniquement dans les paramètres d’environnement Vercel, puis vérifier création, publication, RSVP, accès privé et chargement des photos sur un déploiement de prévisualisation.

Ne pas définir le projet comme prêt pour la production avant que ces points et la restauration des données aient été vérifiés.

## Préparation du projet Vercel

- Répertoire du projet : racine du dépôt (le lockfile et les workspaces npm sont à la racine).
- Installation : `npm ci`.
- Commande de build du frontend : `npm run build --workspace @jememari/web`.
- Répertoire de sortie statique : `apps/web/dist`.
- Version Node : `22.x` (voir `.nvmrc`).
- La route SPA doit réécrire les chemins d’interface vers `/index.html`, tout en laissant `/api/*` et `/media/*` atteindre l’API.

Ces paramètres décrivent la compilation du frontend; ils ne rendent pas l’API ou son stockage compatibles avec Vercel à eux seuls.

## Contrôles locaux

```sh
npm ci
npm run typecheck
npm run build
```

Les déploiements de prévisualisation doivent être validés avant toute promotion en production. Aucun secret ni fichier de base de données locale ne doit être commité.
