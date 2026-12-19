# Application copilot

Paste a job posting. It comes back with what the posting actually asks for, which of
those requirements he can back up with real work, and drafted answers written only
from things that exist.

Live demo: **https://application-copilot.onrender.com** — press "Use a sample" and then
"Analyse posting". It runs on a free instance, so the first visit after a quiet period takes
about half a minute to wake.

![The deployed copilot after analysing a backend posting](docs/copilot-result.png)

The rule the whole thing is built around: **it is not allowed to invent experience.**
If a posting asks for Docker and there is no Docker anywhere in the profile, the draft
says so and offers the nearest thing that is true. That constraint is enforced in code,
not in a prompt.

## What happens to a posting

```
posting text
   │
   ├─ extract      sections → must-have vs nice-to-have → requirement sentences
   ├─ match        each requirement → skills → evidence records (projects, links)
   ├─ score        coverage: must-haves 75% of the weight, nice-to-haves 25%
   └─ draft        answers composed from the matched evidence, plus a gap statement
```

**Extraction** is rule-based and inspectable: section headings decide must-versus-nice,
bullets and modal sentences become requirements, and years-of-experience and degree
mentions are pulled out. No model, so the same posting always yields the same list and
every requirement traces back to a line in the posting.

**Matching** uses a skill lexicon with aliases, where every skill points at evidence
records. The profile is not a wish list: each entry is either a project on his GitHub or
a fact from his CV. A requirement with no evidence becomes a gap, visibly.

**Drafting** composes sentences from evidence details. Each draft carries the ids of the
evidence it used, and the interface shows them, so a claim can be checked in one click.

## The queue

`POST /api/analyses` writes a row and returns immediately with `202`. A worker in the
same process claims jobs with

```sql
UPDATE analyses SET status = 'running' ...
WHERE id = (SELECT id FROM analyses WHERE status = 'pending'
            ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1)
```

`SKIP LOCKED` is what makes it a queue rather than a lock: a second worker steps over a
job that is already claimed instead of waiting behind it. Failed jobs return to `pending`
until `MAX_ATTEMPTS`, then land in `error` with the message stored.

## Running it

```bash
git clone <this repo> && cd application-copilot
npm run install:all
npm run build
npm start            # http://localhost:8080
```

No external database is needed: with no `DATABASE_URL`, Postgres runs inside the process
(PGlite over the Postgres wire protocol), so the same `pg` driver and the same SQL run
locally and in production. Set `DATABASE_URL` for a real Postgres when the queue has to
survive a restart.

## Tests

```bash
npm test
```

Five tests, all against real Postgres and the real HTTP server:

1. must-haves and nice-to-haves are separated, and a "3+ years" line is read as 3;
2. the skills a posting names are actually found (Node, Postgres, REST, TypeScript);
3. a backend posting and an analyst posting both score above 0.6, and Docker/Kubernetes
   surface as gaps rather than being quietly ignored;
4. drafts never claim the gap: the Docker requirement appears only inside the honest
   "I have not worked with..." sentence;
5. a posting submitted over HTTP is processed by the worker and comes back `done` with a
   coverage score and drafts.

## What it cannot do

- **It is not a language model, and it does not write like one.** The answers are
  assembled from evidence sentences, so they are accurate but plain. A model could make
  them flow better; it could also invent a job, which is the failure this project exists
  to avoid. There is no key to configure and nothing to pay for.
- **The lexicon is finite.** A skill it does not know is invisible. Adding a line to
  `profile.ts` is the whole fix, and that is deliberate: the vocabulary should be his.
- **It reads postings, not people.** No tone matching to a company, no research on the
  team, no salary reading.
- **Coverage is a heuristic, not a prediction.** A 70% score means most must-haves have
  evidence behind them; it says nothing about whether he will get the interview.
- **The demo's database is in-process.** A redeploy starts empty unless `DATABASE_URL`
  points at a real Postgres.

## Layout

```
server/src
  extract.ts    posting → requirements, must vs nice
  profile.ts    the only permitted source of facts, with evidence ids
  match.ts      requirement → skills → evidence, coverage, gaps
  draft.ts      answers composed from evidence, plus the gap statement
  queue.ts      Postgres-backed job queue and the worker loop
  index.ts      HTTP API
web/components/CopilotApp.tsx   paste, poll, read the result
```
