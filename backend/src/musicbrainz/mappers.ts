import type {
  AreaNode,
  ArtistCredit,
  ArtistNode,
  GenreNode,
  LabelNode,
  RecordingNode,
  ReleaseNode,
  SearchArtistResult,
} from '../types.js';
import type { MbArea, MbArtist, MbRecording, MbRelease, MbRelation } from './types.js';

const FEAT_REGEX =
  /\b(feat\.?|featuring|ft\.?|avec)\b|\s+x\s+|\s+&\s+/i;

export function mapArtist(artist: MbArtist): ArtistNode {
  return {
    mbid: artist.id,
    name: artist.name,
    type: artist.type ?? null,
    country: artist.country ?? artist.area?.['iso-3166-1-codes']?.[0] ?? null,
    gender: artist.gender ?? null,
    beginDate: artist['life-span']?.begin ?? null,
    endDate: artist['life-span']?.end ?? null,
    disambiguation: artist.disambiguation ?? null,
    popularity: 0,
  };
}

export function mapSearchArtist(artist: MbArtist): SearchArtistResult {
  return {
    mbid: artist.id,
    name: artist.name,
    country: artist.country ?? artist.area?.['iso-3166-1-codes']?.[0] ?? null,
    type: artist.type ?? null,
    beginDate: artist['life-span']?.begin ?? null,
    score: artist.score ?? null,
    disambiguation: artist.disambiguation ?? null,
  };
}

export function mapRecording(recording: MbRecording): RecordingNode {
  return {
    mbid: recording.id,
    title: recording.title,
    length: recording.length ?? null,
    firstReleaseDate: recording['first-release-date'] ?? null,
    popularity: 0,
    source: 'musicbrainz',
  };
}

export function mapRelease(release: MbRelease, coverArtUrl: string | null = null): ReleaseNode {
  return {
    mbid: release.id,
    title: release.title,
    date: release.date ?? null,
    country: release.country ?? null,
    status: release.status ?? null,
    releaseType: release['release-group']?.['primary-type'] ?? null,
    coverArtUrl,
  };
}

export function mapLabel(label: { id: string; name: string; country?: string | null }): LabelNode {
  return {
    mbid: label.id,
    name: label.name,
    country: label.country ?? null,
  };
}

export function mapArea(area: MbArea): AreaNode {
  return {
    mbid: area.id,
    name: area.name,
    type: area.type ?? null,
  };
}

export function mapAreaFromCountryCode(country: string): AreaNode {
  return {
    mbid: `iso-${country}`,
    name: country,
    type: 'Country',
  };
}

export function mapGenres(artist: Pick<MbArtist, 'genres' | 'tags'>): GenreNode[] {
  const names = new Set<string>();

  for (const genre of artist.genres ?? []) {
    names.add(genre.name.toLowerCase());
  }

  // Fallback: tags may also contain genre-like labels when genres are sparse
  if (names.size < 3) {
    for (const tag of artist.tags ?? []) {
      names.add(tag.name.toLowerCase());
      if (names.size >= 5) break;
    }
  }

  return [...names].slice(0, 5).map((name) => ({ name }));
}

export function extractRecordingMbidsFromRelease(release: MbRelease): string[] {
  const mbids = new Set<string>();

  for (const recording of release.recordings ?? []) {
    if (recording.id) mbids.add(recording.id);
  }

  for (const medium of release.media ?? []) {
    for (const track of medium.tracks ?? []) {
      if (track.recording?.id) mbids.add(track.recording.id);
    }
  }

  return [...mbids];
}

export function extractArtistsFromRelations(
  relations: MbRelation[] | undefined,
  excludeMbid?: string,
): ArtistCredit[] {
  if (!relations?.length) return [];

  const credits: ArtistCredit[] = [];

  for (const relation of relations) {
    if (relation['target-type'] !== 'artist' || !relation.artist?.id) continue;
    if (excludeMbid && relation.artist.id === excludeMbid) continue;

    const isFeatured = /vocal|backing|guest|featuring|with/i.test(relation.type);
    credits.push({
      mbid: relation.artist.id,
      name: relation.artist.name,
      role: isFeatured ? 'featured' : 'primary',
    });
  }

  return credits;
}

export function extractArtistCredits(
  recording: MbRecording,
  primaryArtistMbid?: string,
): ArtistCredit[] {
  const credits: ArtistCredit[] = [];
  const entries = recording['artist-credit'] ?? [];

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (!entry.artist?.id) continue;

    const isFeatured =
      i > 0 ||
      FEAT_REGEX.test(entry.joinphrase ?? '') ||
      FEAT_REGEX.test(recording.title);

    const role: ArtistCredit['role'] =
      primaryArtistMbid && entry.artist.id === primaryArtistMbid && i === 0
        ? 'primary'
        : isFeatured
          ? 'featured'
          : 'primary';

    credits.push({
      mbid: entry.artist.id,
      name: entry.artist.name,
      role,
    });
  }

  if (credits.length === 0 && FEAT_REGEX.test(recording.title)) {
    credits.push({
      mbid: 'unknown',
      name: recording.title,
      role: 'featured',
    });
  }

  return credits;
}

export function hasFeatInTitle(title: string): boolean {
  return FEAT_REGEX.test(title);
}

export function mergeArtistCredits(...lists: ArtistCredit[][]): ArtistCredit[] {
  const byMbid = new Map<string, ArtistCredit>();

  for (const list of lists) {
    for (const credit of list) {
      if (credit.mbid === 'unknown') continue;
      const existing = byMbid.get(credit.mbid);
      if (!existing || credit.role === 'primary') {
        byMbid.set(credit.mbid, credit);
      }
    }
  }

  return [...byMbid.values()];
}
