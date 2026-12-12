# Modèle de données

> Modèle conceptuel proposé, non encore validé comme schéma SQL définitif.

## Stockage
- Mobile : SQLite/Drift pour le mode hors ligne.
- Serveur : PostgreSQL retenu comme base durable ; FastAPI en sera le
  seul propriétaire pour les données métier.
- Redis : cache et contexte temporaire, jamais seule copie des données durables.
- Firebase Authentication : identité.

## Entités proposées

### UserProfile
`id`, `firebase_uid`, `display_name` facultatif, `created_at`, `updated_at`.

### Cycle
`id`, `user_id`, `start_date`, `end_date` facultatif, `notes` facultatif, `source`, `created_at`, `updated_at`. Distinguer les dates déclarées des estimations.

### SymptomEntry
`id`, `user_id`, `recorded_at`, `symptom_code`, `severity`, `notes` facultatif, `source`, `created_at`, `updated_at`.

### Device
`id`, `user_id`, `device_label`, `firmware_version`, `paired_at`, `last_sync_at`, `status`. Éviter de conserver inutilement les identifiants matériels BLE.

### Measurement
`id`, `user_id`, `device_id`, `measured_at`, `measurement_type`, `value`, `unit`, `quality_status`, `data_origin`, `created_at`.

### Consent
`id`, `user_id`, `consent_type`, `granted`, `policy_version`, `updated_at`, `withdrawn_at` facultatif.

### Conversation et Message
Conserver les identifiants, rôles, horodatages et contenus nécessaires. Définir une durée de conservation et éviter les contenus sensibles dans les logs.

## Relations
Un utilisateur peut avoir plusieurs cycles, symptômes, appareils, mesures, consentements et conversations. Un appareil peut produire plusieurs mesures. Une conversation peut contenir plusieurs messages.

## Contraintes
- Clés primaires et étrangères.
- Contrôle d'accès par utilisateur à chaque requête.
- Horodatages cohérents (UTC côté serveur si possible).
- Index sur les identifiants de propriétaire et dates fréquemment interrogées.
- Collecter le minimum de données.
- Définir les règles de suppression et de conservation.

## Synchronisation
Les objets locaux synchronisables devraient avoir un identifiant stable, `created_at`, `updated_at` et un état de synchronisation. Définir explicitement la résolution des conflits ; ne jamais écraser silencieusement une saisie.

## Migrations
Aucune migration SQL n'est encore créée dans le squelette. Versionner les
migrations à venir, les tester avec des données fictives et prévoir une
sauvegarde avant toute migration de production.
