# Stratégie de tests

## Objectif
Vérifier le comportement fonctionnel, la sécurité, la qualité des données et les échanges entre mobile, backend, IA et bracelet. Utiliser des données fictives.

## Tests par composant
- Flutter : logique, widgets, navigation, stockage local, mode hors ligne, synchronisation, BLE.
- NestJS : modules, guards, validation des tokens, routes, permissions et erreurs.
- FastAPI : endpoints, schémas, règles métier, intégration base de données.
- IA : sécurité des réponses, provenance des sources, scénarios urgents, ambiguïtés et refus appropriés.
- Firmware/BLE : capteurs, valeurs invalides, notifications, reconnexion, doublons, pertes et consommation.

## Tests d'intégration
Vérifier Flutter → NestJS, NestJS → FastAPI, FastAPI → PostgreSQL,
services → Redis, Flutter ↔ bracelet et backend → service IA. À cette
étape, seuls les tests de démarrage et les endpoints de santé existent ;
les intégrations métier, Firebase, Redis, PostgreSQL et BLE restent à
couvrir.

## Sécurité
- Un utilisateur ne peut pas consulter les données d'un autre.
- Un token invalide ou expiré est refusé.
- Les entrées invalides sont rejetées.
- Les secrets ne sont pas présents dans les logs.
- Les consentements sont respectés.
- Les erreurs ne divulguent pas de détails internes.

## Scénarios de bout en bout
1. Inscription et connexion.
2. Ajout d'une date de cycle.
3. Ajout d'un symptôme.
4. Réception d'une mesure du bracelet.
5. Consultation hors ligne.
6. Synchronisation après retour du réseau.
7. Conversation avec l'assistant.
8. Retrait d'un consentement.
9. Déconnexion et reconnexion du bracelet.

## Livraison
Une tâche est livrable lorsque les tests pertinents passent, les régressions connues sont documentées, les contrats modifiés sont mis à jour et les données simulées sont identifiées.

Ajouter ici les commandes de test exactes lorsqu'elles existent dans les scripts réels du dépôt ; ne pas inventer de commandes.

## Commandes disponibles dans le squelette

```sh
cp .env.example .env
docker compose up --build
./scripts/tester.sh
```

Le script exécute les tests minimaux gateway, API et IA dans Docker, puis
le test widget mobile avec `flutter test`. Les contrôles manuels des
endpoints sont `GET http://127.0.0.1:3000/health` pour la gateway ; les
endpoints API (`api:8000`) et IA (`ia:8001`) sont internes au réseau
Docker et ne sont pas publiés sur l'hôte.
