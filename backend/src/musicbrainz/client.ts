import { config } from '../config.js';
import type { MbArtist, MbBrowseResponse, MbRecording, MbRelease, MbSearchResponse } from './types.js';

export class MusicBrainzError extends Error {
  constructor(
    message: string,
    public statusCode: number,
  ) {
    super(message);
    this.name = 'MusicBrainzError';
  }
}

const PAGE_SIZE = 100;

export class MusicBrainzClient {
  private lastRequestAt = 0;
  private searchCache = new Map<string, { data: unknown; expiresAt: number }>();

  private async throttle(): Promise<void> {
    const now = Date.now();
    const wait = config.musicbrainz.rateLimitMs - (now - this.lastRequestAt);
    if (wait > 0) {
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
    this.lastRequestAt = Date.now();
  }

  private async fetchJson<T>(path: string, retries = 5): Promise<T> {
    await this.throttle();
    const url = `${config.musicbrainz.baseUrl}${path}`;

    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': config.musicbrainz.userAgent,
          Accept: 'application/json',
        },
      });

      if (response.status === 503 && retries > 0) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        return this.fetchJson<T>(path, retries - 1);
      }

      if (response.status === 429) {
        throw new MusicBrainzError('MusicBrainz rate limit exceeded', 429);
      }

      if (!response.ok) {
        throw new MusicBrainzError(`MusicBrainz request failed: ${response.status}`, response.status);
      }

      return response.json() as Promise<T>;
    } catch (err) {
      const isRetryable =
        retries > 0 &&
        (err instanceof TypeError ||
          (err instanceof MusicBrainzError && err.statusCode >= 500));

      if (isRetryable) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        return this.fetchJson<T>(path, retries - 1);
      }

      if (err instanceof TypeError) {
        throw new MusicBrainzError(`MusicBrainz network error: ${err.message}`, 502);
      }

      throw err;
    }
  }

  private async browsePaginated<T>(
    buildPath: (limit: number, offset: number) => string,
    extractItems: (data: MbBrowseResponse<T>) => T[],
    maxTotal: number,
  ): Promise<T[]> {
    const results: T[] = [];
    let offset = 0;

    while (results.length < maxTotal) {
      const limit = Math.min(PAGE_SIZE, maxTotal - results.length);
      const data = await this.fetchJson<MbBrowseResponse<T>>(buildPath(limit, offset));
      const batch = extractItems(data);

      if (batch.length === 0) break;

      results.push(...batch);
      offset += batch.length;

      if (batch.length < limit) break;
    }

    return results;
  }

  async searchArtists(query: string, limit = 25): Promise<MbSearchResponse> {
    const cacheKey = `search:${query}:${limit}`;
    const cached = this.searchCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as MbSearchResponse;
    }

    const encoded = encodeURIComponent(`artist:${query}`);
    const data = await this.fetchJson<MbSearchResponse>(
      `/artist?query=${encoded}&limit=${limit}&fmt=json`,
    );
    this.searchCache.set(cacheKey, { data, expiresAt: Date.now() + 60_000 });
    return data;
  }

  async getArtist(mbid: string): Promise<MbArtist> {
    return this.fetchJson<MbArtist>(`/artist/${mbid}?inc=genres+tags+aliases&fmt=json`);
  }

  async getRecordingsByArtist(mbid: string, maxTotal?: number): Promise<MbRecording[]> {
    const cap = maxTotal ?? config.musicbrainz.maxRecordingsPerArtist;
    return this.browsePaginated<MbRecording>(
      (limit, offset) =>
        `/recording?artist=${mbid}&limit=${limit}&offset=${offset}&inc=artist-credits&fmt=json`,
      (data) => data.recordings ?? [],
      cap,
    );
  }

  async getRecording(mbid: string): Promise<MbRecording> {
    return this.fetchJson<MbRecording>(
      `/recording/${mbid}?inc=artist-credits+artist-rels&fmt=json`,
    );
  }

  async getReleasesByArtist(mbid: string, maxTotal?: number): Promise<MbRelease[]> {
    const cap = maxTotal ?? config.musicbrainz.maxReleasesPerArtist;
    return this.browsePaginated<MbRelease>(
      (limit, offset) =>
        `/release?artist=${mbid}&status=official&limit=${limit}&offset=${offset}&inc=labels+recordings+media+release-groups&fmt=json`,
      (data) => data.releases ?? [],
      cap,
    );
  }

  async getRelease(mbid: string): Promise<MbRelease> {
    return this.fetchJson<MbRelease>(
      `/release/${mbid}?inc=labels+recordings+media+release-groups+artist-credits&fmt=json`,
    );
  }

  getCoverArtUrl(releaseMbid: string): string {
    return `https://coverartarchive.org/release/${releaseMbid}/front`;
  }
}

export const musicBrainzClient = new MusicBrainzClient();
