export type Importance = 'must' | 'nice';

export interface Requirement {
  text: string;
  importance: Importance;
  section: string;
}

export interface Extracted {
  title: string | null;
  company: string | null;
  requirements: Requirement[];
  sections: string[];
  yearsRequired: number | null;
  degreeRequired: boolean;
}

const MUST_SECTION = /(requirement|qualification|must[- ]have|what you.{0,10}need|who you are|skills)/i;
const NICE_SECTION = /(nice[- ]to[- ]have|bonus|preferred|plus|desirable)/i;
const MUST_WORD = /\b(must|required|requirement|essential|minimum|strong)\b/i;
const NICE_WORD = /\b(nice to have|bonus|preferred|plus|advantage|desirable|familiarity)\b/i;

const BULLET = /^\s*(?:[-*•·▪]|\d+[.)])\s+/;

export function stripHtml(input: string): string {
  return input
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n');
}

function guessTitle(text: string): string | null {
  const first = text.split('\n').map((line) => line.trim()).filter(Boolean)[0];
  if (!first || first.length > 90) return null;
  return first;
}

/**
 * Requirement extraction is deliberately simple and inspectable: section headings
 * decide must-versus-nice, bullets and modal sentences become requirements. No
 * model, so the same posting always produces the same list and every item can be
 * traced back to a line in the posting.
 */
export function extractRequirements(rawPosting: string): Extracted {
  const text = stripHtml(rawPosting);
  const lines = text.split('\n');
  const requirements: Requirement[] = [];
  const sections: string[] = [];
  let currentSection = 'general';
  let currentImportance: Importance = 'must';

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const looksLikeHeading =
      trimmed.length < 70 &&
      !BULLET.test(line) &&
      !/[.!?]$/.test(trimmed) &&
      trimmed.split(/\s+/).length <= 8;

    if (looksLikeHeading && (MUST_SECTION.test(trimmed) || NICE_SECTION.test(trimmed))) {
      currentSection = trimmed;
      currentImportance = NICE_SECTION.test(trimmed) ? 'nice' : 'must';
      if (!sections.includes(trimmed)) sections.push(trimmed);
      continue;
    }

    const isBullet = BULLET.test(line);
    const sentences = trimmed
      .replace(BULLET, '')
      .split(/(?<=[.!?])\s+/)
      .map((sentence) => sentence.trim())
      .filter(Boolean);

    for (const sentence of sentences) {
      const candidate = sentence.replace(BULLET, '').trim();
      if (candidate.length < 12 || candidate.length > 300) continue;
      if (/^(apply|click|submit|send your|we are an equal|benefits|salary|compensation)/i.test(candidate)) continue;

      const importance: Importance = NICE_WORD.test(candidate)
        ? 'nice'
        : MUST_WORD.test(candidate) || isBullet
          ? currentImportance
          : currentImportance;

      if (!isBullet && !MUST_WORD.test(candidate) && !NICE_WORD.test(candidate)) continue;
      requirements.push({ text: candidate, importance, section: currentSection });
    }
  }

  const yearsMatch = text.match(/(\d+)\+?\s*(?:-\s*\d+\s*)?years?[^.\n]{0,40}experience/i);
  const degreeRequired = /\b(b\.?tech|bachelor|b\.?e\.?|degree in (computer|electrical|electronics))\b/i.test(text);

  return {
    title: guessTitle(text),
    company: null,
    requirements: dedupe(requirements).slice(0, 60),
    sections,
    yearsRequired: yearsMatch ? Number.parseInt(yearsMatch[1], 10) : null,
    degreeRequired,
  };
}

function dedupe(items: Requirement[]): Requirement[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.text.toLowerCase().replace(/\s+/g, ' ').slice(0, 120);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
