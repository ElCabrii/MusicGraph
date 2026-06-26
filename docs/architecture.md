# Architecture — MusicGraph

## Vue d'ensemble

MusicGraph est une application full-stack composée de trois services Docker :

- **Frontend** (React + Vite) — interface utilisateur
- **Backend** (Fastify + TypeScript) — API REST, intégration MusicBrainz, persistance Neo4j
- **Neo4j 5** — base graphe

## Flux d'import

```mermaid
sequenceDiagram
    participant UI as Frontend
    participant API as Backend
    participant MB as MusicBrainz
    participant DB as Neo4j

    UI->>API: POST /api/import/artists {mbid}
    API->>MB: GET /artist/{mbid}?inc=genres+tags+aliases
    API->>DB: MERGE Artist + genres
    API->>MB: GET /recording?artist={mbid} (paginé)
    loop Pour chaque recording
        opt Collaborations suspectées
            API->>MB: GET /recording/{mbid}?inc=artist-rels
        end
        API->>DB: MERGE Recording + collaborations
    end
    API->>MB: GET /release?artist={mbid}&status=official (paginé)
    loop Pour chaque release
        API->>DB: MERGE Release + Label
        opt Tracklist absente du browse
            API->>MB: GET /release/{mbid}?inc=recordings+media
        end
        API->>DB: Lier Recording-[:APPEARS_ON]->Release
    end
    API->>UI: Résultat import
```

## Choix techniques

| Composant | Choix | Justification |
|-----------|-------|---------------|
| Backend | Fastify + TypeScript | Performant, typage fort, écosystème Node |
| Frontend | React + Vite | SPA rapide, routing client |
| Graphe | Neo4j 5 | Modèle natif pour relations artistes/collaborations |
| Source | MusicBrainz WS/2 | API ouverte, MBID stables |
| Viz | react-force-graph-2d | Visualisation interactive légère |

## Rate limiting MusicBrainz

Le client HTTP applique un délai minimum de 1,1 s entre requêtes, un cache court (60 s) sur les recherches, et la pagination browse (`offset`/`limit`, max 100 par page) conformément à la doc MusicBrainz.

## Structure du code backend

```text
backend/src/
├── config.ts
├── db/           # Driver Neo4j + migrations
├── musicbrainz/  # Client API + mappers
├── repositories/ # Requêtes Cypher (graph + stats)
├── services/     # Import + collaboration
├── routes/       # Endpoints REST
└── scripts/      # Seed
```
