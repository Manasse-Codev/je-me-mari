# Frontend — Je me marie

Ce document rassemble les décisions frontend établies pour **Je me marie**, une application web/PWA de création d’invitations de mariage, de RSVP et de cartes personnalisées à télécharger.

## 1. Objectif du frontend

Le frontend propose une page publique de planification et deux expériences liées au mariage dans la même application :

- **Page publique de planification** : page d’accueil accessible sans compte où le couple commence à planifier et créer un brouillon.
- **Gestion du mariage** : après création, le couple reprend et gère son brouillon via un lien privé, sans compte; il personnalise l’identité visuelle, publie et consulte les RSVP.
- **Invité** : accède à l’invitation uniquement après publication et partage du lien; confirme sans compte et télécharge sa carte personnalisée après confirmation.

Les textes visibles de toute l’application sont en **français** : titres, navigation, boutons, formulaires, exemples, validations, confirmations, erreurs, états hors ligne et textes des cartes.

## 2. Direction visuelle

### Invitation et pages invité

- Direction éditoriale, élégante, chaleureuse et riche en détails, inspirée de la papeterie de mariage.
- Fond par défaut **blanc** (`#FFFFFF`), surfaces blanc cassé très léger (`#FCFBF9`), encre charbon (`#242321`), texte secondaire graphite (`#716D68`) et filets fins (`#E7E3DE`).
- Accent fonctionnel par défaut : baie profonde (`#783D50`). Détail décoratif possible : or antique (`#B69A68`).
- Les mariés peuvent choisir les couleurs de leur événement : fond, surface de carte, textes principal et secondaire, accent et détail décoratif. Proposer des palettes préétablies ainsi que des couleurs contrôlées.
- Les couleurs choisies sont appliquées à **tous les écrans invités** du mariage : invitation, RSVP, confirmation, WhatsApp, carte téléchargeable et états hors ligne.
- Vérifier le contraste et signaler les combinaisons difficiles à lire. La couleur ne doit pas cacher les boutons, les informations ou l’indicateur de focus.
- Enrichir le rendu par la photo des mariés, une typographie éditoriale, des monogrammes et de fins détails imprimés ou botaniques. Éviter l’accumulation de cœurs, fleurs, dégradés et ornements.

### Administration

- Interface sobre et fonctionnelle, fond blanc, textes charbon, composants clairs.
- La palette décorative du mariage **ne modifie pas** l’interface admin.
- La page publique de planification permet de démarrer un mariage; la gestion des brouillons existants, des réglages privés et des RSVP reste protégée par le lien de gestion.

### Typographie

- `Instrument Serif` pour les noms des mariés et certains titres de l’invitation.
- `Manrope` pour les textes, formulaires et toute l’administration.
- Les dates, lieux, horaires et champs RSVP restent très lisibles; ne pas utiliser la typographie décorative pour les informations pratiques.

## 3. Page publique de planification

La route `/` est publique et sert à démarrer la création d’un mariage. Elle présente l’action de planifier/créer une invitation et lance l’assistant de création sans connexion. Toute personne peut commencer un brouillon.

À la création du brouillon, le couple reçoit un lien privé de gestion pour reprendre la planification et accéder aux réglages. La page d’accueil n’affiche aucun brouillon existant ni aucune réponse RSVP.

## 4. Parcours invité et écrans

### A. Ouverture de l’invitation

La route `/i/:slug` n’est accessible qu’après publication du mariage. Avant cela, le lien invité ne montre pas le brouillon et ne permet pas de RSVP. À l’arrivée sur une invitation publiée, afficher immédiatement une enveloppe personnalisée puis démarrer l’animation automatiquement, sans demander de clic pour la lancer.

1. L’enveloppe fermée porte les initiales ou le monogramme du couple.
2. Si cette option est activée, le sceau se détache.
3. Le rabat pivote lentement autour de sa charnière, **comme une porte qui s’ouvre**.
4. La carte glisse hors de l’enveloppe et révèle la photo et les informations.
5. Le contenu de l’invitation reste accessible dans la page et l’action RSVP est visible.

