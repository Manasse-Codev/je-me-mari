# Documentation API

> Cadrage initial : les routes ci-dessous sont des propositions. Les contrats définitifs doivent correspondre au code réel et à la spécification OpenAPI.

## Architecture
Flutter appelle l'API exposée par NestJS. NestJS agit comme API Gateway/BFF et communique avec FastAPI pour les traitements métier. Les services internes ne sont pas exposés publiquement sans nécessité.

## Authentification
Le client transmet le Firebase ID Token :

```http
Authorization: Bearer <FIREBASE_ID_TOKEN>
```

Le serveur vérifie le token. Ne jamais faire confiance à un `user_id` fourni librement par le client.

## Domaines fonctionnels
- Profil utilisateur.
- Cycles menstruels.
- Journal des symptômes.
- Mesures du bracelet.
- Assistant IA.
- Consentements.
- Synchronisation hors ligne.

## Routes indicatives
Préfixe proposé : `/api/v1`.

```text
GET/PATCH  /profile               (ou /me selon arbitrage)
GET/POST   /cycles
GET/PATCH  /cycles/{cycleId}
GET/POST   /symptoms
PATCH      /symptoms/{symptomId}
DELETE     /symptoms/{symptomId}
POST       /devices/pair
POST       /measurements/batch
GET        /measurements
POST       /assistant/messages    (ou /mentor/chat selon arbitrage)
GET        /assistant/conversations/{conversationId}
GET        /consents
PUT        /consents/{consentType}
POST       /health-summary
POST       /sync
```

Ces chemins ne doivent pas être considérés comme implémentés. L'équipe doit décider quel service possède chaque ressource afin d'éviter une duplication de logique.

## Format d'erreur proposé

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Les données fournies sont invalides.",
    "details": []
  }
}
```

Ne pas exposer les secrets, traces internes ou données sensibles dans les erreurs.

## Mesures
Une mesure devrait préciser un identifiant, un horodatage, le type de capteur, la valeur, l'unité, la qualité et l'origine (réelle, simulée ou test). La température cutanée doit rester distincte d'une température corporelle clinique.

## À confirmer
Pagination, codes HTTP, limites de requêtes, politique de conservation, versionnement, routes finales et schémas de requêtes/réponses.
