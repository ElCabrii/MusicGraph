import { getSession, nodeToObject, toInt } from '../db/neo4j.js';
import type {
  AreaNode,
  ArtistNode,
  GenreNode,
  LabelNode,
  RecordingNode,
  ReleaseNode,
} from '../types.js';

export async function mergeArtist(artist: ArtistNode): Promise<void> {
  const session = getSession();
  try {
    await session.run(
      `MERGE (a:Artist {mbid: $mbid})
       SET a.name = $name, a.type = $type, a.country = $country,
           a.gender = $gender, a.beginDate = $beginDate, a.endDate = $endDate,
           a.disambiguation = $disambiguation, a.popularity = coalesce(a.popularity, 0)`,
      artist,
    );
  } finally {
    await session.close();
  }
}

export async function mergeRecording(recording: RecordingNode): Promise<void> {
  const session = getSession();
  try {
    await session.run(
      `MERGE (r:Recording {mbid: $mbid})
       SET r.title = $title, r.length = $length, r.firstReleaseDate = $firstReleaseDate,
           r.popularity = coalesce(r.popularity, 0), r.source = $source`,
      recording,
    );
  } finally {
    await session.close();
  }
}

export async function mergeRelease(release: ReleaseNode): Promise<void> {
  const session = getSession();
  try {
    await session.run(
      `MERGE (r:Release {mbid: $mbid})
       SET r.title = $title, r.date = $date, r.country = $country,
           r.status = $status, r.releaseType = $releaseType, r.coverArtUrl = $coverArtUrl`,
      release,
    );
  } finally {
    await session.close();
  }
}

export async function mergeLabel(label: LabelNode): Promise<void> {
  const session = getSession();
  try {
    await session.run(
      `MERGE (l:Label {mbid: $mbid})
       SET l.name = $name, l.country = $country`,
      label,
    );
  } finally {
    await session.close();
  }
}

export async function mergeGenre(genre: GenreNode): Promise<void> {
  const session = getSession();
  try {
    await session.run(
      `MERGE (g:Genre {name: $name})`,
      genre,
    );
  } finally {
    await session.close();
  }
}

export async function mergeArea(area: AreaNode): Promise<void> {
  const session = getSession();
  try {
    await session.run(
      `MERGE (a:Area {mbid: $mbid})
       SET a.name = $name, a.type = $type`,
      area,
    );
  } finally {
    await session.close();
  }
}

export async function linkArtistRecording(
  artistMbid: string,
  recordingMbid: string,
  relation: 'PERFORMED' | 'FEATURED_ON',
): Promise<void> {
  const session = getSession();
  try {
    await session.run(
      `MATCH (a:Artist {mbid: $artistMbid}), (r:Recording {mbid: $recordingMbid})
       MERGE (a)-[rel:${relation}]->(r)`,
      { artistMbid, recordingMbid },
    );
  } finally {
    await session.close();
  }
}

export async function linkCollaboration(artist1Mbid: string, artist2Mbid: string): Promise<void> {
  const session = getSession();
  try {
    await session.run(
      `MATCH (a1:Artist {mbid: $artist1Mbid}), (a2:Artist {mbid: $artist2Mbid})
       MERGE (a1)-[c:COLLABORATED_WITH]-(a2)
       ON CREATE SET c.count = 1
       ON MATCH SET c.count = coalesce(c.count, 0) + 1`,
      { artist1Mbid, artist2Mbid },
    );
  } finally {
    await session.close();
  }
}

export async function linkRecordingRelease(recordingMbid: string, releaseMbid: string): Promise<void> {
  const session = getSession();
  try {
    await session.run(
      `MATCH (rec:Recording {mbid: $recordingMbid}), (rel:Release {mbid: $releaseMbid})
       MERGE (rec)-[:APPEARS_ON]->(rel)`,
      { recordingMbid, releaseMbid },
    );
  } finally {
    await session.close();
  }
}

