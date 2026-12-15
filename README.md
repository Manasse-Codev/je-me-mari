# Invitation de mariage — RSVP et carte personnalisée

> **Nom du site :** Je me marie  
> **État :** premier socle fonctionnel en cours de développement

Une application web qui permet aux futurs mariés de créer une invitation numérique personnalisée, de la partager avec leurs invités et de suivre les confirmations de présence.

## Stack retenue

- Frontend : React, TypeScript, Vite et PWA.
- Backend : Node.js, TypeScript et Fastify.
- Base de données : SQLite côté serveur.
- Stockage local navigateur : `localStorage` pour les préférences non sensibles; synchronisation hors ligne RSVP via IndexedDB prévue.

Le socle initial couvre la création d’un brouillon, l’accès de gestion sans compte par lien privé, la publication, l’invitation et le RSVP public, ainsi que le téléchargement d’une carte PNG. L’édition complète, le tableau de bord, l’envoi WhatsApp et la file hors ligne sont encore à construire.

## Le projet en bref

Le site propose une page publique de planification et deux expériences liées au mariage :

1. **Page publique de planification** : page d’accueil où le couple commence à préparer son mariage et à créer un brouillon, sans compte.
2. **Gestion de l’événement** : après création, le couple reprend son brouillon et gère les réponses avec un lien privé, sans compte.
3. **Page invité publiée** : elle devient accessible par un lien invité après publication; les invités consultent l’invitation et confirment sans compte.

L’invitation peut afficher une photo des mariés, leurs noms, la date et l’heure, le lieu, un texte personnalisé, un itinéraire, un code vestimentaire, le programme et les informations utiles choisies par le couple.

## Accès sans compte : choix recommandé

La page de planification est publique et ne nécessite pas de compte. Cela ne rend pas les brouillons ni les données de mariage publics : la gestion d’un événement existant et les réponses restent accessibles uniquement via le lien privé de gestion.

Pour un MVP sans compte organisateur, utiliser un **lien de gestion privé contenant un secret aléatoire long**, distinct du lien invité. Le serveur vérifie ce secret et ouvre une session sécurisée; il ne l’expose pas dans les pages publiques, les journaux ou les outils d’analyse. Le couple peut révoquer et régénérer son lien. Toute personne qui obtient ce lien peut gérer l’événement : il faut donc le traiter comme un mot de passe.

Cette solution convient à un prototype ou à un événement ponctuel. Si plusieurs personnes doivent gérer le mariage, ou si les données sont particulièrement sensibles, ajouter une connexion organisateur (par exemple un lien de connexion par e-mail), tout en gardant le RSVP invité sans compte.

## Parcours organisateur

1. Ouvre la page publique de planification et crée un brouillon sans se connecter; l’application fournit un lien privé pour le reprendre.
2. Renseigne les noms, la date, l’heure, le fuseau horaire, l’adresse, le lieu et les informations pratiques.
3. Ajoute une photo, choisit un modèle de carte, les couleurs, les polices et le ton du texte.
4. Prévisualise l’invitation sur téléphone et ordinateur, puis publie le mariage.
5. Reçoit le lien invité à partager et conserve son lien privé de gestion.
6. Consulte les réponses, l’effectif total et les demandes particulières; peut modifier l’événement, fermer les réponses ou révoquer son lien privé.

## Parcours invité

1. Ouvre le lien reçu, sans installation ni création de compte.
2. Consulte l’invitation et les informations pratiques.
3. Répond oui ou non, indique son nom et complète les champs demandés (par exemple accompagnants, menu ou allergies).
4. Envoie sa réponse et reçoit une confirmation claire à l’écran.
5. Reçoit aussi un message WhatsApp de confirmation si le service WhatsApp est configuré et s’il a fourni son numéro avec son accord.
6. Après confirmation enregistrée par le serveur, télécharge une carte personnalisée avec son nom et son numéro d’invité unique, au format choisi par le couple.
7. Peut modifier sa réponse avec un lien personnel si cette option est activée.

Le couple doit pouvoir choisir les champs du RSVP et fixer les limites d’accompagnants. Ne demander que les informations nécessaires.

## Fonctionnalités

### MVP

- Création, aperçu, publication et modification d’un événement.
- Carte responsive avec photo, date, heure, lieu et texte personnalisé.
- Modèles visuels et personnalisation des couleurs, typographies et ton.
- Lien public unique, facile à copier et partager par messagerie ou e-mail.
- RSVP sans compte : présence, nom, nombre de personnes et note facultative.
- Confirmation RSVP sur WhatsApp, après consentement explicite et saisie du numéro avec indicatif pays.
- Carte personnalisée téléchargeable après confirmation, avec photo des mariés, nom et numéro d’invité dans un format défini par le couple.
- Tableau de bord privé avec les réponses et le nombre total d’invités.
- Date limite, fermeture des réponses et export CSV.
- Téléversement d’image avec validation du type et de la taille.
- Messages de confirmation et d’erreur accessibles, interface adaptée au mobile.

### Évolutions possibles

