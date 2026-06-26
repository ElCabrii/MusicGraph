import 'dotenv/config';

export const config = {
  port: Number(process.env.BACKEND_PORT ?? 3000),
  neo4j: {
    uri: process.env.NEO4J_URI ?? 'bolt://localhost:7687',
    user: process.env.NEO4J_USER ?? 'neo4j',
    password: process.env.NEO4J_PASSWORD ?? 'changeme',
  },
  musicbrainz: {
    baseUrl: 'https://musicbrainz.org/ws/2',
    userAgent: process.env.MUSICBRAINZ_USER_AGENT ?? 'MusicGraph/1.0 (contact@example.com)',
    rateLimitMs: Number(process.env.MUSICBRAINZ_RATE_LIMIT_MS ?? 1100),
    maxRecordingsPerArtist: 50,
    maxReleasesPerArtist: 50,
    maxRecordingDetailLookups: 30,
    maxSecondaryArtistLookups: 10,
  },
};
