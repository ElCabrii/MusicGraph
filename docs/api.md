# API Reference — MusicGraph

Base URL : `http://localhost:3000`

Format de réponse : `{ "data": T, "meta"?: { total, limit, offset } }`

## Recherche et import

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/search/artists?q={query}` | Recherche MusicBrainz (proxy) |
| POST | `/api/import/artists` | Body `{ "mbid": "..." }` — import dans Neo4j |

## Artistes

| Méthode | Endpoint |
|---------|----------|
| GET | `/api/artists` |
| GET | `/api/artists/:id` |
| GET | `/api/artists/:id/recordings` |
| GET | `/api/artists/:id/releases` |
| GET | `/api/artists/:id/collaborations` |

## Recordings

| Méthode | Endpoint |
|---------|----------|
| GET | `/api/recordings` |
| GET | `/api/recordings/:id` |
| GET | `/api/recordings/:id/artists` |
| GET | `/api/recordings/:id/releases` |

## Releases

| Méthode | Endpoint |
|---------|----------|
| GET | `/api/releases` |
| GET | `/api/releases/:id` |
| GET | `/api/releases/:id/recordings` |
| GET | `/api/releases/:id/artists` |

## Graphe

| Méthode | Endpoint |
|---------|----------|
| GET | `/api/graph?limit=200` |
| GET | `/api/graph/artists/:id` |
| GET | `/api/graph/collaborations` |
| GET | `/api/graph/path?from={mbid}&to={mbid}` |

`GET /api/graph/path` retourne le plus court chemin entre deux artistes (`{ nodes, links, length }`).  
Réponses : `400` si paramètres manquants ou identiques, `404` si aucun chemin trouvé (profondeur max 6).

## Statistiques

| Méthode | Endpoint |
|---------|----------|
| GET | `/api/stats/overview` |
| GET | `/api/stats/top-artists` |
| GET | `/api/stats/top-collaborations` |
| GET | `/api/stats/top-genres` |
| GET | `/api/stats/top-recordings` |

## Santé

| Méthode | Endpoint |
|---------|----------|
| GET | `/health` |
