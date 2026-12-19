'use client';

import { useCallback, useState } from 'react';
import { api, type AnalysisResult } from '@/lib/api';

const SAMPLE = `Backend Engineer (Platform)

We are hiring a backend engineer for our real-time platform.

Requirements:
- 3+ years building backend services in Node.js
- Strong PostgreSQL and SQL query optimisation
- Experience designing REST APIs used by other teams
- TypeScript across the stack
- Docker and Kubernetes in production

Nice to have:
- WebSockets or real-time messaging
- Exposure to machine learning pipelines`;

export function CopilotApp() {
  const [posting, setPosting] = useState('');
  const [question, setQuestion] = useState('Why do you want to work here?');
  const [status, setStatus] = useState<'idle' | 'working' | 'done' | 'error'>('idle');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const analyze = useCallback(async () => {
    setStatus('working');
    setError(null);
    setResult(null);
    try {
      const { id } = await api.start(posting, question.trim() || undefined);
      for (let attempt = 0; attempt < 120; attempt += 1) {
        const job = await api.poll(id);
        if (job.status === 'done' && job.result) {
          setResult(job.result);
          setStatus('done');
          return;
        }
        if (job.status === 'error') throw new Error(job.error ?? 'analysis failed');
        await new Promise((resolve) => setTimeout(resolve, 400));
      }
      throw new Error('timed out waiting for the worker');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'something went wrong');
      setStatus('error');
    }
  }, [posting, question]);

  const copy = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    window.setTimeout(() => setCopied(null), 1500);
  };

  return (
    <div className="app">
      <header className="topbar">
        <span className="mark" aria-hidden />
        <strong>Application copilot</strong>
        <span className="tagline">
          Answers come from a verified profile. If the posting asks for something he cannot back up, it says so.
        </span>
      </header>

      <div className="layout">
        <section className="panel panel--input">
          <label className="label" htmlFor="posting">
            Job posting
          </label>
          <textarea
            id="posting"
            className="textarea"
            value={posting}
            placeholder="Paste the posting here."
            onChange={(event) => setPosting(event.target.value)}
          />
          <div className="row">
            <button type="button" className="button button--ghost" onClick={() => setPosting(SAMPLE)}>
              Use a sample
            </button>
            <span className="hint">{posting.trim().split(/\s+/).filter(Boolean).length} words</span>
          </div>

          <label className="label" htmlFor="question">
            Question to answer (optional)
          </label>
          <input
            id="question"
            className="input"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Why should we hire you?"
          />

          <button
            type="button"
            className="button button--primary"
            onClick={analyze}
            disabled={status === 'working' || posting.trim().length < 40}
          >
            {status === 'working' ? 'Analysing...' : 'Analyse posting'}
          </button>
          {error ? <p className="error">{error}</p> : null}
        </section>

        <section className="panel panel--result">
          {status === 'idle' ? (
            <div className="empty">
              <h2>What this does</h2>
              <p>
                It reads the posting into requirements, marks which ones are must-haves, matches each against
                his real projects and skills, and drafts the free-text answers from that evidence only.
              </p>
              <p className="muted">
                No language model runs here. The drafting is deterministic, so every sentence traces back to a
                project you can open.
              </p>
            </div>
          ) : null}

          {status === 'working' ? <div className="empty"><p className="muted">Reading the posting...</p></div> : null}

          {result ? (
            <>
              <div className="coverage">
                <div className="coverage__score">
                  <span className="coverage__number">{Math.round(result.coverage.score * 100)}%</span>
                  <span className="muted">requirement coverage</span>
                </div>
                <div className="coverage__detail">
                  <span>
                    must-haves {result.coverage.mustMatched}/{result.coverage.mustTotal}
                  </span>
                  <span>
                    nice-to-haves {result.coverage.niceMatched}/{result.coverage.niceTotal}
                  </span>
                  {result.posting.yearsRequired ? <span>asks for {result.posting.yearsRequired}+ years</span> : null}
                </div>
              </div>

              <h2 className="section-title">What it asks for</h2>
              <ul className="requirements">
                {result.requirements.map((requirement, index) => (
                  <li key={index} className={requirement.matchedSkills.length > 0 ? 'req req--matched' : 'req req--gap'}>
                    <div className="req__text">
                      <span className={`pill pill--${requirement.importance}`}>{requirement.importance}</span>
                      {requirement.text}
                    </div>
                    {requirement.matchedSkills.length > 0 ? (
                      <div className="req__evidence">
                        {requirement.matchedSkills.map((skill) => (
                          <span key={skill} className="chip">
                            {skill}
                          </span>
                        ))}
                        <span className="muted">
                          via {requirement.evidence.map((item) => item.label).join(', ')}
                        </span>
                      </div>
                    ) : (
                      <div className="req__gap">No evidence for this. It will be stated as a gap, not claimed.</div>
                    )}
                  </li>
                ))}
              </ul>

              <h2 className="section-title">Drafts</h2>
              {result.drafts.map((draft, index) => (
                <article key={index} className="draft">
                  <div className="draft__head">
                    <h3>{draft.question}</h3>
                    <button type="button" className="button button--ghost" onClick={() => copy(draft.answer, draft.question)}>
                      {copied === draft.question ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="draft__body">{draft.answer}</p>
                  {draft.evidenceIds.length > 0 ? (
                    <p className="muted small">Grounded in: {draft.evidenceIds.join(', ')}</p>
                  ) : (
                    <p className="muted small">Gap statement: no evidence claimed.</p>
                  )}
                </article>
              ))}
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
}
