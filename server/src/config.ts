import 'dotenv/config';

export const config = {
  port: Number.parseInt(process.env.PORT ?? '8080', 10),
  databaseUrl: process.env.DATABASE_URL ?? '',
  staticDir: process.env.STATIC_DIR ?? '',
  workerPollMs: Number.parseInt(process.env.WORKER_POLL_MS ?? '400', 10),
  maxAttempts: Number.parseInt(process.env.MAX_ATTEMPTS ?? '3', 10),
};
