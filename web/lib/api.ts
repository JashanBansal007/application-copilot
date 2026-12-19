export interface RequirementMatch {
  text: string;
  importance: 'must' | 'nice';
  section: string;
  matchedSkills: string[];
  evidence: Array<{ id: string; label: string; detail: string; link?: string }>;
}

export interface Draft {
  question: string;
  answer: string;
  evidenceIds: string[];
}

export interface AnalysisResult {
  posting: { title: string | null; yearsRequired: number | null; degreeRequired: boolean; sections: string[] };
  requirements: RequirementMatch[];
  gaps: RequirementMatch[];
  coverage: { mustTotal: number; mustMatched: number; niceTotal: number; niceMatched: number; score: number };
  strengths: Array<{ id: string; label: string; detail: string; link?: string }>;
  drafts: Draft[];
  generatedAt: string;
}

const base = process.env.NEXT_PUBLIC_API_URL ?? '';

async function json<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
  });
  if (!response.ok) throw new Error(`${response.status} ${(await response.text()).slice(0, 200)}`);
  return (await response.json()) as T;
}

export const api = {
  start: (posting: string, question?: string) =>
    json<{ id: string }>('/api/analyses', { method: 'POST', body: JSON.stringify({ posting, question }) }),
  poll: (id: string) =>
    json<{ status: string; result: AnalysisResult | null; error: string | null }>(`/api/analyses/${id}`),
};
