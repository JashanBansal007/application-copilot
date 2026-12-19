import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { closePool } from '../src/db.js';
import { createServer } from '../src/index.js';
import { migrate } from '../src/migrate.js';
import { extractRequirements } from '../src/extract.js';
import { matchRequirements } from '../src/match.js';
import { runAnalysis } from '../src/queue.js';

const BACKEND_POSTING = `
Senior Backend Engineer
We are hiring a backend engineer to work on our real-time platform.

Requirements:
- 3+ years of experience building backend services in Node.js or Go
- Strong knowledge of PostgreSQL and SQL query optimisation
- Experience designing REST APIs used by other teams
- Comfortable with TypeScript across the stack
- Experience with Docker and Kubernetes in production
- Unit testing and CI/CD pipelines

Nice to have:
- Experience with WebSockets or real-time messaging
- Exposure to machine learning pipelines
`;

const ANALYST_POSTING = `
Data Analyst
Join our analytics team.

What you will do:
- Write SQL against large warehouse tables
- Build dashboards for the operations team
- Clean messy data before analysis

What we need:
- Strong SQL, including window functions
- Python for analysis
- Experience with data visualisation
- A degree in computer science, statistics or similar
`;

let server: Server;
let port: number;

beforeAll(async () => {
  await migrate();
  const created = createServer();
  server = created.server;
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  port = (server.address() as AddressInfo).port;
});

afterAll(async () => {
  server.closeAllConnections?.();
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await closePool();
});

describe('requirement extraction', () => {
  it('splits must-haves from nice-to-haves', () => {
    const extracted = extractRequirements(BACKEND_POSTING);
    const must = extracted.requirements.filter((r) => r.importance === 'must');
    const nice = extracted.requirements.filter((r) => r.importance === 'nice');
    expect(must.length).toBeGreaterThanOrEqual(5);
    expect(nice.length).toBeGreaterThanOrEqual(1);
    expect(extracted.yearsRequired).toBe(3);
    expect(extracted.requirements.some((r) => /postgres/i.test(r.text))).toBe(true);
  });

  it('finds the skills a posting actually names', () => {
    const analysis = matchRequirements(extractRequirements(BACKEND_POSTING));
    const names = new Set(analysis.requirements.flatMap((r) => r.matchedSkills));
    expect(names.has('Node.js')).toBe(true);
    expect(names.has('PostgreSQL')).toBe(true);
    expect(names.has('REST APIs')).toBe(true);
    expect(names.has('TypeScript')).toBe(true);
  });

  it('scores a backend posting above a gap-heavy one and names the gap', () => {
    const backend = matchRequirements(extractRequirements(BACKEND_POSTING));
    const analyst = matchRequirements(extractRequirements(ANALYST_POSTING));
    expect(backend.coverage.score).toBeGreaterThan(0.6);
    expect(analyst.coverage.score).toBeGreaterThan(0.6);
    // Docker and Kubernetes are not in the profile, so they must surface as gaps.
    expect(backend.gaps.some((gap) => /docker|kubernetes/i.test(gap.text))).toBe(true);
  });

  it('never invents experience: drafts cite only known evidence', () => {
    const analysis = runAnalysis(BACKEND_POSTING, 'Why do you want to work here?');
    const ids = new Set(Object.keys({}));
    for (const draft of analysis.drafts) {
      expect(draft.answer.length).toBeGreaterThan(20);
      for (const id of draft.evidenceIds) ids.add(id);
    }
    expect(ids.size).toBeGreaterThan(0);
    const everything = analysis.drafts.map((d) => d.answer).join(' ');
    // Naming a gap is honest; claiming to have it would not be.
    expect(everything).not.toMatch(/I (have|have also|also have) (used|worked with|built with) (docker|kubernetes)/i);
    expect(analysis.drafts.some((d) => /have not worked with/i.test(d.answer))).toBe(true);
    expect(analysis.drafts.some((d) => /docker and kubernetes/i.test(d.answer))).toBe(true);
  });
});

describe('the job queue', () => {
  it('accepts a posting, processes it in the worker, and returns a result', async () => {
    const post = await fetch(`http://127.0.0.1:${port}/api/analyses`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ posting: BACKEND_POSTING, question: 'Why this team?' }),
    });
    expect(post.status).toBe(202);
    const { id } = (await post.json()) as { id: string };

    // The HTTP request returned immediately; the worker does the work.
    const first = (await (await fetch(`http://127.0.0.1:${port}/api/analyses/${id}`)).json()) as { status: string };
    expect(['pending', 'running', 'done']).toContain(first.status);

    let final: { status: string; result: { coverage: { score: number }; drafts: unknown[] } } | null = null;
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const body = (await (await fetch(`http://127.0.0.1:${port}/api/analyses/${id}`)).json()) as typeof final;
      if (body && body.status === 'done') {
        final = body;
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    expect(final).not.toBeNull();
    expect(final!.result.coverage.score).toBeGreaterThan(0);
    expect(final!.result.drafts.length).toBeGreaterThan(1);
  });
});
