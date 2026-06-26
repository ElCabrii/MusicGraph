# MusicGraph

Plateforme d'exploration des collaborations musicales construite à partir de données [MusicBrainz](https://musicbrainz.org/), stockées dans [Neo4j](https://neo4j.com/) et exposées via une API REST + interface web React.

> Énoncé pédagogique original : [docs/ENONCE.md](docs/ENONCE.md)

## Conformité au sujet

| Fonctionnalité | Statut |
|----------------|--------|
| Recherche + import MusicBrainz | ✅ |
| Modèle Neo4j complet (7 relations) | ✅ |
| Popularité artistes + recordings | ✅ |
| Détection collaborations | ✅ |
| API REST complète + `/api/graph/path` | ✅ |
| 7 pages frontend | ✅ |
| Cover art (backend + UI) | ✅ |
| Seed 10 artistes + export JSON | ✅ |
| Docker Compose | ✅ |
| Documentation technique | ✅ |

## Fonctionnalités

- Recherche d'artistes via MusicBrainz
- Import dans Neo4j avec déduplication par MBID
- Récupération des morceaux, releases, labels, genres, areas (`RELEASED_IN`)
- Détection des collaborations (crédits MB + heuristique titre)
- Visualisation graphe interactive + **chemin le plus court entre deux artistes**
- Statistiques : top artistes, collaborations, genres, morceaux-ponts
- Popularité interne sur artistes et morceaux

## Stack technique

- **Backend** : Node.js, Fastify, TypeScript, neo4j-driver
- **Frontend** : React, Vite, TypeScript, react-force-graph-2d
- **Base** : Neo4j 5
- **Infra** : Docker Compose

## Prérequis

- Docker et Docker Compose
- Node.js 20+ (développement local)

## Démarrage rapide

```bash
cp .env.example .env
docker compose up --build
```

Services :
- Frontend : http://localhost:5173
- Backend API : http://localhost:3000
- Neo4j Browser : http://localhost:7474

## Démo soutenance

1. **Recherche** : http://localhost:5173/search — chercher un artiste, cliquer Importer
2. **Fiche artiste** : onglets morceaux (popularité), releases (pochettes), collaborations
3. **Graphe** : section « Chemin entre deux artistes » — sélectionner Beyoncé → Jay-Z
4. **Stats** : http://localhost:5173/stats — top collaborations, morceaux-ponts
5. **Neo4j Browser** : `MATCH ()-[r:RELEASED_IN]->() RETURN r LIMIT 10`

## Développement local

### Backend

```bash
cd backend
cp ../.env.example .env
# Modifier NEO4J_URI=bolt://localhost:7687 si Neo4j tourne en local
npm install
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

### Seed (import artistes de démo)

```bash
cd backend
npm run seed
```

Génère aussi `data/graph-export.json`.

## Variables d'environnement

Voir [`.env.example`](.env.example).

| Variable | Description |
|----------|-------------|
| `NEO4J_URI` | URI Bolt Neo4j |
| `NEO4J_USER` / `NEO4J_PASSWORD` | Identifiants Neo4j |
| `MUSICBRAINZ_USER_AGENT` | User-Agent obligatoire pour l'API MB |
| `MUSICBRAINZ_RATE_LIMIT_MS` | Délai entre requêtes MB (défaut 1100) |
| `VITE_API_URL` | URL backend pour le frontend |

## Captures d'écran

| Page | Fichier |
|------|---------|
| Accueil + stats | [docs/screenshots/home.png](docs/screenshots/home.png) |
| Graphe + chemin | [docs/screenshots/graph-path.png](docs/screenshots/graph-path.png) |
| Fiche artiste | [docs/screenshots/artist-detail.png](docs/screenshots/artist-detail.png) |

## Documentation

- [Énoncé du projet](docs/ENONCE.md)
- [Modèle de données](docs/data-model.md)
- [Architecture](docs/architecture.md)
- [API Reference](docs/api.md)
- [Analyse data](docs/analysis.md)

## Structure du projet

```text
├── backend/          # API Fastify
├── frontend/         # SPA React
├── data/             # Seed + export graphe
├── docs/             # Documentation technique
├── docker-compose.yml
├── .env.example
└── README.md
```

## API principale

| Endpoint | Description |
|----------|-------------|
| `GET /api/search/artists?q=` | Recherche MusicBrainz |
| `POST /api/import/artists` | Import artiste |
| `GET /api/artists` | Liste artistes importés |
| `GET /api/graph` | Données graphe |
| `GET /api/graph/path?from=&to=` | Chemin le plus court entre artistes |
| `GET /api/stats/overview` | Statistiques globales |

Liste complète : [docs/api.md](docs/api.md).

## Licence

Projet académique B3 Dev & B3 Data.