L’animation dure environ **3 à 4 secondes**, se joue une fois par ouverture et ne redémarre pas lors d’un simple re-render. Afficher pendant l’animation un contrôle **« Passer l’animation »**. Avec `prefers-reduced-motion`, révéler directement l’invitation avec un fondu bref. Ne jamais lancer de musique automatiquement.

### B. Invitation ouverte

Afficher les informations fournies par les mariés :

- Photo de couverture des mariés et leurs noms.
- Texte d’invitation.
- Date, heure et fuseau horaire.
- Nom et adresse du lieu.
- Programme, tenue recommandée et lien d’itinéraire si ces éléments sont renseignés.
- Action principale **« Confirmer ma présence »**.
- Commande lecture/pause si les mariés ajoutent une musique; son démarrage exige toujours un geste explicite.

Masquer proprement les sections non renseignées.

### C. Formulaire RSVP sans compte

Le parcours invité ne demande ni compte ni connexion. Le formulaire contient les champs activés pour cet événement :

- Nom de l’invité.
- Présence : oui ou non.
- Nombre de personnes, dans la limite définie par les mariés.
- Questions optionnelles : menu, allergies, note, etc.
- Numéro WhatsApp uniquement si cette option est activée.
- Consentement WhatsApp distinct, explicite et décoché par défaut. Le consentement n’est pas une condition pour envoyer le RSVP.

Prévoir les états de saisie, validation, envoi et confirmation. Ne jamais afficher le RSVP comme confirmé tant que le serveur ne l’a pas accepté.

### D. Confirmation WhatsApp

Afficher séparément l’état du RSVP et celui du message WhatsApp :

- Message en attente.
- Message envoyé.
- Échec d’envoi avec possibilité de réessayer ou corriger le numéro.

Un échec WhatsApp ne doit pas annuler une réponse RSVP déjà confirmée sur le site.

### E. Carte personnalisée téléchargeable

Après confirmation du RSVP par le serveur, proposer une carte souvenir à télécharger. Elle doit être **jolie et composée comme une vraie carte**, pas comme un simple ticket.

Afficher, selon les réglages choisis par le couple :

- Photo des mariés, mise en valeur et correctement cadrée.
- Nom de l’invité.
- Numéro d’invité unique.
- Noms des mariés, date, heure et lieu.
- Tout autre champ sélectionné par les mariés.

La photo, le nom ou le numéro ne doivent pas être coupés; le texte ne doit pas masquer les visages. Ne pas révéler le numéro d’invité avant la confirmation.

Les mariés choisissent le format, l’orientation, les proportions et les informations affichées. Prévoir au MVP des formats prédéfinis, par exemple :

- Story mobile.
- Carte portrait à partager.
- Carte postale imprimable.

L’aperçu doit respecter exactement les proportions du fichier téléchargé. Actions en français : **« Télécharger ma carte »** et éventuellement **« Partager ma carte »**. Prévoir les états de téléchargement réussi ou échoué.

Cette carte personnalisée est distincte de l’invitation animée publique.

### F. États PWA et hors ligne

Prévoir les états visibles suivants :

- Invitation disponible depuis le cache.
- Invitation mise en cache potentiellement ancienne.
- RSVP en attente d’envoi.
- Synchronisation en cours.
- RSVP confirmé par le serveur.
- Échec de synchronisation avec action de réessai.

Une réponse enregistrée localement doit indiquer **« En attente d’envoi »**, jamais « Confirmée ». Ne pas mettre en cache les pages d’administration ou les RSVP privés dans le cache public.

## 5. Parcours organisateur et écrans

### A. Création d’événement

Créer un parcours guidé permettant de saisir :

- Noms, initiales/monogramme et texte d’accueil.
- Date, heure, fuseau, lieu, adresse, programme, tenue et itinéraire.
- Photo de couverture, galerie facultative et musique facultative.
- Date limite du RSVP, limite d’accompagnants et questions facultatives.
- Option WhatsApp et consentement invité.

La création initiale commence depuis la page publique d’accueil; la reprise d’un brouillon se fait avec le lien privé de gestion. Prévoir les états brouillon, validation, enregistré/non enregistré et erreurs compréhensibles.