export async function linkReleaseLabel(releaseMbid: string, labelMbid: string): Promise<void> {
  const session = getSession();
  try {
    await session.run(
      `MATCH (r:Release {mbid: $releaseMbid}), (l:Label {mbid: $labelMbid})
       MERGE (r)-[:RELEASED_BY]->(l)`,
      { releaseMbid, labelMbid },
    );
  } finally {
    await session.close();
  }
}

export async function linkArtistGenre(artistMbid: string, genreName: string): Promise<void> {
  const session = getSession();
  try {
    await session.run(
      `MATCH (a:Artist {mbid: $artistMbid})
       MERGE (g:Genre {name: $genreName})
       MERGE (a)-[:ASSOCIATED_WITH_GENRE]->(g)`,
      { artistMbid, genreName },
    );
  } finally {
    await session.close();
  }
}

export async function linkArtistArea(artistMbid: string, areaMbid: string): Promise<void> {
  const session = getSession();
  try {
    await session.run(
      `MATCH (a:Artist {mbid: $artistMbid}), (ar:Area {mbid: $areaMbid})
       MERGE (a)-[:FROM_AREA]->(ar)`,
      { artistMbid, areaMbid },
    );
  } finally {
    await session.close();
  }
}

export async function linkReleaseArea(releaseMbid: string, areaMbid: string): Promise<void> {
  const session = getSession();
  try {
    await session.run(
      `MATCH (r:Release {mbid: $releaseMbid}), (a:Area {mbid: $areaMbid})
       MERGE (r)-[:RELEASED_IN]->(a)`,
      { releaseMbid, areaMbid },
    );
  } finally {
    await session.close();
  }
}

export async function incrementArtistPopularity(artistMbid: string): Promise<void> {
  const session = getSession();
  try {
    await session.run(
      `MATCH (a:Artist {mbid: $artistMbid})
       SET a.popularity = coalesce(a.popularity, 0) + 1`,
      { artistMbid },
    );
  } finally {
    await session.close();
  }
}

export async function incrementRecordingPopularity(recordingMbid: string): Promise<void> {
  const session = getSession();
  try {
    await session.run(
      `MATCH (r:Recording {mbid: $recordingMbid})
       SET r.popularity = coalesce(r.popularity, 0) + 1`,
      { recordingMbid },
    );
  } finally {
    await session.close();
  }
}

export async function getArtistByMbid(mbid: string): Promise<ArtistNode | null> {
  const session = getSession();
  try {
    const result = await session.run('MATCH (a:Artist {mbid: $mbid}) RETURN a', { mbid });
    if (result.records.length === 0) return null;
    return nodeToObject(result.records[0].get('a').properties) as ArtistNode;
  } finally {
    await session.close();
  }
}

export async function getAllArtists(limit = 100, offset = 0): Promise<ArtistNode[]> {
  const session = getSession();
  try {
    const result = await session.run(
      'MATCH (a:Artist) RETURN a ORDER BY a.name SKIP $offset LIMIT $limit',
      { limit: toInt(limit), offset: toInt(offset) },
    );
    return result.records.map((r) => nodeToObject(r.get('a').properties) as ArtistNode);
  } finally {
    await session.close();
  }
}

export async function countArtists(): Promise<number> {
  const session = getSession();
  try {
    const result = await session.run('MATCH (a:Artist) RETURN count(a) AS c');
    return result.records[0].get('c').toNumber();
  } finally {
    await session.close();
  }
}

