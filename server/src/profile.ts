/**
 * The only source of truth the copilot may draw on.
 *
 * Everything here is verifiable: the CV Jashan approved, and repositories that
 * exist under his GitHub account. If a fact is not in this file, the copilot is
 * not allowed to claim it - that rule is enforced in draft.ts, not by hope.
 */
export interface Evidence {
  id: string;
  label: string;
  detail: string;
  link?: string;
}

export interface Skill {
  name: string;
  aliases: string[];
  evidenceIds: string[];
}

export const evidence: Record<string, Evidence> = {
  higgsy: {
    id: 'higgsy',
    label: 'Higgsy - AI video generation platform',
    detail:
      'Turborepo monorepo with Next.js apps, a Bun/Express API and Prisma on Postgres; integrates Google Veo for video generation.',
    link: 'https://github.com/JashanBansal007/higgsy',
  },
  streamer: {
    id: 'streamer',
    label: 'Video streaming backend',
    detail:
      'Node and Express API with MongoDB, JWT auth and Cloudinary storage for uploads and delivery.',
  },
  collab: {
    id: 'collab',
    label: 'Collaborative editor',
    detail:
      'Real-time editor built on a Yjs CRDT over websockets, with presence and cursors, an append-only Postgres update log, snapshot compaction and version restore.',
    link: 'https://github.com/JashanBansal007/collaborative-editor',
  },
  scam: {
    id: 'scam',
    label: 'Job posting scam detector',
    detail:
      'Text classifier over 17,880 real postings: TF-IDF and logistic regression, evaluated on PR-AUC with a text-versus-metadata shortcut analysis.',
    link: 'https://github.com/JashanBansal007/job-posting-scam-detector',
  },
  ipl: {
    id: 'ipl',
    label: 'IPL batting analysis',
    detail:
      'SQL analysis of 1,245 ball-by-ball matches: scoring by phase, win rate by powerplay score, wickets in hand against run rate.',
    link: 'https://github.com/JashanBansal007/ipl-batting-analysis',
  },
  retail: {
    id: 'retail',
    label: 'Online retail analysis',
    detail:
      'SQL over 1.06M invoice lines: revenue trend, customer concentration, RFM segmentation and cohort retention.',
    link: 'https://github.com/JashanBansal007/online-retail-analysis',
  },
  energy: {
    id: 'energy',
    label: 'India electricity transition',
    detail:
      'SQL analysis of generation mix and carbon intensity, connecting demand growth to why coal persists.',
    link: 'https://github.com/JashanBansal007/india-electricity-transition',
  },
  trello: {
    id: 'trello',
    label: 'Trello-style board',
    detail: 'Front end in TypeScript and React with drag-and-drop state handling.',
    link: 'https://github.com/JashanBansal007/trello-frontend',
  },
  exchange: {
    id: 'exchange',
    label: 'Centralised exchange',
    detail: 'TypeScript order book and matching engine exercise, with a websocket layer for live updates.',
    link: 'https://github.com/JashanBansal007/centralized-exchange',
  },
  scalable: {
    id: 'scalable',
    label: 'Scalable stateful app',
    detail: 'Stateful service exercise in TypeScript focused on how state survives restarts and scale-out.',
    link: 'https://github.com/JashanBansal007/Scalable-satateful-app',
  },
};

export const skills: Skill[] = [
  { name: 'TypeScript', aliases: ['typescript', 'ts'], evidenceIds: ['higgsy', 'trello', 'collab', 'exchange'] },
  { name: 'JavaScript', aliases: ['javascript', 'js', 'es6'], evidenceIds: ['higgsy', 'trello', 'streamer'] },
  { name: 'React', aliases: ['react', 'react.js', 'reactjs'], evidenceIds: ['higgsy', 'trello', 'collab'] },
  { name: 'Next.js', aliases: ['next.js', 'nextjs', 'next js'], evidenceIds: ['higgsy', 'collab'] },
  { name: 'Node.js', aliases: ['node', 'node.js', 'nodejs', 'express'], evidenceIds: ['higgsy', 'streamer', 'collab'] },
  { name: 'PostgreSQL', aliases: ['postgres', 'postgresql', 'prisma'], evidenceIds: ['higgsy', 'collab'] },
  { name: 'MongoDB', aliases: ['mongodb', 'mongo', 'mongoose'], evidenceIds: ['streamer'] },
  { name: 'SQL', aliases: ['sql', 'queries', 'window functions'], evidenceIds: ['ipl', 'retail', 'energy'] },
  { name: 'Python', aliases: ['python', 'pandas', 'numpy'], evidenceIds: ['scam', 'ipl', 'retail'] },
  { name: 'Machine learning', aliases: ['machine learning', 'ml', 'classifier', 'classification', 'scikit', 'scikit-learn'], evidenceIds: ['scam'] },
  { name: 'WebSockets', aliases: ['websocket', 'websockets', 'socket.io', 'real-time', 'realtime'], evidenceIds: ['collab', 'exchange'] },
  { name: 'REST APIs', aliases: ['rest', 'rest api', 'api design', 'apis'], evidenceIds: ['higgsy', 'streamer', 'collab'] },
  { name: 'Authentication', aliases: ['jwt', 'auth', 'authentication', 'authorization'], evidenceIds: ['streamer'] },
  { name: 'Data analysis', aliases: ['data analysis', 'analytics', 'eda', 'exploratory data analysis'], evidenceIds: ['ipl', 'retail', 'energy'] },
  { name: 'Data visualisation', aliases: ['visualization', 'visualisation', 'charts', 'dashboards', 'tableau'], evidenceIds: ['ipl', 'retail', 'energy'] },
  { name: 'Git', aliases: ['git', 'github', 'version control'], evidenceIds: ['collab', 'higgsy'] },
  { name: 'Testing', aliases: ['testing', 'unit tests', 'vitest', 'jest', 'pytest'], evidenceIds: ['collab', 'scam'] },
  { name: 'CI/CD', aliases: ['ci/cd', 'continuous integration', 'github actions'], evidenceIds: ['collab'] },
  { name: 'Cloud deployment', aliases: ['deployment', 'render', 'vercel', 'aws', 'gcp'], evidenceIds: ['collab', 'scam'] },
];

export const profile = {
  name: 'Jashan Bansal',
  headline:
    'Final-year B.Tech (Electrical Engineering) student at PEC Chandigarh, building full-stack products in TypeScript and analysis in SQL and Python.',
  location: 'Chandigarh, India',
  github: 'https://github.com/JashanBansal007',
  linkedin: 'https://linkedin.com/in/jashan-bansal-bb5297255',
  education: {
    institution: 'Punjab Engineering College (PEC), Chandigarh',
    degree: 'B.Tech, Electrical Engineering',
    years: '2023 - 2027',
  },
  availability: {
    fullTime: 'Available for a full-time role from July 2027',
    internship: 'Open to an internship before then',
  },
};

export function findSkills(text: string): Skill[] {
  const haystack = ` ${text.toLowerCase()} `;
  return skills.filter((skill) =>
    skill.aliases.some((alias) => {
      const needle = alias.toLowerCase();
      // Word-ish match so "go" does not fire inside "google".
      return new RegExp(`(^|[^a-z0-9+#.])${needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9+#]|$)`, 'i').test(
        haystack,
      );
    }),
  );
}
