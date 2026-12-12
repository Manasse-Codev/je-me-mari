# Protocole bracelet – application

> Spécification de travail. Les UUID GATT et le format des paquets (objet plat dans `architecture.md` §4.3 vs tableau `measurements[]` ci-dessous) doivent être unifiés et validés avec le firmware avant implémentation.

## Architecture
Le bracelet agit comme périphérique BLE et serveur GATT. Le téléphone agit comme central BLE et client GATT. Flutter découvre le bracelet, s'abonne aux notifications, valide les paquets et les stocke localement avant synchronisation réseau.

## Matériel envisagé
- TMP117 : température.
- LIS3DH : accéléromètre.
- Seeed XIAO ESP32-C3 pour le prototype ; nRF52840 peut être évalué pour une version basse consommation.

La température au poignet est une température cutanée, sensible à l'environnement et au contact. Ce n'est pas une température corporelle clinique.

## Service GATT proposé
| Caractéristique | Usage | Propriété |
|---|---|---|
| `measurement` | Notifications de mesures | Notify |
| `device_info` | Version et capacités | Read |
| `control` | Commandes | Write |
| `status` | État et batterie si disponible | Read/Notify |

Les UUID définitifs doivent être générés une fois et partagés entre firmware, Flutter et documentation.

## Exemple de paquet illustratif

```json
{
  "schema_version": 1,
  "message_id": "unique-id",
  "sequence": 42,
  "timestamp": "2026-01-01T12:00:00Z",
  "measurements": [
    {
      "type": "skin_temperature",
      "value": 32.4,
      "unit": "Cel",
      "quality": "valid"
    }
  ],
  "data_origin": "real"
}
```

Les valeurs sont des exemples de format, pas des seuils médicaux.

## Fiabilité
Prévoir numéros de séquence, détection des doublons, gestion des paquets incomplets, mise en mémoire tampon, reconnexion et reprise de synchronisation. Une donnée ne doit être considérée comme durable qu'après enregistrement local confirmé.

## Cycle de connexion
1. Scanner les appareils compatibles.
2. Identifier le service attendu.
3. Connecter et découvrir les caractéristiques.
4. Lire version et capacités.
5. S'abonner aux notifications.
6. Valider et stocker les mesures.
7. Synchroniser lorsque le réseau est disponible.
8. Gérer déconnexion, reconnexion et désappairage.

## Sécurité et tests
Limiter les données diffusées dans les annonces BLE, évaluer le chiffrement et l'appairage, valider toutes les données reçues. Tester sur de vrais appareils Android et iOS, notamment la reconnexion, les pertes de paquets, le fonctionnement en arrière-plan et la consommation. Marquer explicitement les données simulées.
