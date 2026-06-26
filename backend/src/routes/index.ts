import type { FastifyInstance } from 'fastify';
import { musicBrainzClient } from '../musicbrainz/client.js';
import { mapSearchArtist } from '../musicbrainz/mappers.js';
import * as graphRepo from '../repositories/graph.js';
import * as statsRepo from '../repositories/stats.js';
import { importArtist } from '../services/import.js';

export async function searchRoutes(app: FastifyInstance): Promise<void> {
  app.get<{ Querystring: { q?: string; limit?: string } }>('/api/search/artists', async (request, reply) => {
    const q = request.query.q?.trim();
    if (!q) {
      return reply.status(400).send({ error: 'Query parameter q is required' });
    }

    try {
      const limit = Number(request.query.limit ?? 25);
      const response = await musicBrainzClient.searchArtists(q, limit);
      const data = (response.artists ?? []).map(mapSearchArtist);
      return { data, meta: { total: data.length, limit } };
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode ?? 502;
      const message = err instanceof Error ? err.message : 'MusicBrainz search failed';
      return reply.status(status).send({ error: message });
    }
  });

  app.post<{ Body: { mbid?: string } }>('/api/import/artists', async (request, reply) => {
    const mbid = request.body?.mbid?.trim();
    if (!mbid) {
      return reply.status(400).send({ error: 'mbid is required' });
    }

    try {
      const result = await importArtist(mbid);
      return { data: result };
    } catch (err) {
      app.log.error(err);
      const status = (err as { statusCode?: number }).statusCode ?? 502;
      const message = err instanceof Error ? err.message : 'Import failed';
      return reply.status(status).send({ error: message });
    }
  });
}

export async function artistRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/artists', async (request) => {
    const limit = Number((request.query as { limit?: string }).limit ?? 100);
    const offset = Number((request.query as { offset?: string }).offset ?? 0);
    const data = await graphRepo.getAllArtists(limit, offset);
    const total = await graphRepo.countArtists();
    return { data, meta: { total, limit, offset } };
  });

  app.get<{ Params: { id: string } }>('/api/artists/:id', async (request, reply) => {
    const artist = await graphRepo.getArtistByMbid(request.params.id);
    if (!artist) return reply.status(404).send({ error: 'Artist not found' });
    return { data: artist };
  });

  app.get<{ Params: { id: string } }>('/api/artists/:id/recordings', async (request, reply) => {
    const artist = await graphRepo.getArtistByMbid(request.params.id);
    if (!artist) return reply.status(404).send({ error: 'Artist not found' });
    const data = await graphRepo.getRecordingsByArtist(request.params.id);
    return { data, meta: { total: data.length } };
  });

  app.get<{ Params: { id: string } }>('/api/artists/:id/releases', async (request, reply) => {
    const artist = await graphRepo.getArtistByMbid(request.params.id);
    if (!artist) return reply.status(404).send({ error: 'Artist not found' });
    const data = await graphRepo.getReleasesByArtist(request.params.id);
    return { data, meta: { total: data.length } };
  });

  app.get<{ Params: { id: string } }>('/api/artists/:id/collaborations', async (request, reply) => {
    const artist = await graphRepo.getArtistByMbid(request.params.id);
    if (!artist) return reply.status(404).send({ error: 'Artist not found' });
    const data = await graphRepo.getCollaborationsByArtist(request.params.id);
    return { data, meta: { total: data.length } };
  });
}

export async function recordingRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/recordings', async (request) => {
    const limit = Number((request.query as { limit?: string }).limit ?? 100);
    const offset = Number((request.query as { offset?: string }).offset ?? 0);
    const data = await graphRepo.getAllRecordings(limit, offset);
    return { data, meta: { total: data.length, limit, offset } };
  });

  app.get<{ Params: { id: string } }>('/api/recordings/:id', async (request, reply) => {
    const recording = await graphRepo.getRecordingByMbid(request.params.id);
    if (!recording) return reply.status(404).send({ error: 'Recording not found' });
    return { data: recording };
  });

  app.get<{ Params: { id: string } }>('/api/recordings/:id/artists', async (request, reply) => {
    const recording = await graphRepo.getRecordingByMbid(request.params.id);
    if (!recording) return reply.status(404).send({ error: 'Recording not found' });
    const data = await graphRepo.getArtistsByRecording(request.params.id);
    return { data, meta: { total: data.length } };
  });

  app.get<{ Params: { id: string } }>('/api/recordings/:id/releases', async (request, reply) => {
    const recording = await graphRepo.getRecordingByMbid(request.params.id);
    if (!recording) return reply.status(404).send({ error: 'Recording not found' });
    const data = await graphRepo.getReleasesByRecording(request.params.id);
    return { data, meta: { total: data.length } };
  });
}

