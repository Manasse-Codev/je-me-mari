# Carte officielle d’invitation

## Fonctionnement livré

- Les mariés choisissent un seul modèle dans la galerie existante au moment de préparer le mariage. L’aperçu se met à jour pendant la saisie et utilise le même composant que la page publique.
- La carte officielle conserve l’image d’origine du modèle. Les noms, familles, cérémonie, date, heure, lieux, réception, messages, verset et renseignements complémentaires sont affichés dans les zones configurées pour ce modèle. La photo du couple est requise pour publier et ajoutée en médaillon.
- Le mariage et son modèle sont persistés ensemble. Tous les invités voient cette même carte. Le RSVP ne propose pas de galerie et ne crée pas d’image de carte par invité. Le numéro numérique unique reste attaché à la réponse RSVP et s’affiche à côté de la carte de confirmation.
- Les mariés peuvent mettre à jour les informations et le modèle dans leur espace de gestion, avant ou après publication. L’aperçu et la page publique utilisent les données officielles actuelles.
- L’aperçu mesure la hauteur du contenu après chargement du modèle, réduit progressivement les tailles de texte jusqu’à une limite lisible et garde les paragraphes complets. Si les textes ne tiennent toujours pas, il signale le problème et bloque la publication jusqu’à correction.
- Le contrôle de publication vérifie aussi les noms, la date, l’heure, le lieu, l’adresse et la photo. La route serveur refuse les publications sans rapport de mise en page valide et sans informations essentielles.
- L’espace de gestion permet de télécharger la carte commune en PNG haute résolution ou PDF et de préparer son partage par WhatsApp à partir du lien public du mariage.
- Les invités peuvent télécharger la même carte officielle en PNG ou PDF depuis la page publique, le parcours RSVP et la confirmation de présence.

## Architecture

- `apps/web/src/features/guest/cardStyles.ts` recense les modèles graphiques existants et leurs palettes, proportions et zones de texte. Les images originales restent dans `apps/web/src/assets/card-styles/`.
- `OfficialInvitationCard.tsx` est le rendu partagé par l’aperçu des mariés, la page d’invitation et l’étape RSVP. Il compose l’image originale et les données de mariage, sans fabriquer un nouveau décor. Le texte est mesuré dans la zone disponible et rien n’est retiré pour le faire tenir.
- `photoCrop.ts` place le point de cadrage sur les visages lorsque l’API Face Detection du navigateur est disponible. Sinon, un cadrage légèrement au-dessus du centre est utilisé. Le médaillon ne déforme pas la photo.
- `renderOfficialCard.ts` dessine le modèle original, le médaillon photo et tous les textes sur un canevas haute résolution. Il ajuste les tailles, conserve les retours à la ligne complets et refuse l’export si le texte reste trop long pour le modèle.
- `GuestInvitationDownloads.tsx` réutilise ce générateur dans le parcours invité et affiche les erreurs d’export directement sous les boutons.
- `PlannerPage.tsx` permet le choix du modèle, la saisie des détails et l’aperçu instantané. `ManagementPage.tsx` reprend les données enregistrées, permet leur modification, l’aperçu, les téléchargements et le partage du lien.
- Le serveur enregistre les détails et `card_style` dans `events`. Une migration ajoute les nouveaux champs aux bases existantes et complète les noms depuis `couple_names` lorsque c’est possible. `PATCH /api/v1/management/events/:eventId` protège les mises à jour par la session des mariés.
- `GuestPage.tsx` montre la carte officielle et le formulaire RSVP sans proposer de modèle par invité. Les réponses RSVP gardent leur numéro numérique, mais leur carte reste celle du mariage.

## Pourquoi

Le modèle étant le choix des mariés, le mariage est l’unique source de vérité pour l’image et le contenu de la carte. Cela assure que l’aperçu, le lien public et les fichiers téléchargés représentent la même invitation et évite de produire des visuels individuels pour les réponses RSVP. Les textes et images d’origine sont conservés séparément afin de maintenir les décorations sans réutiliser les noms d’exemple imprimés dans certaines références.

## Vérification

Lancer `npm run typecheck` et `npm run build` depuis la racine. Vérifier ensuite la création du brouillon, son aperçu, sa publication, le rendu public, le RSVP, la modification de la carte publiée et les téléchargements PNG/PDF. Le partage WhatsApp ouvre une intention de partage préremplie ; ne pas l’envoyer durant un test.
