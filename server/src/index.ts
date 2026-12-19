import http from 'node:http';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import express from 'express';
import { z } from 'zod';
import { config } from './config.js';
import { closePool } from './db.js';
import { startEmbeddedPostgres } from './embedded-db.js';
import { migrate } from './migrate.js';
import { evidenceIndex } from './draft.js';
import { profileSummary } from './match.js';
import { enqueue, get, startWorker } from './queue.js';

const createSchema = z.object({
  posting: z.string().min(40).max(20_000),
  question: z.string().max(300).optional(),
});

export function createApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, uptime: Math.round(process.uptime()) });
  });

  app.get('/api/profile', (_req, res) => {
    res.json({ profile: profileSummary(), evidence: evidenceIndex() });
  });

  app.post('/api/analyses', (req, res, next) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'invalid body', details: parsed.error.flatten() });
      return;
    }
    enqueue(parsed.data.posting, parsed.data.question)
      .then((id) => res.status(202).json({ id, status: 'pending' }))
      .catch(next);
  });

  app.get('/api/analyses/:id', (req, res, next) => {
    get(req.params.id)
      .then((row) => {
        if (!row) {
          res.status(404).json({ error: 'not found' });
          return;
        }
        res.json({ id: row.id, status: row.status, result: row.result, error: row.error });
      })
      .catch(next);
  });

  if (config.staticDir && existsSync(config.staticDir)) {
    app.use(express.static(config.staticDir, { index: 'index.html', extensions: ['html'] }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(join(config.staticDir, 'index.html'));
    });
  }

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[api] error', err);
    res.status(500).json({ error: 'internal error' });
  });

  return app;
}

export function createServer() {
  const app = createApp();
  // The worker belongs to the process, so anything that serves the API also
  // drains the queue.
  const stopWorker = startWorker();
  const server = http.createServer(app);
  server.on('close', stopWorker);
  return { server, stopWorker };
}

async function main(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    await startEmbeddedPostgres();
  }
  const applied = await migrate();
  if (applied.length > 0) console.log(`[db] applied migrations: ${applied.join(', ')}`);

  const { server, stopWorker } = createServer();
  server.listen(config.port, () => console.log(`[server] listening on :${config.port}`));

  const shutdown = async () => {
    stopWorker();
    server.close();
    await closePool();
    process.exit(0);
  };
  process.on('SIGTERM', () => void shutdown());
  process.on('SIGINT', () => void shutdown());
}

if (process.argv[1]?.endsWith('index.js') || process.argv[1]?.endsWith('index.ts')) {
  main().catch((err) => {
    console.error('[server] failed to start', err);
    process.exit(1);
  });
}
