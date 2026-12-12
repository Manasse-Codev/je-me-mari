# Guide de contribution

## Avant de commencer
- Lire `README.md`, `AGENTS.md` et `architecture.md`.
- Identifier le service concerné et vérifier les travaux en cours.
- Exécuter `git status` et préserver toutes les modifications locales.

## Branches obligatoires
Ne jamais développer directement sur `main`, `master` ou `develop`. Créer une branche temporaire par tâche.

| Type | Préfixe | Exemple |
|---|---|---|
| Fonctionnalité | `feature/` | `feature/menstrual-calendar` |
| Correction | `fix/` | `fix/ble-reconnect` |
| Refactorisation | `refactor/` | `refactor/api-client` |
| Documentation | `docs/` | `docs/api-contract` |
| Tests | `test/` | `test/cycle-service` |
| Maintenance | `chore/` | `chore/update-dependencies` |

Exemple si `develop` est la branche de base convenue :

```bash
git status
git switch develop
git pull --ff-only
git switch -c feature/nom-de-la-tache
```

Si `develop` n'existe pas, utiliser la branche de base décidée par l'équipe. Ne pas la créer arbitrairement.

## Règles de développement
- Respecter `architecture.md` et les responsabilités des services.
- Faire des changements ciblés et ajouter les tests nécessaires.
- Mettre à jour la documentation après modification d'un contrat.
- Ne jamais inclure de secrets ou de données réelles d'utilisatrices dans Git.
- Coordonner les changements de fichiers partagés entre agents.

## Commits
Utiliser des préfixes explicites : `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`.

## Avant revue
Exécuter les tests pertinents puis :

```bash
git status
git diff --check
git diff
```

Décrire l'objectif, les fichiers modifiés, les tests réalisés et les limites connues.

## Fusion
Ne pas fusionner ni supprimer une branche sans autorisation explicite. Ne pas utiliser `git reset --hard` ou `git clean -fd` sans autorisation explicite.