export async function releaseRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/releases', async (request) => {
    const limit = Number((request.query as { limit?: string }).limit ?? 100);
    const offset = Number((request.query as { offset?: string }).offset ?? 0);
    const data = await graphRepo.getAllReleases(limit, offset);
    return { data, meta: { total: data.length, limit, offset } };
  });

  app.get<{ Params: { id: string } }>('/api/releases/:id', async (request, reply) => {
    const release = await graphRepo.getReleaseByMbid(request.params.id);
    if (!release) return reply.status(404).send({ error: 'Release not found' });
    return { data: release };
  });

  app.get<{ Params: { id: string } }>('/api/releases/:id/recordings', async (request, reply) => {
    const release = await graphRepo.getReleaseByMbid(request.params.id);
    if (!release) return reply.status(404).send({ error: 'Release not found' });
    const data = await graphRepo.getRecordingsByRelease(request.params.id);
    return { data, meta: { total: data.length } };
  });

  app.get<{ Params: { id: string } }>('/api/releases/:id/artists', async (request, reply) => {
    const release = await graphRepo.getReleaseByMbid(request.params.id);
    if (!release) return reply.status(404).send({ error: 'Release not found' });
    const data = await graphRepo.getArtistsByRelease(request.params.id);
    return { data, meta: { total: data.length } };
  });
}

export async function graphRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/graph', async (request) => {
    const limit = Number((request.query as { limit?: string }).limit ?? 200);
    const data = await statsRepo.getFullGraph(limit);
    return { data };
  });

  app.get<{ Params: { id: string } }>('/api/graph/artists/:id', async (request, reply) => {
    const artist = await graphRepo.getArtistByMbid(request.params.id);
    if (!artist) return reply.status(404).send({ error: 'Artist not found' });
    const data = await statsRepo.getArtistNeighborhood(request.params.id);
    return { data };
  });

  app.get('/api/graph/collaborations', async () => {
    const data = await statsRepo.getCollaborationGraph();
    return { data };
  });

  app.get<{ Querystring: { from?: string; to?: string } }>('/api/graph/path', async (request, reply) => {
    const from = request.query.from?.trim();
    const to = request.query.to?.trim();

    if (!from || !to) {
      return reply.status(400).send({ error: 'Query parameters from and to are required' });
    }

    if (from === to) {
      return reply.status(400).send({ error: 'from and to must be different artists' });
    }

    const fromArtist = await graphRepo.getArtistByMbid(from);
    const toArtist = await graphRepo.getArtistByMbid(to);
    if (!fromArtist || !toArtist) {
      return reply.status(404).send({ error: 'One or both artists not found in database' });
    }

    const data = await statsRepo.getShortestPath(from, to);
    if (!data) {
      return reply.status(404).send({ error: 'No path found between these artists' });
    }

    return { data };
  });
}

export async function statsRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/stats/overview', async () => {
    const data = await statsRepo.getStatsOverview();
    return { data };
  });

  app.get('/api/stats/top-artists', async (request) => {
    const limit = Number((request.query as { limit?: string }).limit ?? 10);
    const data = await statsRepo.getTopArtists(limit);
    return { data, meta: { limit } };
  });

  app.get('/api/stats/top-collaborations', async (request) => {
    const limit = Number((request.query as { limit?: string }).limit ?? 10);
    const data = await statsRepo.getTopCollaborations(limit);
    return { data, meta: { limit } };
  });

  app.get('/api/stats/top-genres', async (request) => {
    const limit = Number((request.query as { limit?: string }).limit ?? 10);
    const data = await statsRepo.getTopGenres(limit);
    return { data, meta: { limit } };
  });

  app.get('/api/stats/top-recordings', async (request) => {
    const limit = Number((request.query as { limit?: string }).limit ?? 10);
    const data = await statsRepo.getTopRecordings(limit);
    return { data, meta: { limit } };
  });
}
