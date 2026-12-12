# Sécurité et confidentialité

## Principes
Le projet peut traiter des données personnelles et de santé. Appliquer la minimisation, la limitation des finalités, le contrôle d'accès, la transparence, la protection des données et des durées de conservation définies. Faire vérifier les obligations légales applicables dans les pays de déploiement.

## Authentification et autorisation
- Utiliser Firebase Authentication selon l'architecture retenue.
- Vérifier les ID Tokens côté serveur.
- Autoriser chaque opération au niveau de la ressource.
- Ne jamais faire confiance à un `user_id` fourni par le client.
- Appliquer le principe du moindre privilège.

## Stockage et réseau
- Utiliser HTTPS/TLS.
- Protéger les bases, sauvegardes et appareils.
- Stocker les jetons mobiles dans un stockage sécurisé.
- Ne jamais committer de secrets.
- Ne pas placer de données médicales dans les logs, analytics ou rapports de crash sans nécessité et cadre validé.
- Définir les règles de conservation, export et suppression.

## BLE
Limiter les informations dans les annonces BLE, évaluer appairage et chiffrement, valider les paquets et prévoir désassociation/réinitialisation sécurisée.

## IA et services tiers
Documenter les données transmises au fournisseur IA, réduire leur volume, protéger les clés API côté serveur et examiner les conditions de traitement et conservation du fournisseur.

## Sécurité applicative
Valider les entrées, limiter les requêtes, maintenir les dépendances, restreindre CORS, protéger les endpoints sensibles et ne pas afficher les traces internes.

## Gestion d'incident
Prévoir une procédure de détection, confinement, protection des utilisatrices, analyse, correction et communication selon les obligations applicables.

## Contrôles avant production
Revue des permissions, tests d'accès entre comptes, vérification des secrets, sauvegardes/restauration, flux fournisseurs, consentements et règles de conservation.
