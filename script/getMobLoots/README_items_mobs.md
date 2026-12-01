# Scripts de récupération Items → Mobs (Chemin Inverse)

## 📋 Description

Ces scripts permettent de récupérer les mobs qui drop certains items en utilisant le chemin inverse :
1. Récupérer les items depuis l'encyclopédie Wakfu
2. Pour chaque item, récupérer la page item pour voir quels mobs le drop

Cela est utile pour compléter les données quand l'encyclopédie des monstres n'est pas à jour.

## 🔄 Flux de travail

### Phase 1 : Téléchargement (`download_items_mobs.ps1`)

```powershell
.\download_items_mobs.ps1
```

**Ce que fait ce script :**
- Récupère les IDs de tous les items depuis la page d'encyclopédie (13 pages)
- Télécharge la page HTML de chaque item
- Logs détaillés avec estimation du temps restant
- Pause aléatoire de 3-5 secondes entre chaque requête (pour éviter le ban)
- Reprend automatiquement si interrompu (fichiers déjà téléchargés ignorés)

**Résultats :**
- `data_items/item_ids.json` - Liste des IDs des items
- `data_items/item_XXXX/item.html` - Page HTML de chaque item

### Phase 2 : Traitement (`process_items_mobs.ps1`)

```powershell
.\process_items_mobs.ps1
```

**Ce que fait ce script :**
- Extrait les IDs des items depuis les fichiers HTML
- Pour chaque item, extrait les IDs des mobs qui le drop
- Génère un fichier JSON avec le mapping item → mobs
- Ajoute les drops manquants aux monstres existants, sans supprimer leurs drops, noms ou gfxId
- Signale les IDs de monstres absents du fichier cible, sans créer de données incomplètes

**Résultats :**
- `items_mobs_mapping.json` - Mapping items et mobs (format JSON)
- `monstres_drops_gfx_names.json` - Fichier des monstres enrichi directement

## 📊 Format de sortie

Le fichier `items_mobs_mapping.json` contient un tableau d'objets avec cette structure :

```json
[
  {
    "itemId": 17759,
    "name": "Ceinture Sauvage",
    "mobIds": [12345, 67890, 11111]
  },
  ...
]
```

## ⚙️ Configuration

Les scripts sont pré-configurés pour :
- **Niveau des items** : 55-65
- **Rareté** : Rare (2) et Épique (3)
- **Nombre de pages** : 13 pages
- **Délai entre requêtes** : 3-5 secondes (aléatoire)

Pour modifier les filtres, éditez la ligne `$baseListUrl` dans `download_items_mobs.ps1`

## 🔍 Logs et progrès

Les deux scripts affichent :
- ✓ Nombre de fichiers traités
- ⚠ Avertissements (fichiers manquants, données incomplètes)
- ❌ Erreurs (problèmes de connexion, etc.)
- ⏱️ Temps écoulé, temps restant estimé, heure d'arrivée

Exemple de log :
```
[PHASE 2] [1 / 450] Item 17759 — GET https://www.wakfu.com/fr/mmorpg/encyclopedie/armures/17759
  → Écoulé: 00:00:12 | Moy/item: 2.45s | Restant: 18m23s | ETA: 19:50
[PHASE 2] ✓ Item 17759 — OK (45.23 Ko)
```

## 💡 Utilisation avec monstres_drops_gfx_names.json

Le script de traitement enrichit directement ce fichier. Il peut être relancé sans
ajouter de doublons. Si `process.ps1` est relancé ensuite, il régénère le fichier
des monstres : relancez alors `process_items_mobs.ps1` pour réappliquer les ajouts.

### Compléter les noms manquants des monstres

```powershell
.\complete_mob_names.ps1
```

Le script lit d'abord les pages `data/<id>/<langue>.html` disponibles. Si une
page manque ou ne contient pas de nom, il consulte l'encyclopédie pour cette
langue, avec une pause aléatoire de 3 à 5 secondes entre les requêtes. Il
complète uniquement les noms vides dans `monstres_drops_gfx_names.json`,
sans modifier les noms existants, drops ou gfxId. Les noms introuvables et les
erreurs sont signalés ; le script peut être relancé après correction.

## 🛡️ Protection contre le ban

- ✅ Pause aléatoire de 3-5 secondes entre chaque requête
- ✅ User-Agent standard (PowerShell)
- ✅ Pas de parallélisation (requêtes séquentielles)
- ✅ Respect du délai entre pages

## 🔧 Troubleshooting

### "ERREUR : fichier introuvable"
→ Assurez-vous d'avoir exécuté `download_items_mobs.ps1` avant `process_items_mobs.ps1`

### "ERREUR : item_ids.json"
→ Le script de téléchargement n'a pas pu récupérer les items. Vérifiez votre connexion Internet.

### "Beaucoup d'avertissements"
→ Certains fichiers HTML peuvent être corrompus. Supprimez le dossier `data_items` et relancez.

### "Le script met très longtemps"
→ C'est normal ! Avec 450 items × 3-5 secondes par item = environ 37-62 minutes.

## 📝 Notes

- Les scripts sont idiompts : ils peuvent être interrompus et relancés sans télécharger à nouveau les fichiers présents
- Tous les fichiers sont encodés en UTF-8
- Les fichiers JSON sont lisibles et peuvent être éditées à la main si nécessaire
