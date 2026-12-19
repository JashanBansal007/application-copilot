import { evidence, findSkills, profile, type Evidence } from './profile.js';
import type { Extracted, Requirement } from './extract.js';

export interface RequirementMatch {
  text: string;
  importance: 'must' | 'nice';
  section: string;
  matchedSkills: string[];
  evidence: Evidence[];
}

export interface Coverage {
  mustTotal: number;
  mustMatched: number;
  niceTotal: number;
  niceMatched: number;
  score: number;
}

export interface Analysis {
  posting: { title: string | null; yearsRequired: number | null; degreeRequired: boolean; sections: string[] };
  requirements: RequirementMatch[];
  gaps: RequirementMatch[];
  coverage: Coverage;
  strengths: Evidence[];
}

export function matchRequirements(extracted: Extracted): Analysis {
  const requirements: RequirementMatch[] = extracted.requirements.map((requirement: Requirement) => {
    const matched = findSkills(requirement.text);
    const evidenceList: Evidence[] = [];
    for (const skill of matched) {
      for (const id of skill.evidenceIds) {
        const item = evidence[id];
        if (item && !evidenceList.some((existing) => existing.id === item.id)) evidenceList.push(item);
      }
    }
    return {
      text: requirement.text,
      importance: requirement.importance,
      section: requirement.section,
      matchedSkills: matched.map((skill) => skill.name),
      evidence: evidenceList,
    };
  });

  const must = requirements.filter((r) => r.importance === 'must');
  const nice = requirements.filter((r) => r.importance === 'nice');
  const mustMatched = must.filter((r) => r.matchedSkills.length > 0).length;
  const niceMatched = nice.filter((r) => r.matchedSkills.length > 0).length;

  const mustRatio = must.length === 0 ? 1 : mustMatched / must.length;
  const niceRatio = nice.length === 0 ? 1 : niceMatched / nice.length;

  // Must-haves carry three quarters of the weight: a posting is mostly won or lost
  // on what it says it requires, not on the extras.
  const score = Math.round((0.75 * mustRatio + 0.25 * niceRatio) * 100) / 100;

  const strengthCount = new Map<string, number>();
  for (const requirement of requirements) {
    for (const item of requirement.evidence) {
      strengthCount.set(item.id, (strengthCount.get(item.id) ?? 0) + 1);
    }
  }
  const strengths = [...strengthCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => evidence[id])
    .filter(Boolean);

  return {
    posting: {
      title: extracted.title,
      yearsRequired: extracted.yearsRequired,
      degreeRequired: extracted.degreeRequired,
      sections: extracted.sections,
    },
    requirements,
    gaps: must.filter((r) => r.matchedSkills.length === 0),
    coverage: { mustTotal: must.length, mustMatched, niceTotal: nice.length, niceMatched, score },
    strengths,
  };
}

export function profileSummary() {
  return {
    name: profile.name,
    headline: profile.headline,
    education: profile.education,
    availability: profile.availability,
    links: { github: profile.github, linkedin: profile.linkedin },
    evidenceCount: Object.keys(evidence).length,
  };
}
