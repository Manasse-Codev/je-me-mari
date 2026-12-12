# Installation et déploiement

> Guide de cadrage à adapter aux Dockerfiles, scripts et configurations réellement présents dans le dépôt.

## Environnements
Prévoir local, test/staging et production. Ne jamais réutiliser les secrets de production en développement ou test.

## Prérequis
Selon les composants : Flutter SDK, outils Android/iOS, Node.js, Python, Docker/Compose, projet Firebase et téléphones physiques compatibles BLE. Fixer les versions dans les fichiers de configuration.

## Configuration
Fournir un `.env.example` par service. Y documenter les ports, URL internes, base de données, Redis, Firebase, fournisseur IA et niveaux de logs. Ne jamais committer les vrais `.env`, clés privées ou certificats.

## Backend local
Docker Compose orchestre NestJS, FastAPI, le service IA, Redis et
PostgreSQL. Seule la gateway NestJS publie un port sur l'hôte ; les
services internes restent sur le réseau Docker. Firebase Authentication
reste un service cloud hors Docker.

Avant démarrage : copier `.env.example` vers `.env`, remplacer les
valeurs factices, puis lancer `docker compose up --build`. Contrôler les
logs et `GET /health` sur la gateway, l'API et le service IA. Le squelette
ne contient pas encore de migrations ni de connexion applicative à la
base.

## Application mobile
Configurer les identifiants Android/iOS et Firebase pour chaque environnement. Vérifier les permissions BLE sur appareils réels. Ne jamais embarquer de secret serveur dans l'application.

## Déploiement
Avant chaque livraison : exécuter les tests, vérifier les migrations, secrets, sauvegardes et contrôles de sécurité. Prévoir un retour arrière. Exposer les services derrière des points d'entrée sécurisés avec TLS en production.

## Exploitation
Prévoir surveillance, alertes, métriques, sauvegardes et tests de restauration, rotation des secrets, mises à jour et gestion des incidents. Ne pas journaliser par défaut le contenu des symptômes ou conversations.
