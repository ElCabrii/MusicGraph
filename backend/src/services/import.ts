import { config } from '../config.js';
import { musicBrainzClient } from '../musicbrainz/client.js';
import {
  extractArtistCredits,
  extractArtistsFromRelations,
  extractRecordingMbidsFromRelease,
  hasFeatInTitle,
  mapArea,
  mapAreaFromCountryCode,
  mapArtist,
  mapGenres,
  mapLabel,
  mapRecording,
  mapRelease,
  mergeArtistCredits,
} from '../musicbrainz/mappers.js';
import type { MbRecording, MbRelease } from '../musicbrainz/types.js';
import * as graphRepo from '../repositories/graph.js';
import { classifyCreditRole, getCollaborationPairs } from '../services/collaboration.js';
import type { ArtistCredit } from '../types.js';

export interface ImportResult {
  artistMbid: string;
  recordingsImported: number;
  releasesImported: number;
  collaborationsDetected: number;
  recordingReleaseLinks: number;
}

async function resolveRecordingCredits(
  mbRecording: MbRecording,
  primaryArtistMbid: string,
  detailLookupsRemaining: { count: number },
): Promise<ArtistCredit[]> {
  const browseCredits = extractArtistCredits(mbRecording, primaryArtistMbid);
  const needsDetail =
    browseCredits.length >= 2 ||
    hasFeatInTitle(mbRecording.title) ||
    browseCredits.some((c) => c.role === 'featured');

  if (!needsDetail || detailLookupsRemaining.count <= 0) {
    return browseCredits;
  }

  detailLookupsRemaining.count -= 1;
  const detailed = await musicBrainzClient.getRecording(mbRecording.id);
  const relationCredits = extractArtistsFromRelations(detailed.relations, primaryArtistMbid);
  const detailedCredits = extractArtistCredits(detailed, primaryArtistMbid);

  return mergeArtistCredits(browseCredits, detailedCredits, relationCredits);
}

async function enrichOrMergeArtist(
  credit: ArtistCredit,
  primaryArtistMbid: string,
  secondaryLookupsRemaining: { count: number },
): Promise<void> {
  if (credit.mbid === primaryArtistMbid) return;

  const existing = await graphRepo.getArtistByMbid(credit.mbid);
  if (existing?.type) return;

  if (secondaryLookupsRemaining.count > 0) {
    secondaryLookupsRemaining.count -= 1;
    try {
      const mbArtist = await musicBrainzClient.getArtist(credit.mbid);
      await graphRepo.mergeArtist(mapArtist(mbArtist));
      return;
    } catch {
      // fallback to minimal merge below
    }
  }

  await graphRepo.mergeArtist({
    mbid: credit.mbid,
    name: credit.name,
    type: null,
    country: null,
    gender: null,
    beginDate: null,
    endDate: null,
    disambiguation: null,
    popularity: 0,
  });
}

async function persistRecordingCredits(
  credits: ArtistCredit[],
  recordingMbid: string,
  title: string,
  primaryArtistMbid: string,
  secondaryLookupsRemaining: { count: number },
): Promise<number> {
  const processedArtists = new Set<string>();
  let collaborationsDetected = 0;

  for (let i = 0; i < credits.length; i++) {
    const credit = credits[i];
    if (credit.mbid === 'unknown') continue;

    if (!processedArtists.has(credit.mbid)) {
      await enrichOrMergeArtist(credit, primaryArtistMbid, secondaryLookupsRemaining);
      processedArtists.add(credit.mbid);
    }

    const relation = classifyCreditRole(credit, i, title);
    await graphRepo.linkArtistRecording(credit.mbid, recordingMbid, relation);
    await graphRepo.incrementArtistPopularity(credit.mbid);
    await graphRepo.incrementRecordingPopularity(recordingMbid);
  }

  for (const [a1, a2] of getCollaborationPairs(credits)) {
    await graphRepo.linkCollaboration(a1, a2);
    collaborationsDetected++;
  }

  return collaborationsDetected;
}

async function linkReleaseRecordings(
  mbRelease: MbRelease,
  releaseMbid: string,
): Promise<number> {
  let recordingMbids = extractRecordingMbidsFromRelease(mbRelease);

  if (recordingMbids.length === 0) {
    const detailed = await musicBrainzClient.getRelease(releaseMbid);
    recordingMbids = extractRecordingMbidsFromRelease(detailed);
  }

  for (const recordingMbid of recordingMbids) {
    await graphRepo.linkRecordingRelease(recordingMbid, releaseMbid);
  }

  return recordingMbids.length;
}

export async function importArtist(mbid: string): Promise<ImportResult> {
  const mbArtist = await musicBrainzClient.getArtist(mbid);
  const artist = mapArtist(mbArtist);
  await graphRepo.mergeArtist(artist);

  if (mbArtist.area) {
    const area = mapArea(mbArtist.area);
    await graphRepo.mergeArea(area);
    await graphRepo.linkArtistArea(artist.mbid, area.mbid);
  }

  for (const genre of mapGenres(mbArtist)) {
    await graphRepo.mergeGenre(genre);
    await graphRepo.linkArtistGenre(artist.mbid, genre.name);
  }

  const recordings = await musicBrainzClient.getRecordingsByArtist(mbid);
  const detailLookupsRemaining = { count: config.musicbrainz.maxRecordingDetailLookups };
  const secondaryLookupsRemaining = { count: config.musicbrainz.maxSecondaryArtistLookups };
  let collaborationsDetected = 0;

  for (const mbRecording of recordings) {
    const recording = mapRecording(mbRecording);
    await graphRepo.mergeRecording(recording);

    const credits = await resolveRecordingCredits(mbRecording, mbid, detailLookupsRemaining);
    collaborationsDetected += await persistRecordingCredits(
      credits,
      recording.mbid,
      mbRecording.title,
      mbid,
      secondaryLookupsRemaining,
    );
  }

  const releases = await musicBrainzClient.getReleasesByArtist(mbid);
  let recordingReleaseLinks = 0;

  for (const mbRelease of releases) {
    const coverArtUrl = mbRelease['cover-art-archive']?.front
      ? musicBrainzClient.getCoverArtUrl(mbRelease.id)
      : null;
    const release = mapRelease(mbRelease, coverArtUrl);
    await graphRepo.mergeRelease(release);

    for (const labelInfo of mbRelease['label-info'] ?? []) {
      if (!labelInfo.label) continue;
      const label = mapLabel(labelInfo.label);
      await graphRepo.mergeLabel(label);
      await graphRepo.linkReleaseLabel(release.mbid, label.mbid);
    }

    if (mbRelease.country) {
      const area = mapAreaFromCountryCode(mbRelease.country);
      await graphRepo.mergeArea(area);
      await graphRepo.linkReleaseArea(release.mbid, area.mbid);
    }

    recordingReleaseLinks += await linkReleaseRecordings(mbRelease, release.mbid);
  }

  return {
    artistMbid: mbid,
    recordingsImported: recordings.length,
    releasesImported: releases.length,
    collaborationsDetected,
    recordingReleaseLinks,
  };
}