export async function getRecordingsByArtist(mbid: string): Promise<RecordingNode[]> {
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH (a:Artist {mbid: $mbid})-[:PERFORMED|FEATURED_ON]->(r:Recording)
       RETURN DISTINCT r ORDER BY r.title`,
      { mbid },
    );
    return result.records.map((r) => nodeToObject(r.get('r').properties) as RecordingNode);
  } finally {
    await session.close();
  }
}

export async function getAllRecordings(limit = 100, offset = 0): Promise<RecordingNode[]> {
  const session = getSession();
  try {
    const result = await session.run(
      'MATCH (r:Recording) RETURN r ORDER BY r.title SKIP $offset LIMIT $limit',
      { limit: toInt(limit), offset: toInt(offset) },
    );
    return result.records.map((r) => nodeToObject(r.get('r').properties) as RecordingNode);
  } finally {
    await session.close();
  }
}

export async function getRecordingByMbid(mbid: string): Promise<RecordingNode | null> {
  const session = getSession();
  try {
    const result = await session.run('MATCH (r:Recording {mbid: $mbid}) RETURN r', { mbid });
    if (result.records.length === 0) return null;
    return nodeToObject(result.records[0].get('r').properties) as RecordingNode;
  } finally {
    await session.close();
  }
}

export async function getArtistsByRecording(mbid: string): Promise<ArtistNode[]> {
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH (a:Artist)-[:PERFORMED|FEATURED_ON]->(r:Recording {mbid: $mbid})
       RETURN DISTINCT a ORDER BY a.name`,
      { mbid },
    );
    return result.records.map((r) => nodeToObject(r.get('a').properties) as ArtistNode);
  } finally {
    await session.close();
  }
}

export async function getReleasesByRecording(mbid: string): Promise<ReleaseNode[]> {
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH (r:Recording {mbid: $mbid})-[:APPEARS_ON]->(rel:Release)
       RETURN DISTINCT rel ORDER BY rel.date DESC`,
      { mbid },
    );
    return result.records.map((r) => nodeToObject(r.get('rel').properties) as ReleaseNode);
  } finally {
    await session.close();
  }
}

export async function getReleasesByArtist(mbid: string): Promise<ReleaseNode[]> {
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH (a:Artist {mbid: $mbid})-[:PERFORMED|FEATURED_ON]->(:Recording)-[:APPEARS_ON]->(rel:Release)
       RETURN DISTINCT rel ORDER BY rel.date DESC`,
      { mbid },
    );
    return result.records.map((r) => nodeToObject(r.get('rel').properties) as ReleaseNode);
  } finally {
    await session.close();
  }
}

export async function getAllReleases(limit = 100, offset = 0): Promise<ReleaseNode[]> {
  const session = getSession();
  try {
    const result = await session.run(
      'MATCH (r:Release) RETURN r ORDER BY r.date DESC SKIP $offset LIMIT $limit',
      { limit: toInt(limit), offset: toInt(offset) },
    );
    return result.records.map((r) => nodeToObject(r.get('r').properties) as ReleaseNode);
  } finally {
    await session.close();
  }
}

export async function getReleaseByMbid(mbid: string): Promise<ReleaseNode | null> {
  const session = getSession();
  try {
    const result = await session.run('MATCH (r:Release {mbid: $mbid}) RETURN r', { mbid });
    if (result.records.length === 0) return null;
    return nodeToObject(result.records[0].get('r').properties) as ReleaseNode;
  } finally {
    await session.close();
  }
}

export async function getRecordingsByRelease(mbid: string): Promise<RecordingNode[]> {
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH (r:Recording)-[:APPEARS_ON]->(rel:Release {mbid: $mbid})
       RETURN DISTINCT r ORDER BY r.title`,
      { mbid },
    );
    return result.records.map((r) => nodeToObject(r.get('r').properties) as RecordingNode);
  } finally {
    await session.close();
  }
}

export async function getArtistsByRelease(mbid: string): Promise<ArtistNode[]> {
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH (a:Artist)-[:PERFORMED|FEATURED_ON]->(:Recording)-[:APPEARS_ON]->(rel:Release {mbid: $mbid})
       RETURN DISTINCT a ORDER BY a.name`,
      { mbid },
    );
    return result.records.map((r) => nodeToObject(r.get('a').properties) as ArtistNode);
  } finally {
    await session.close();
  }
}

export async function getCollaborationsByArtist(mbid: string): Promise<ArtistNode[]> {
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH (a:Artist {mbid: $mbid})-[:COLLABORATED_WITH]-(other:Artist)
       RETURN DISTINCT other ORDER BY other.name`,
      { mbid },
    );
    return result.records.map((r) => nodeToObject(r.get('other').properties) as ArtistNode);
  } finally {
    await session.close();
  }
}
