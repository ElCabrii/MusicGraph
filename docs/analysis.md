# Analyse des données — MusicGraph

## Résultats post-seed (exemple)

Snapshot exporté le 2026-06-26 dans [`data/graph-export.json`](../data/graph-export.json) :

| Métrique | Valeur |
|----------|--------|
| Artistes | 214 |
| Recordings | 487 |
| Releases | 436 |
| Labels | 90 |
| Genres | 30 |
| Relations PERFORMED | 415 |
| Relations FEATURED_ON | 453 |
| Relations COLLABORATED_WITH | 1007 |

**Top collaboration** : Beyoncé ↔ Jay-Z (21 morceaux communs).

**Top artistes par popularité interne** : Beyoncé et Jay-Z (61), SCH (51), Damso (53), Angèle (52).

## Métriques analysées

### Top artistes les plus connectés

Mesure : degré du nœud (nombre de relations entrantes + sortantes) et score de popularité interne (nombre de liens PERFORMED/FEATURED_ON).

Requête Cypher :
```cypher
MATCH (a:Artist)
OPTIONAL MATCH (a)-[r]-()
WITH a, count(r) AS degree
RETURN a ORDER BY degree DESC LIMIT 10
```

### Top collaborations

Paires d'artistes liées par `COLLABORATED_WITH`, triées par propriété `count` (nombre de morceaux communs).

### Top morceaux (ponts)

Recordings avec le plus d'artistes distincts liés — indicateur de morceaux qui connectent plusieurs artistes dans le graphe.

### Popularité des recordings

Score interne = nombre de liens `PERFORMED` + `FEATURED_ON` vers le recording, incrémenté à l'import.

### Chemins entre artistes

Endpoint `GET /api/graph/path?from={mbid}&to={mbid}` — algorithme `shortestPath` Cypher (profondeur max 6).  
Exemple : Beyoncé ↔ Jay-Z via collaborations directes ou enchaînées.

### Statistiques globales

Compteurs par type de nœud et de relation via `/api/stats/overview`.

## Export

Le script `npm run seed` (backend) génère un snapshot dans [`data/graph-export.json`](../data/graph-export.json).

## Limites connues

| Limite | Impact |
|--------|--------|
| Rate limit MusicBrainz (1 req/s) | Import lent (~1 min par artiste avec 50 morceaux) |
| Données MB incomplètes | Crédits ou dates manquantes → champs `null` |
| Heuristique regex collaborations | Faux positifs sur titres avec `&` ou `x` |
| Profondeur graphe limitée | `/api/graph` tronqué à 200 nœuds ; shortest path max 6 sauts |
| Enrichissement artistes secondaires | Quota de 10 lookups MB par import (configurable) |
| Cover art | Disponible uniquement si Cover Art Archive a une image front |

## Pistes d'amélioration

- Import asynchrone avec file d'attente et progression
- Cache Redis pour recherches fréquentes
- Tests automatisés sur mappers et détection collaborations
