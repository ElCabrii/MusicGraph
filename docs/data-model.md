# Modèle de données Neo4j — MusicGraph

## Nœuds

| Label | Identifiant unique | Propriétés principales |
|-------|-------------------|------------------------|
| `Artist` | `mbid` | name, type, country, gender, beginDate, endDate, disambiguation, popularity |
| `Recording` | `mbid` | title, length, firstReleaseDate, popularity, source |
| `Release` | `mbid` | title, date, country, status, releaseType, coverArtUrl |
| `Label` | `mbid` | name, country |
| `Genre` | `name` | — |
| `Area` | `mbid` | name, type |

## Relations

```text
(:Artist)-[:PERFORMED]->(:Recording)
(:Artist)-[:FEATURED_ON]->(:Recording)
(:Artist)-[:COLLABORATED_WITH]-(:Artist)   // propriété count
(:Recording)-[:APPEARS_ON]->(:Release)
(:Release)-[:RELEASED_BY]->(:Label)
(:Artist)-[:ASSOCIATED_WITH_GENRE]->(:Genre)
(:Artist)-[:FROM_AREA]->(:Area)
(:Release)-[:RELEASED_IN]->(:Area)
```

## Diagramme

```mermaid
erDiagram
    Artist ||--o{ Recording : PERFORMED
    Artist ||--o{ Recording : FEATURED_ON
    Artist ||--o{ Artist : COLLABORATED_WITH
    Recording ||--o{ Release : APPEARS_ON
    Release ||--o{ Label : RELEASED_BY
    Artist ||--o{ Genre : ASSOCIATED_WITH_GENRE
    Artist ||--o{ Area : FROM_AREA
    Release ||--o{ Area : RELEASED_IN
```

## Déduplication

Tous les nœuds avec `mbid` utilisent `MERGE` sur cette propriété, avec des contraintes `UNIQUE` créées au démarrage du backend.

## Areas de type pays (RELEASED_IN)

Quand MusicBrainz ne fournit qu'un code pays ISO sur une release (`country: "FR"`), le nœud `Area` est créé avec un MBID synthétique `iso-{code}` (ex. `iso-FR`), `name` = code pays, `type` = `Country`. La relation `(:Release)-[:RELEASED_IN]->(:Area)` est créée à l'import.

## Détection des collaborations

1. **Crédits MusicBrainz** : plusieurs artistes sur un même enregistrement.
2. **Heuristique titre** : `feat.`, `featuring`, `ft.`, `avec`, `x`, `&`.
3. **Relation dérivée** : paires d'artistes sur un même morceau → `COLLABORATED_WITH` avec compteur incrémenté.
