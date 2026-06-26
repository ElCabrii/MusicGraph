import { getSession, nodeToObject, toInt } from '../db/neo4j.js';
import type {
  CollaborationPair,
  GraphLink,
  GraphNode,
  PathResult,
  StatsOverview,
  TopRecording,
} from '../types.js';
import type { ArtistNode } from '../types.js';

export async function getFullGraph(limit = 200): Promise<{ nodes: GraphNode[]; links: GraphLink[] }> {
  const session = getSession();
  try {
    const nodeResult = await session.run(
      `MATCH (n)
       WHERE n:Artist OR n:Recording OR n:Release
       RETURN DISTINCT {
         id: n.mbid,
         label: coalesce(n.name, n.title),
         type: labels(n)[0]
       } AS node
       LIMIT $limit`,
      { limit: toInt(limit) },
    );

    const nodes = nodeResult.records.map((r) => r.get('node') as GraphNode);
    const nodeIds = nodes.map((n) => n.id);

    if (nodeIds.length === 0) {
      return { nodes: [], links: [] };
    }

    const linkResult = await session.run(
      `MATCH (a)-[r]->(b)
       WHERE a.mbid IN $nodeIds AND b.mbid IN $nodeIds
         AND type(r) IN ['PERFORMED','FEATURED_ON','COLLABORATED_WITH','APPEARS_ON']
       RETURN DISTINCT {source: a.mbid, target: b.mbid, type: type(r)} AS link`,
      { nodeIds },
    );

    const links = linkResult.records.map((r) => r.get('link') as GraphLink);
    return { nodes, links };
  } finally {
    await session.close();
  }
}

export async function getArtistNeighborhood(
  mbid: string,
  depth = 2,
): Promise<{ nodes: GraphNode[]; links: GraphLink[] }> {
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH path = (center:Artist {mbid: $mbid})-[*1..${depth}]-(connected)
       WHERE connected:Artist OR connected:Recording OR connected:Release
       WITH collect(DISTINCT center) + collect(DISTINCT connected) AS allNodes
       UNWIND allNodes AS n
       WITH collect(DISTINCT {
         id: n.mbid,
         label: coalesce(n.name, n.title),
         type: labels(n)[0]
       }) AS nodeList
       MATCH (a)-[r]->(b)
       WHERE a.mbid IN [n IN nodeList | n.id] AND b.mbid IN [n IN nodeList | n.id]
         AND type(r) IN ['PERFORMED','FEATURED_ON','COLLABORATED_WITH','APPEARS_ON']
       RETURN nodeList AS nodes,
              collect(DISTINCT {source: a.mbid, target: b.mbid, type: type(r)}) AS links`,
      { mbid },
    );

    if (result.records.length === 0) {
      return { nodes: [], links: [] };
    }

    return {
      nodes: result.records[0].get('nodes') as GraphNode[],
      links: result.records[0].get('links') as GraphLink[],
    };
  } finally {
    await session.close();
  }
}

export async function getCollaborationGraph(): Promise<{ nodes: GraphNode[]; links: GraphLink[] }> {
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH (a1:Artist)-[c:COLLABORATED_WITH]-(a2:Artist)
       WHERE a1.mbid < a2.mbid
       WITH collect(DISTINCT {id: a1.mbid, label: a1.name, type: 'Artist'}) +
            collect(DISTINCT {id: a2.mbid, label: a2.name, type: 'Artist'}) AS nodeList,
            collect(DISTINCT {source: a1.mbid, target: a2.mbid, type: 'COLLABORATED_WITH', count: c.count}) AS linkList
       RETURN nodeList AS nodes, linkList AS links`,
    );

    if (result.records.length === 0) {
      return { nodes: [], links: [] };
    }

    return {
      nodes: result.records[0].get('nodes') as GraphNode[],
      links: (result.records[0].get('links') as GraphLink[]),
    };
  } finally {
    await session.close();
  }
}

export async function getStatsOverview(): Promise<StatsOverview> {
  const session = getSession();
  try {
    const result = await session.run(`
      OPTIONAL MATCH (a:Artist)
      WITH count(a) AS artists
      OPTIONAL MATCH (rec:Recording)
      WITH artists, count(rec) AS recordings
      OPTIONAL MATCH (rel:Release)
      WITH artists, recordings, count(rel) AS releases
      OPTIONAL MATCH (l:Label)
      WITH artists, recordings, releases, count(l) AS labels
      OPTIONAL MATCH (g:Genre)
      WITH artists, recordings, releases, labels, count(g) AS genres
      OPTIONAL MATCH ()-[p:PERFORMED]->()
      WITH artists, recordings, releases, labels, genres, count(p) AS performedRelations
      OPTIONAL MATCH ()-[f:FEATURED_ON]->()
      WITH artists, recordings, releases, labels, genres, performedRelations, count(f) AS featuredRelations
      OPTIONAL MATCH ()-[c:COLLABORATED_WITH]->()
      RETURN artists, recordings, releases, labels, genres, performedRelations, featuredRelations, count(c) AS collaborationRelations
    `);

    const record = result.records[0];
    if (!record) {
      return {
        artists: 0,
        recordings: 0,
        releases: 0,
        labels: 0,
        genres: 0,
        performedRelations: 0,
        featuredRelations: 0,
        collaborationRelations: 0,
      };
    }

    return {
      artists: record.get('artists').toNumber(),
      recordings: record.get('recordings').toNumber(),
      releases: record.get('releases').toNumber(),
      labels: record.get('labels').toNumber(),
      genres: record.get('genres').toNumber(),
      performedRelations: record.get('performedRelations').toNumber(),
      featuredRelations: record.get('featuredRelations').toNumber(),
      collaborationRelations: record.get('collaborationRelations').toNumber(),
    };
  } finally {
    await session.close();
  }
}

