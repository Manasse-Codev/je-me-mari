# État de session — Je me marie

- **Date :** 2026-12-12
- **Branche :** `feature/wedding-platform-foundation`
- **Objectif :** démarrer le nouveau produit à partir des décisions documentées dans les fichiers Markdown.
- **Documentation consultée :** les 27 fichiers Markdown présents dans le dépôt. Plusieurs documents historiques décrivent un autre produit; ils n’ont pas servi de spécification pour ce projet.

## Socle réalisé

- Monorepo npm avec application React/Vite et API Fastify en TypeScript.
- Création publique d’un brouillon de mariage avec photo, informations pratiques, palette et format de carte.
- Lien de gestion secret à usage unique, session `HttpOnly` et endpoints privés protégés côté serveur.
- Publication explicite avant que l’URL invité réponde avec les informations du mariage.
- Invitation française responsive avec enveloppe animée, réduction de mouvement et thèmes personnalisés.
- RSVP public, numéro invité et carte PNG téléchargeable affichant les informations et la photo.
- PWA avec shell d’application précaché.

## Vérifications

- `npm run typecheck` : réussi.
- `npm run build` : réussi pour le frontend et le serveur; génération du service worker PWA réussie.
- Aucun test automatisé n’a été ajouté ou lancé.

## À poursuivre

- Éditeur de gestion après création et tableau de bord RSVP complet.
- Envoi de confirmation WhatsApp avec consentement.
- File hors ligne RSVP et synchronisation via IndexedDB.
- Migrations SQLite versionnées, tests automatisés, politique de conservation et préparation production.

Aucun commit ni déploiement effectué.