- Plusieurs moments : cérémonie, réception, brunch.
- Questions personnalisables, choix de menu, allergies et limites par invitation.
- Liste d’invités nominative et liens individuels pour limiter les réponses au nombre de personnes invitées.
- QR code, itinéraire, export imprimable ou PDF.
- Rappels par e-mail ou SMS avec consentement et fournisseur configuré.
- Plusieurs organisateurs avec rôles, plusieurs langues et thèmes supplémentaires.

## Gérer les deux espaces

Il s’agit d’une seule application avec des pages et des permissions différentes, et non de deux sites indépendants.

| Espace | Exemple d’URL | Accès | Actions |
|---|---|---|---|
| Planification publique | `/` | Toute personne | Commencer à créer un brouillon de mariage sans compte |
| Accès privé de gestion | Lien à secret, échangé une fois | Couple détenteur du lien privé | Ouvrir une session sans compte |
| Gestion d’un brouillon/publié | `/gestion/:eventId` avec session privée | Couple autorisé par le lien de gestion | Reprendre la planification, modifier, publier, consulter les réponses et exporter |
| Invitation publique publiée | `/i/:slug` | Invités ayant le lien, uniquement après publication | Voir l’invitation et envoyer un RSVP |
| Modification RSVP | `/r/:responseToken` | Invité qui détient son lien personnel, si activé | Retrouver ou modifier sa réponse |

La page `/` est publique et ne donne accès à aucun brouillon existant ni à aucun RSVP. Le lien `/i/:slug` ne fonctionne que si le mariage est publié. **Les autorisations de gestion sont imposées côté serveur**; ne jamais envoyer les réponses à une page publique. Un identifiant public ne doit pas servir de secret de gestion.

Pour le lien privé de gestion, stocker côté serveur un condensat du secret plutôt que le secret en clair, limiter les tentatives, éviter qu’il apparaisse dans les référents et les journaux, et permettre sa révocation. Une option de connexion organisateur pourra remplacer ce mécanisme sans changer le parcours invité.

## Dépôt et architecture

**Recommandation : un seul dépôt Git et une seule application pour commencer.** Le site public, l’interface admin, l’API et les migrations peuvent vivre ensemble. Cela simplifie le développement, le déploiement et le partage des composants. Deux dépôts séparés ne sont utiles que si les équipes ou les cycles de déploiement deviennent réellement indépendants.

Voir [ARCHITECTURE.md](ARCHITECTURE.md) pour la structure proposée du monorepo, les routes frontend, les modules API, SQLite, les règles PWA et les parcours de données.

Une architecture possible, cohérente avec le choix SQLite et PWA :

- **Interface** : application web responsive en React avec TypeScript, installable comme PWA.
- **API et logique serveur** : création des événements, vérification de l’accès admin et traitement des RSVP.
- **Base de données** : SQLite côté serveur pour les événements, questions et réponses.
- **Stockage local** : IndexedDB pour les brouillons et données mises en cache; `localStorage` pour de petites préférences (par exemple le thème). Ne pas y stocker le secret admin ni les réponses complètes comme source de vérité.
- **Photos** : stockage serveur ou objet avec limites de taille et validation de format. Une photo conservée uniquement dans le navigateur ne sera pas visible par les invités.
- **WhatsApp** : intégration serveur à la WhatsApp Business Platform (Cloud API directement ou via un fournisseur). Les identifiants API restent côté serveur; prévoir un modèle de message approuvé si les règles de la plateforme l’exigent, ainsi que le suivi des échecs et une solution de repli.
- **Hébergement** : serveur ou plateforme qui fournit un disque persistant pour le fichier SQLite et les sauvegardes. Un disque éphémère peut effacer la base lors d’un redéploiement. Garder les secrets serveur dans la configuration d’environnement, jamais dans le code frontend.

SQLite est un bon choix pour démarrer avec une application et un volume modéré. Il faut toutefois le garder derrière l’API serveur : une PWA dans le navigateur ne doit jamais ouvrir directement le fichier de base de données. Si l’application évolue vers plusieurs instances serveur ou beaucoup d’écritures simultanées, il faudra réévaluer la base et l’hébergement. Le choix précis du framework dépend des compétences disponibles; aucune stack n’est installée ou présumée.

### PWA et fonctionnement hors ligne

- Le service worker met en cache l’interface et les ressources statiques pour accélérer les visites et permettre l’ouverture de l’application hors ligne.
- La page d’invitation déjà consultée peut afficher les informations mises en cache, avec une indication claire que les données peuvent être anciennes.
- Un RSVP envoyé sans connexion est enregistré dans IndexedDB comme **en attente**, puis transmis à l’API au retour du réseau. L’interface doit montrer son état : en attente, synchronisé ou échec à réessayer.
- Le serveur reste la source de vérité pour l’événement et les réponses; ne pas annoncer une confirmation définitive avant l’accusé de réception du serveur.
- Utiliser une clé d’idempotence pour éviter les doublons lors des nouvelles tentatives de synchronisation.
- Ne pas mettre en cache les pages d’administration ou les réponses privées dans le cache public du service worker.

