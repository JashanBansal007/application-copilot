import { randomUUID } from 'node:crypto';
import { query } from './db.js';
import { config } from './config.js';
import { extractRequirements } from './extract.js';
import { matchRequirements } from './match.js';
import { draftAnswers } from './draft.js';

export type JobStatus = 'pending' | 'running' | 'done' | 'error';

export interface AnalysisRow {
  id: string;
  status: JobStatus;
  posting: string;
  question: string | null;
  result: unknown;
  error: string | null;
  attempts: number;
}

export async function enqueue(posting: string, question?: string): Promise<string> {
  const id = randomUUID();
  await query('INSERT INTO analyses (id, posting, question) VALUES ($1, $2, $3)', [
    id,
    posting.slice(0, 20_000),
    question ?? null,
  ]);
  return id;
}

export async function get(id: string): Promise<AnalysisRow | null> {
  const { rows } = await query<AnalysisRow>(
    'SELECT id, status, posting, question, result, error, attempts FROM analyses WHERE id = $1',
    [id],
  );
  return rows[0] ?? null;
}

export function runAnalysis(posting: string, question?: string) {
  const extracted = extractRequirements(posting);
  const analysis = matchRequirements(extracted);
  const drafts = draftAnswers(analysis, extracted.title, question);
  return { ...analysis, drafts, generatedAt: new Date().toISOString() };
}

/**
 * One worker loop per process. The claim is a single UPDATE ... WHERE id = (
 * SELECT ... FOR UPDATE SKIP LOCKED), so a second worker skips a job that is
 * already taken instead of blocking behind it.
 */
export async function claimNext(): Promise<AnalysisRow | null> {
  const { rows } = await query<AnalysisRow>(
    `UPDATE analyses SET status = 'running', started_at = now(), attempts = attempts + 1
     WHERE id = (
       SELECT id FROM analyses
       WHERE status = 'pending' AND attempts < $1
       ORDER BY created_at
       FOR UPDATE SKIP LOCKED
       LIMIT 1
     )
     RETURNING id, status, posting, question, result, error, attempts`,
    [config.maxAttempts],
  );
  return rows[0] ?? null;
}

export async function processOne(job: AnalysisRow): Promise<void> {
  try {
    const result = runAnalysis(job.posting, job.question ?? undefined);
    await query(
      `UPDATE analyses SET status = 'done', result = $2, error = NULL, finished_at = now() WHERE id = $1`,
      [job.id, JSON.stringify(result)],
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const retryable = job.attempts < config.maxAttempts;
    await query(
      `UPDATE analyses SET status = $2, error = $3, finished_at = now() WHERE id = $1`,
      [job.id, retryable ? 'pending' : 'error', message],
    );
  }
}

export function startWorker(): () => void {
  let stopped = false;
  const tick = async () => {
    if (stopped) return;
    try {
      const job = await claimNext();
      if (job) {
        await processOne(job);
        // Look for the next job immediately, but keep the loop alive: returning
        // here without scheduling again means the worker dies after one job.
        setTimeout(tick, 0);
        return;
      }
    } catch (err) {
      console.error('[worker] tick failed', err);
    }
    setTimeout(tick, config.workerPollMs);
  };
  setTimeout(tick, config.workerPollMs);
  return () => {
    stopped = true;
  };
}
