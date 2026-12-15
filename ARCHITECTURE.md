# Architecture — Je me marie

> Architecture retenue pour le nouveau projet et état du premier socle codé. Les sections « à venir » décrivent le travail restant, pas des fonctions déjà disponibles.

## Décisions

- Monorepo modulaire avec `apps/web` et `apps/server`.
- Frontend React + TypeScript + Vite, responsive et installable comme PWA.
- API REST Node.js + TypeScript + Fastify sous `/api/v1`.
- SQLite sur le serveur, jamais accessible directement depuis le navigateur.
- `localStorage` réservé aux préférences non sensibles. File hors ligne RSVP via IndexedDB à venir.
- Interface produit en français. Le site de planification est public; le lien invité n’est disponible qu’après publication.
- Pas de compte organisateur : un secret de gestion à usage unique ouvre une session privée en cookie `HttpOnly`.

## Flux

```mermaid
flowchart LR
  Planner[Page publique de planification] --> Web[React + Vite PWA]
  Guest[Invité avec lien publié] --> Web
  Organizer[Couple avec lien privé] --> Web
  Web -->|HTTPS /api/v1| API[Fastify]
  API --> DB[(SQLite)]
  API --> Files[Photos sur disque]
  Web -. à venir .-> IDB[IndexedDB et envoi différé]
  API -. à venir .-> WA[WhatsApp Business Platform]
```

Le serveur est la source de vérité des mariages et RSVP. Une réponse n’est confirmée dans l’interface qu’après l’accusé du serveur.

## Structure actuelle

```text
apps/
  web/src/
    features/planner/       # création du brouillon et gestion initiale
    features/access/        # échange du secret privé contre une session
    features/guest/         # invitation, RSVP, carte PNG
    api.ts                  # client HTTP
    App.tsx                 # routes frontend
    styles.css              # identité visuelle et responsive
  server/src/
    index.ts                # routes Fastify et service des fichiers web
    db.ts                   # schéma SQLite initial
    security.ts             # secrets aléatoires et empreintes
storage/                    # base et photos en développement, ignorées par Git
```

## Routes frontend

| Route | Accès | Fonction actuelle |
|---|---|---|
| `/` | Public | Saisie des informations du mariage, photo, thème et format; création du brouillon |
| `/acces#jeton` | Lien privé à usage unique | Échange du jeton contre une session de gestion |
| `/gestion/:eventId` | Session privée | Consulter le mariage, publier et copier le lien invité |
| `/i/:slug` | Publique après publication | Enveloppe animée, invitation, RSVP et carte personnalisée après réponse |

Les routes d’édition complète, tableau de réponses, export et fermeture des RSVP restent à développer. Un brouillon n’est pas servi sur la route publique.

## API actuelle

- `POST /api/v1/events` : crée un brouillon et retourne une seule fois le secret de gestion.
- `POST /api/v1/access/exchange` : consomme le secret, crée une session et pose un cookie `HttpOnly`.
- `POST /api/v1/access/logout` : ferme la session.
- `GET /api/v1/management/events/:eventId` : lit l’événement avec session valide.
- `POST /api/v1/management/events/:eventId/publish` : publie le mariage.
- `GET /api/v1/public/events/:slug` : expose uniquement les champs publics d’un événement publié.
- `POST /api/v1/public/events/:slug/rsvps` : enregistre la réponse et génère un numéro invité.
- `GET /api/v1/management/events/:eventId/rsvps` : lit les réponses avec session valide.
- `POST /api/v1/media` et `GET /media/:fileName` : téléverse et sert des photos JPEG, PNG ou WebP.
- `GET /api/health` : vérification de disponibilité.

L’édition `PATCH`, la rotation des secrets, la modification des réponses et l’export CSV ne sont pas encore codés. Le lien de gestion est transmis sous forme `/acces#jeton`; le fragment est retiré de l’adresse après lecture.

## Données et confidentialité

SQLite initialise actuellement les tables `events`, `management_tokens`, `management_sessions` et `rsvps`. Les secrets sont aléatoires et seule leur empreinte est enregistrée. Les sessions sont liées à un seul événement et les endpoints de gestion les vérifient côté serveur.

La photo est stockée sous `storage/media`. La configuration de production devra utiliser un stockage persistant ou un stockage objet. Les migrations versionnées, la politique de conservation/suppression et les sauvegardes restent à définir.

## Invitation, RSVP et carte

L’invitation publique utilise une palette choisie parmi quatre thèmes et anime une enveloppe qui s’ouvre lentement avec une charnière. L’animation respecte la préférence de réduction des mouvements. Le RSVP demande un nom, une réponse et la taille du groupe. Une réponse acceptée produit un numéro invité et une carte PNG téléchargeable avec la photo des mariés, les informations et le format choisi (story, portrait ou carte postale).

Le service worker met en cache l’application. La file RSVP hors ligne avec IndexedDB, sa synchronisation et le signalement des données potentiellement anciennes restent à implémenter. `localStorage` ne doit pas contenir de secret de gestion, de session ou de données sensibles.

## WhatsApp — à venir

Le projet prévoit un message de confirmation WhatsApp après un RSVP, avec consentement explicite et séparé. L’intégration nécessite une API serveur, des secrets d’environnement, une file d’envoi idempotente et la gestion des statuts fournisseur. Aucun envoi WhatsApp n’est actuellement branché.

## Prochaines étapes

1. Permettre au couple de modifier toutes les informations et réglages après création.
2. Construire un tableau de bord RSVP utilisable, avec statistiques et export.
3. Ajouter l’envoi WhatsApp avec consentement.
4. Ajouter une file hors ligne RSVP via IndexedDB et traiter les conflits réseau.
5. Ajouter tests automatisés, migrations versionnées et configuration de production avec stockage persistant.