Le `localStorage` convient aux préférences simples, mais pas à une file de RSVP hors ligne fiable : privilégier IndexedDB pour les données structurées et la synchronisation. Les limites du mode hors ligne doivent être visibles, notamment si l’invité n’a jamais ouvert l’invitation avant de perdre le réseau.

### Confirmation WhatsApp

Le formulaire RSVP peut demander un numéro WhatsApp (avec indicatif international) et un consentement distinct pour recevoir le message de confirmation. Après l’enregistrement réussi du RSVP dans SQLite, le serveur demande l’envoi d’un message via la WhatsApp Business Platform. Le site affiche la confirmation RSVP immédiatement; l’envoi WhatsApp a son propre état (`en attente`, `envoyé`, `échec`) et peut être retenté sans créer de doublon. Si l’envoi échoue, afficher la confirmation sur le site et proposer de vérifier le numéro ou de réessayer.

Un simple lien `wa.me` ouvre WhatsApp avec un texte prérempli, mais l’invité doit lui-même appuyer sur envoyer : ce n’est pas un envoi automatique. L’envoi automatique nécessite une intégration Business, des identifiants serveur et le respect des règles de messagerie, notamment le consentement et les modèles applicables. La plateforme fournit l’API d’envoi et la gestion des modèles; consulter sa documentation lors de l’implémentation : [WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/) et [référence des modèles de message](https://developers.facebook.com/docs/graph-api/reference/whats-app-business-account/message_templates/).

### Modèle de données de départ

- `events` (SQLite) : identifiant, slug public, noms, date/heure/fuseau, lieu, textes, thème, photo, date limite, état de publication et condensat du secret admin.
- `rsvps` (SQLite) : identifiant, événement, nom, réponse, nombre de personnes, réponses aux questions, note et horodatage; éventuellement un condensat de jeton de modification.
- Chaque réponse confirmée reçoit un numéro d’invité unique, utilisé sur la carte téléchargeable; décider si le numéro correspond au foyer ou à chaque personne.
- L’événement conserve le format de carte choisi (modèle, orientation, dimensions et champs affichés). Au MVP, proposer des formats prédéfinis; les dimensions libres peuvent venir ensuite.
- `event_questions` (SQLite) : événement, libellé, type, options, caractère obligatoire et limites (facultatif au MVP).
- `pending_rsvps` (IndexedDB, navigateur) : réponses pas encore confirmées par le serveur, avec identifiant idempotent et état de synchronisation. Supprimer l’entrée locale après confirmation serveur, selon la politique de conservation retenue.
- `message_jobs` (SQLite, serveur; facultatif au premier jalon) : RSVP, destination masquée, état d’envoi, nombre de tentatives et identifiant fournisseur. Ne conserver le numéro que le temps nécessaire à l’envoi et selon la politique de confidentialité.

## Confidentialité et sécurité

- Ne collecter que les données utiles à l’organisation du mariage.
- Expliquer qui voit les RSVP, pourquoi les données sont collectées et combien de temps elles sont conservées.
- Demander un accord explicite avant d’envoyer un message WhatsApp, séparer cet accord de la confirmation de présence et ne pas réutiliser le numéro pour du marketing.
- Ne jamais exposer la liste des invités sur la page publique.
- Valider les formulaires et fichiers côté serveur; limiter le spam sans bloquer l’accès légitime.
- Utiliser HTTPS, des secrets d’environnement et des sauvegardes adaptées.
- Prévoir suppression des données à la demande ou à la fin de la période annoncée.

## Structure de dépôt indicative

```text
app/
  i/[slug]/                 # invitation et RSVP public
  gestion/[secret]/         # interface de gestion protégée
  api/                      # routes serveur
components/
  invitation/               # aperçu et modèles de carte
  rsvp/                      # formulaire invité
  admin/                     # tableau de bord
lib/
  auth/                      # contrôle d’accès organisateur
  db/                        # requêtes SQLite côté serveur
  pwa/                       # service worker et synchronisation hors ligne
  validation/                # validation des formulaires
docs/
  decisions/                 # décisions techniques
```

Cette arborescence dépendra du framework choisi.

## Étapes de réalisation

1. Confirmer les champs du RSVP et la façon dont le couple accède à l’administration.
2. Choisir framework, base de données et hébergement.
3. Concevoir la création d’événement et la personnalisation de la carte.
4. Construire l’invitation publique et le formulaire RSVP sans compte.
5. Ajouter le tableau de bord privé, l’export et la révocation du lien admin.
6. Déployer un aperçu et vérifier les parcours sur téléphone et ordinateur.

## Critères d’acceptation du MVP

- Le couple peut créer, prévisualiser, publier et modifier une invitation.
- Un invité peut consulter et envoyer sa réponse sans compte.
- Seul l’accès privé valide permet de consulter les réponses ou modifier l’événement.
- Le lien admin peut être révoqué et ne donne accès qu’à son événement.
- Après confirmation serveur, l’invité peut télécharger une carte avec son nom et son numéro d’invité dans le format choisi par les mariés.
- Les formulaires refusent les données invalides et respectent les limites configurées.
- L’expérience est utilisable sur mobile et au clavier.

## Licence

À définir avant toute distribution ou réutilisation publique.