export async function getTopArtists(limit = 10): Promise<ArtistNode[]> {
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH (a:Artist)
       OPTIONAL MATCH (a)-[r]-()
       WITH a, count(r) AS degree
       RETURN a ORDER BY degree DESC, a.popularity DESC LIMIT $limit`,
      { limit: toInt(limit) },
    );
    return result.records.map((r) => nodeToObject(r.get('a').properties) as ArtistNode);
  } finally {
    await session.close();
  }
}

export async function getTopCollaborations(limit = 10): Promise<CollaborationPair[]> {
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH (a1:Artist)-[c:COLLABORATED_WITH]-(a2:Artist)
       WHERE a1.mbid < a2.mbid
       RETURN a1, a2, coalesce(c.count, 1) AS count
       ORDER BY count DESC LIMIT $limit`,
      { limit: toInt(limit) },
    );
    return result.records.map((r) => ({
      artist1: nodeToObject(r.get('a1').properties) as ArtistNode,
      artist2: nodeToObject(r.get('a2').properties) as ArtistNode,
      count: typeof r.get('count') === 'object' ? r.get('count').toNumber() : Number(r.get('count')),
    }));
  } finally {
    await session.close();
  }
}

export async function getTopGenres(limit = 10): Promise<Array<{ name: string; count: number }>> {
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH (a:Artist)-[:ASSOCIATED_WITH_GENRE]->(g:Genre)
       RETURN g.name AS name, count(a) AS count
       ORDER BY count DESC LIMIT $limit`,
      { limit: toInt(limit) },
    );
    return result.records.map((r) => ({
      name: r.get('name') as string,
      count: r.get('count').toNumber(),
    }));
  } finally {
    await session.close();
  }
}

export async function getTopRecordings(limit = 10): Promise<TopRecording[]> {
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH (a:Artist)-[:PERFORMED|FEATURED_ON]->(r:Recording)
       WITH r, count(DISTINCT a) AS artistCount
       RETURN r.mbid AS mbid, r.title AS title, artistCount
       ORDER BY artistCount DESC LIMIT $limit`,
      { limit: toInt(limit) },
    );
    return result.records.map((r) => ({
      mbid: r.get('mbid') as string,
      title: r.get('title') as string,
      artistCount: r.get('artistCount').toNumber(),
    }));
  } finally {
    await session.close();
  }
}

export async function getShortestPath(
  fromMbid: string,
  toMbid: string,
  maxDepth = 6,
): Promise<PathResult | null> {
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH (a:Artist {mbid: $from}), (b:Artist {mbid: $to}),
            path = shortestPath((a)-[*..${maxDepth}]-(b))
       RETURN path`,
      { from: fromMbid, to: toMbid },
    );

    if (result.records.length === 0) return null;

    const path = result.records[0].get('path');
    if (!path) return null;

    const nodes: GraphNode[] = [];
    const links: GraphLink[] = [];
    const seenNodeIds = new Set<string>();

    for (const segment of path.segments) {
      for (const node of [segment.start, segment.end]) {
        const props = node.properties as Record<string, string>;
        const id = props.mbid;
        if (!id || seenNodeIds.has(id)) continue;
        seenNodeIds.add(id);
        nodes.push({
          id,
          label: props.name ?? props.title ?? id,
          type: node.labels[0] ?? 'Unknown',
        });
      }

      const rel = segment.relationship;
      const startProps = segment.start.properties as Record<string, string>;
      const endProps = segment.end.properties as Record<string, string>;
      links.push({
        source: startProps.mbid,
        target: endProps.mbid,
        type: rel.type,
      });
    }

    return { nodes, links, length: path.length };
  } finally {
    await session.close();
  }
}

export async function exportGraphData(): Promise<Record<string, unknown>> {
  const overview = await getStatsOverview();
  const topArtists = await getTopArtists(10);
  const topCollaborations = await getTopCollaborations(10);
  const topGenres = await getTopGenres(10);
  const topRecordings = await getTopRecordings(10);
  const graph = await getFullGraph(500);

  return {
    exportedAt: new Date().toISOString(),
    overview,
    topArtists,
    topCollaborations,
    topGenres,
    topRecordings,
    graph,
  };
}