### B. Personnalisation visuelle

Permettre aux mariés de choisir :

- Modèle visuel : **Éditorial moderne**, **Botanique**, **Romantique classique** ou **Minimal contemporain**.
- Palette complète de l’expérience invité.
- Typographies parmi les choix validés.
- Photo et cadrage, monogramme, papier de l’enveloppe, forme du rabat et style du sceau.
- Réglage ou aperçu de l’ouverture animée.
- Prévisualisation de l’enveloppe fermée, de son ouverture, de l’invitation ouverte et du RSVP.
- Contrôle du contraste et avertissement si une couleur nuit à la lisibilité.

Afficher un aperçu en direct. Toute la personnalisation reste propre à l’événement courant.

### C. Format de carte invité

Permettre aux mariés de choisir le format, l’orientation, les proportions et les informations figurant sur la carte téléchargeable. Afficher un aperçu intégrant la photo des mariés, le nom et le numéro d’invité. Prévoir des formats prédéfinis au MVP; les dimensions libres peuvent être une option avancée ou une évolution.

### D. Publication et partage

Après publication, distinguer clairement :

- Le lien public à partager avec les invités.
- L’accès privé de gestion.

Afficher l’état brouillon/publié et les actions pour copier les liens. Ne jamais afficher le lien privé dans l’invitation publique.

### E. Tableau de bord RSVP

Écran privé avec :

- État de l’événement et compteurs oui, non, en attente, total des invités.
- Liste consultable/filtrable avec nom, réponse, taille du groupe, date de réponse et statut WhatsApp.
- Recherche et export CSV.
- Actions pour modifier l’événement, copier son lien public, fermer les RSVP et révoquer/régénérer l’accès privé.
- États vide, chargement, erreur et succès.

Ne pas inventer de statistiques. Sur mobile, présenter les invités en éléments empilés plutôt qu’en tableau horizontal.

## 6. Règles responsive

Chaque écran doit être conçu pour trois tailles et rester la même expérience adaptée :

- **Mobile : 390 px** — une colonne, parcours utilisable à une main, commandes tactiles d’au moins 44 × 44 px.
- **Tablette : 768 px** — transition fluide entre les compositions mobile et desktop.
- **Desktop : 1440 px** — usage de l’espace disponible sans étirer les cartes d’invitation.

Pas de défilement horizontal. Préserver le contenu, les actions et le thème événementiel à toutes les tailles. Dans l’admin, placer les réglages et l’aperçu côte à côte sur grand écran; les empiler sur petit écran sans perdre l’accès à l’aperçu.

## 7. Composants et états

- Bouton principal en couleur d’accent de l’événement côté invité; libellé explicite et retour tactile discret.
- Boutons secondaires plus discrets.
- Formulaires avec libellés au-dessus des champs et erreurs sous le champ concerné.
- Indicateurs de focus visibles au clavier.
- Chargements avec squelettes adaptés au contenu, pas de spinner décoratif systématique.
- Messages d’erreur et de confirmation en français, courts et utiles.
- Aucun texte essentiel uniquement intégré dans une image ou une animation.
- Toutes les vues desktop, tablette et mobile doivent partager contenu, composants et hiérarchie.

## 8. Éléments à éviter

- Interface uniquement desktop ou uniquement mobile; chaque fonctionnalité doit avoir ses variantes responsive.
- Enveloppe remplacée par une carte pliée : le geste d’ouverture demandé est celui d’une enveloppe dont le rabat pivote comme une porte.
- Animation brusque, longue, répétée en boucle ou impossible à passer.
- Musique ou vidéo avec son lancée automatiquement.
- Texte peu contrasté, texte sur un visage ou photo qui coupe le nom/le numéro.
- RSVP présenté comme confirmé avant la réponse du serveur.
- Données invité visibles publiquement.
- Lien invité fonctionnel avant publication du mariage.
- Confondre la page publique de création à l’accueil avec l’espace privé de gestion d’un événement existant.
- Écrans admin décoratifs ou qui héritent de la palette personnelle d’un mariage.
- Libellés en anglais dans l’interface finale.
