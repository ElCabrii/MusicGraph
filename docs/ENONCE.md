# MusicGraph — Énoncé du projet

> Document pédagogique original du sujet B3 Dev & B3 Data.  
> La documentation d'installation et d'utilisation se trouve dans le [README](../README.md).

## Contexte

La musique est un réseau de collaborations : artistes, featuring, labels, genres, sorties par pays. [MusicBrainz](https://musicbrainz.org/) est une base de données ouverte qui modélise ces entités et leurs relations.

**MusicGraph** est une plateforme d'exploration qui :

1. interroge l'API MusicBrainz pour rechercher et importer des artistes ;
2. stocke les données dans un graphe **Neo4j** ;
3. expose une **API REST** et une **interface web** pour explorer collaborations, statistiques et chemins dans le graphe.

## Problématique

Comment représenter et interroger le réseau musical d'un artiste (et au-delà) pour répondre aux questions suivantes ?

- Quels sont les morceaux d'un artiste ?
- Avec quels artistes collabore-t-il (featuring, crédits) ?
- Quelles sont ses releases (albums, singles) ?
- Quels artistes sont les plus connectés dans le graphe ?
- Quels genres dominent ?
- **Quels chemins relient deux artistes ?**
- Quels morceaux font office de « ponts » entre plusieurs artistes ?

## Livrables attendus

```text
musicgraph/
├── backend/          # API REST
├── frontend/         # Interface web
├── data/             # Jeu de données (seed, export)
├── docs/             # Documentation technique
├── docker-compose.yml
├── README.md
└── .env.example
```

**Stack imposée** : backend Node.js, frontend web, base Neo4j, Docker Compose.

## Fonctionnalités minimales

### 1. Recherche et import

- Recherche d'artistes via MusicBrainz (nom, MBID, pays, type, date de début, score).
- Import d'un artiste dans Neo4j avec **déduplication par MBID** (`MERGE`).

### 2. Morceaux (`Recording`)

Propriétés : `mbid`, titre, durée, date de première sortie, source.  
**Score de popularité interne** : nombre de liens `PERFORMED` / `FEATURED_ON` sur le morceau.

### 3. Releases

Propriétés : `mbid`, titre, date, pays, statut, type.  
**Bonus** : image de couverture via Cover Art Archive.

### 4. Collaborations

Détection via :

- crédits MusicBrainz sur les enregistrements ;
- heuristiques sur les titres (`feat.`, `featuring`, `ft.`, `avec`, `x`, `&`) ;
- relations dérivées `COLLABORATED_WITH` entre paires d'artistes.

### 5. Interface web (7 pages)

| Page | Contenu |
|------|---------|
| Accueil | Présentation, liens rapides, stats globales |
| Recherche | Résultats MusicBrainz + bouton Importer |
| Liste artistes | Artistes importés dans Neo4j |
| Détail artiste | Fiche + onglets morceaux / releases / collaborations |
| Morceaux | Liste globale des recordings |
| Graphe | Visualisation interactive + chemins entre artistes |
| Statistiques | Top artistes, collaborations, genres, morceaux-ponts |

### 6. Partie Data

Analyses à documenter :

- top artistes les plus connectés ;
- top collaborations (paires + nombre de morceaux communs) ;
- top morceaux « ponts » ;
- top genres ;
- statistiques globales (compteurs nœuds / relations) ;
- limites du graphe et de la qualité des données.

## Modèle Neo4j

### Nœuds

`Artist`, `Recording`, `Release`, `Label`, `Genre`, `Area`

### Relations

```text
(:Artist)-[:PERFORMED]->(:Recording)
(:Artist)-[:FEATURED_ON]->(:Recording)
(:Artist)-[:COLLABORATED_WITH]-(:Artist)
(:Recording)-[:APPEARS_ON]->(:Release)
(:Release)-[:RELEASED_BY]->(:Label)
(:Artist)-[:ASSOCIATED_WITH_GENRE]->(:Genre)
(:Artist)-[:FROM_AREA]->(:Area)
(:Release)-[:RELEASED_IN]->(:Area)
```

## API REST (liste obligatoire)

| Méthode | Endpoint |
|---------|----------|
| GET | `/api/search/artists?q=` |
| POST | `/api/import/artists` |
| GET | `/api/artists`, `/api/artists/:id` |
| GET | `/api/artists/:id/recordings`, `/releases`, `/collaborations` |
| GET | `/api/recordings`, `/api/recordings/:id` |
| GET | `/api/releases`, `/api/releases/:id` |
| GET | `/api/graph`, `/api/graph/artists/:id`, `/api/graph/collaborations` |
| GET | `/api/graph/path?from=&to=` |
| GET | `/api/stats/overview`, `/top-artists`, `/top-collaborations`, `/top-genres` |

## Jeu de données initial

Importer au minimum ces 10 artistes (voir `data/seed-artists.json`) :

Daft Punk, Beyoncé, Jay-Z, Kendrick Lamar, Angèle, Stromae, Ninho, Damso, SCH, PNL.

## Règles de qualité

| Règle | Attendu |
|-------|---------|
| Déduplication | MBID + contraintes `UNIQUE` + `MERGE` |
| Normalisation | Mappers dédiés, dates ISO, codes pays |
| Erreurs API | Gestion 404, 429, 502 |
| Rate limit MB | 1 requête / seconde maximum |
| Données manquantes | Champs optionnels, affichage « N/A » |

## Critères d'évaluation (indicatif)

| Critère | Points |
|---------|--------|
| Modèle Neo4j et import | /10 |
| API REST | /5 |
| Interface web | /5 |
| Intégration MusicBrainz | /5 |
| Partie Data (analyses, limites) | /5 |
| Présentation orale | /5 |
| **Total** | **/30** |

## Documentation attendue

- `README.md` : installation, utilisation, captures d'écran
- `docs/data-model.md` : schéma Neo4j
- `docs/architecture.md` : architecture et flux d'import
- `docs/api.md` : référence des endpoints
- `docs/analysis.md` : analyses, résultats, limites
