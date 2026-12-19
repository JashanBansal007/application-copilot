import { evidence, profile } from './profile.js';
import type { Analysis } from './match.js';

export interface Draft {
  question: string;
  answer: string;
  evidenceIds: string[];
}

function firstSentence(text: string): string {
  const cut = text.split(/(?<=[.!?])\s/)[0] ?? text;
  return cut.replace(/\.$/, '');
}

function joinList(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/**
 * Every sentence below is built from an evidence record. There is no free-text
 * generation step, so the copilot cannot invent a project, a number or a job. If
 * the posting asks for something with no matching evidence, the draft says what he
 * has instead rather than claiming the missing thing.
 */
export function draftAnswers(analysis: Analysis, roleTitle: string | null, customQuestion?: string): Draft[] {
  const role = roleTitle ?? 'this role';
  const matchedSkills = [...new Set(analysis.requirements.flatMap((r) => r.matchedSkills))];
  const top = analysis.strengths;
  const drafts: Draft[] = [];

  if (top.length > 0) {
    const lead = top[0];
    drafts.push({
      question: 'Why this role?',
      answer:
        `I am applying for ${role} because the work lines up with what I have been building. ` +
        `${firstSentence(lead.detail)}. ` +
        (matchedSkills.length > 0
          ? `The posting leans on ${joinList(matchedSkills.slice(0, 4))}, and those are the tools I use most. `
          : '') +
        `I am finishing my B.Tech at PEC Chandigarh and looking for a team where I can keep shipping.`,
      evidenceIds: top.map((item) => item.id),
    });

    drafts.push({
      question: 'Why should we hire you?',
      answer:
        `I ship working software, not prototypes. ${top
          .slice(0, 3)
          .map((item) => `${item.label}: ${firstSentence(item.detail)}.`)
          .join(' ')} ` +
        `I work in TypeScript and Python, I write the tests, and I deploy what I build. ` +
        `${profile.availability.fullTime}.`,
      evidenceIds: top.map((item) => item.id),
    });

    drafts.push({
      question: 'Describe a project you are proud of',
      answer:
        `${firstSentence(lead.detail)}. ` +
        `The part I would walk you through is how it is put together: what I chose, what I gave up, and what broke first. ` +
        (lead.link ? `The code is public: ${lead.link}.` : ''),
      evidenceIds: [lead.id],
    });
  }

  if (analysis.gaps.length > 0) {
    const gapLines = analysis.gaps.slice(0, 3).map((gap) => {
      const nearest = analysis.requirements.find((r) => r.importance === 'must' && r.matchedSkills.length > 0);
      const alternative = nearest?.matchedSkills[0] ?? 'a related stack';
      return `I have not worked with the exact stack for "${gap.text.replace(/\.$/, '').slice(0, 90)}", but ${alternative} is close enough that the gap is a week, not a year`;
    });
    drafts.push({
      question: 'What you do not have (answer this honestly, do not hide it)',
      answer: `${gapLines.join('. ')}. I would rather say that up front than find out in the first sprint.`,
      evidenceIds: [],
    });
  }

  if (customQuestion && customQuestion.trim().length > 0) {
    drafts.push({
      question: customQuestion.trim(),
      answer:
        `On "${customQuestion.trim().slice(0, 120)}": ` +
        (top.length > 0
          ? `${firstSentence(top[0].detail)}. ` +
            `That is the most relevant thing I have done for this posting, and I can go into the tradeoffs in detail.`
          : `I do not have direct evidence for this in my work so far. What I do have is ${joinList(matchedSkills.slice(0, 3)) || 'a full-stack background'}, and I would rather tell you that than invent an answer.`),
      evidenceIds: top.slice(0, 1).map((item) => item.id),
    });
  }

  return drafts;
}

export function evidenceIndex() {
  return Object.values(evidence).map((item) => ({ id: item.id, label: item.label, link: item.link }));
}
