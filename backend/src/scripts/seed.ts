import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeDriver, getDriver } from '../db/neo4j.js';
import { runMigrations } from '../db/migrations.js';
import { musicBrainzClient, MusicBrainzError } from '../musicbrainz/client.js';
import { exportGraphData } from '../repositories/stats.js';
import { importArtist } from '../services/import.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

interface SeedArtist {
  name: string;
  mbid: string;
}

async function resolveArtistMbid(seed: SeedArtist): Promise<string> {
  try {
    await musicBrainzClient.getArtist(seed.mbid);
    return seed.mbid;
  } catch (err) {
    const status = err instanceof MusicBrainzError ? err.statusCode : undefined;
    if (status !== 404) throw err;

    console.warn(`  -> MBID ${seed.mbid} introuvable (404), recherche par nom "${seed.name}"...`);
    const search = await musicBrainzClient.searchArtists(seed.name, 5);
    const match =
      search.artists?.find((a) => a.name.toLowerCase() === seed.name.toLowerCase()) ??
      search.artists?.[0];

    if (!match) {
      throw new MusicBrainzError(`Aucun artiste trouvé pour "${seed.name}"`, 404);
    }

    console.warn(`  -> MBID corrigé: ${match.id} (${match.name})`);
    return match.id;
  }
}

async function seed(): Promise<void> {
  getDriver();
  await runMigrations();

  const seedPath = resolve(__dirname, '../../../data/seed-artists.json');
  const seedArtists = JSON.parse(readFileSync(seedPath, 'utf-8')) as SeedArtist[];

  console.log(`Importing ${seedArtists.length} artists...`);

  for (const artist of seedArtists) {
    console.log(`Importing ${artist.name} (${artist.mbid})...`);
    try {
      const mbid = await resolveArtistMbid(artist);
      const result = await importArtist(mbid);
      console.log(
        `  -> ${result.recordingsImported} recordings, ${result.releasesImported} releases, ${result.recordingReleaseLinks} recording-release links`,
      );
    } catch (err) {
      console.error(`  -> Failed: ${(err as Error).message}`);
    }
  }

  const exportData = await exportGraphData();
  const outputPath = resolve(__dirname, '../../../data/graph-export.json');
  writeFileSync(outputPath, JSON.stringify(exportData, null, 2));
  console.log(`Exported graph data to ${outputPath}`);

  await closeDriver();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
