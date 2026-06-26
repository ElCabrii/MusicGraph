import dns from 'node:dns';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { config } from './config.js';
import { closeDriver, getDriver } from './db/neo4j.js';
import { runMigrations } from './db/migrations.js';
import {
  artistRoutes,
  graphRoutes,
  recordingRoutes,
  releaseRoutes,
  searchRoutes,
  statsRoutes,
} from './routes/index.js';

dns.setDefaultResultOrder('ipv4first');

async function main(): Promise<void> {
  const app = Fastify({ logger: true });

  await app.register(cors, { origin: true });

  app.get('/health', async () => ({ status: 'ok' }));

  await searchRoutes(app);
  await artistRoutes(app);
  await recordingRoutes(app);
  await releaseRoutes(app);
  await graphRoutes(app);
  await statsRoutes(app);

  getDriver();
  await runMigrations();

  const shutdown = async () => {
    await app.close();
    await closeDriver();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  await app.listen({ port: config.port, host: '0.0.0.0' });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
