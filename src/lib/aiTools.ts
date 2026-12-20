import type { Entry, ResumeContent, Section } from '../types';

/* -------------------------------------------------------------------------- */
/*                              Improve writing                               */
/* -------------------------------------------------------------------------- */

const REPLACEMENTS: [RegExp, string][] = [
  [/\bresponsible for\b/gi, 'Led'],
  [/\bworked on\b/gi, 'Developed'],
  [/\bhelped (?:to )?\b/gi, 'supported '],
  [/\bin order to\b/gi, 'to'],
  [/\ba lot of\b/gi, 'many'],
  [/\bvery\s+/gi, ''],
  [/\breally\s+/gi, ''],
  [/\butili[sz]e[ds]?\b/gi, 'used'],
  [/\bmanaged to\b/gi, ''],
  [/\bdue to the fact that\b/gi, 'because'],
  [/\bat this point in time\b/gi, 'now'],
  [/\bI (?:was|am) (?:responsible for|tasked with)\b/gi, 'I led'],
  [/\bsuccessfully\b\s*/gi, ''],
];

export function improveWriting(text: string): string {
  let out = text.replace(/\s+/g, ' ').trim();
  if (!out) return '';
  for (const [re, rep] of REPLACEMENTS) out = out.replace(re, rep);
  out = out
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
  // Split sentences and ensure they start with a capital letter and end with punctuation.
  const sentences = out
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      let sentence = s.charAt(0).toUpperCase() + s.slice(1);
      // "Led" from "Responsible for" reads better lower-case after the first clause in some cases; keep as is.
      if (!/[.!?]$/.test(sentence)) sentence += '.';
      return sentence;
    });
  out = sentences.join(' ');
  return out;
}

/* -------------------------------------------------------------------------- */
/*                             Generate summary                               */
/* -------------------------------------------------------------------------- */

export interface SummaryOptions {
  role: string;
  years: number;
  tone: 'professional' | 'concise' | 'friendly';
  focus: string;
}

export function generateSummary(content: ResumeContent, opts: SummaryOptions): string {
  const role = opts.role.trim() || content.personal.jobTitle.trim() || 'professional';
  const skills = content.sections
    .find((s) => s.type === 'skills')
    ?.entries.map((e) => e.title.trim())
    .filter(Boolean)
    .slice(0, 3) ?? [];
  const topJob = content.sections.find((s) => s.type === 'experience')?.entries[0];
  const company = topJob?.subtitle.trim();
  const yearsText = opts.years > 0 ? `${opts.years}+ year${opts.years === 1 ? '' : 's'} of experience` : 'hands-on experience';
  const skillPhrase = skills.length
    ? skills.length === 1
      ? skills[0]
      : `${skills.slice(0, -1).join(', ')} and ${skills[skills.length - 1]}`
    : 'cross-functional collaboration';
  const focus = opts.focus.trim();

  if (opts.tone === 'concise') {
    const parts = [
      `${role} with ${yearsText}`,
      `specialising in ${skillPhrase}.`,
      company ? `Currently driving impact at ${company}.` : '',
      focus ? `Focused on ${focus}.` : '',
    ].filter(Boolean);
    return parts.join(' ').replace(/\s+/g, ' ').trim();
  }

  if (opts.tone === 'friendly') {
    const parts = [
      `Hi, I'm a ${role.toLowerCase()} who genuinely enjoys turning tricky problems into simple, human experiences.`,
      `Over the past ${opts.years > 0 ? `${opts.years} years` : 'few years'} I've built a toolkit around ${skillPhrase}`,
      company ? `and I currently bring that energy to the team at ${company}.` : 'and I bring that energy to every team I join.',
      focus ? `Right now I'm especially excited about ${focus}.` : '',
      `I'm at my best when I'm learning quickly, collaborating openly and shipping work that makes a measurable difference.`,
    ];
    return parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  }

  const parts = [
    `${role} with ${yearsText} delivering measurable results through ${skillPhrase}.`,
    company ? `Currently contributing at ${company},` : '',
    'known for combining clear communication with thoughtful execution to ship work that moves business goals forward.',
    focus ? `Core focus areas include ${focus}.` : '',
    'Seeking a role where thoughtful craft and collaborative problem-solving create lasting impact.',
  ];
  return parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
}

/* -------------------------------------------------------------------------- */
/*                           Draft a cover letter                             */
/* -------------------------------------------------------------------------- */

export interface CoverLetterOptions {
  company: string;
  role: string;
  hiringManager: string;
  tone: 'professional' | 'enthusiastic' | 'concise';
}

export function generateCoverLetter(content: ResumeContent, opts: CoverLetterOptions): string {
  const name = content.personal.fullName.trim() || 'Your Name';
  const email = content.personal.email.trim();
  const phone = content.personal.phone.trim();
  const company = opts.company.trim() || 'your team';
  const role = opts.role.trim() || content.personal.jobTitle.trim() || 'the role';
  const greeting = opts.hiringManager.trim() ? `Dear ${opts.hiringManager.trim()},` : 'Dear Hiring Manager,';
  const skills = content.sections
    .find((s) => s.type === 'skills')
    ?.entries.map((e) => e.title.trim())
    .filter(Boolean)
    .slice(0, 3) ?? [];
  const jobs = content.sections.find((s) => s.type === 'experience')?.entries ?? [];
  const latest = jobs[0];
  const summary = content.sections.find((s) => s.type === 'summary')?.entries.find((e) => e.description.trim())?.description.trim();
  const skillLine = skills.length ? skills.join(', ') : 'collaboration, communication and problem-solving';

  const opening =
    opts.tone === 'enthusiastic'
      ? `I was thrilled to see the ${role} opening at ${company} — it sits exactly where my experience and energy overlap.`
      : opts.tone === 'concise'
        ? `I'm writing to apply for the ${role} position at ${company}.`
        : `I am writing to express my interest in the ${role} position at ${company}.`;

  const proof = latest
    ? `In my recent role as ${latest.title.trim() || role} at ${latest.subtitle.trim() || 'my current company'}, I ${
        latest.description.trim()
          ? latest.description.trim().replace(/^[A-Z]/, (c) => c.toLowerCase()).replace(/\.$/, '')
          : `focused on delivering high-quality work with measurable outcomes using ${skillLine}`
      }.`
    : `Across my career I have built strong expertise in ${skillLine}, consistently turning complex requirements into clear, reliable results.`;

  const closingParagraph =
    opts.tone === 'concise'
      ? `I'd welcome the chance to discuss how my background in ${skillLine} can support ${company}'s goals.`
      : opts.tone === 'enthusiastic'
        ? `I would love the chance to bring my toolkit in ${skillLine} to ${company} and contribute to a team doing work I truly admire. Thank you for your time and consideration.`
        : `I would welcome the opportunity to discuss how my experience and strengths in ${skillLine} align with the goals of ${company}. Thank you for your time and consideration.`;

  const lines = [
    greeting,
    '',
    opening,
    '',
    summary ? `${summary} ${proof}` : proof,
    '',
    closingParagraph,
    '',
    'Sincerely,',
    name,
    [email, phone].filter(Boolean).join(' · '),
  ];
  return lines.join('\n').trim();
}

/* -------------------------------------------------------------------------- */
/*                        Spelling & grammar check                            */
/* -------------------------------------------------------------------------- */

export interface GrammarIssue {
  id: string;
  kind: 'Spelling' | 'Grammar' | 'Punctuation' | 'Style';
  before: string;
  after: string;
  message: string;
  apply: (content: ResumeContent) => void;
}

const MISSPELLINGS: Record<string, string> = {
  recieve: 'receive',
  recieved: 'received',
  seperate: 'separate',
  seperated: 'separated',
  definately: 'definitely',
  occured: 'occurred',
  occurance: 'occurrence',
  managment: 'management',
  enviroment: 'environment',
  acheive: 'achieve',
  acheived: 'achieved',
  responsibilty: 'responsibility',
  sucessful: 'successful',
  succesful: 'successful',
  buisness: 'business',
  commited: 'committed',
  experiance: 'experience',
  maintainance: 'maintenance',
};


type Field = 'title' | 'subtitle' | 'description';

interface TextPath {
  si: number;
  ei: number;
  field: Field;
}

interface TextTarget {
  path: TextPath;
  text: string;
}

const samePath = (a: TextPath, b: TextPath) => a.si === b.si && a.ei === b.ei && a.field === b.field;

function getText(content: ResumeContent, path: TextPath): string {
  return content.sections[path.si]?.entries[path.ei]?.[path.field] ?? '';
}

function setText(content: ResumeContent, path: TextPath, next: string): void {
  const entry = content.sections[path.si]?.entries[path.ei];
  if (entry) entry[path.field] = next;
}

function collectTargets(content: ResumeContent): TextTarget[] {
  const targets: TextTarget[] = [];
  content.sections.forEach((s, si) => {
    s.entries.forEach((e, ei) => {
      if (e.title.trim()) targets.push({ path: { si, ei, field: 'title' }, text: e.title });
      if (e.subtitle.trim() && e.subtitle.length > 22) targets.push({ path: { si, ei, field: 'subtitle' }, text: e.subtitle });
      if (e.description.trim()) targets.push({ path: { si, ei, field: 'description' }, text: e.description });
    });
  });
  return targets;
}

export function findGrammarIssues(content: ResumeContent): GrammarIssue[] {
  const targets = collectTargets(content);
  const issues: GrammarIssue[] = [];
  let n = 0;

  const add = (
    target: TextTarget,
    kind: GrammarIssue['kind'],
    before: string,
    after: string,
    message: string,
    transform: (text: string) => string,
  ) => {
    n += 1;
    issues.push({
      id: `g-${n}`,
      kind,
      before,
      after,
      message,
      apply: (latest: ResumeContent) => {
        const fresh = collectTargets(latest).find((t) => samePath(t.path, target.path));
        if (!fresh) return;
        const next = transform(fresh.text);
        if (next !== fresh.text) setText(latest, target.path, next);
      },
    });
  };

  for (const target of targets) {
    const text = target.text;

    for (const [wrong, right] of Object.entries(MISSPELLINGS)) {
      const re = new RegExp(`\\b${wrong}\\b`, 'i');
      const m = re.exec(text);
      if (m) {
        add(target, 'Spelling', m[0], right, `"${m[0]}" looks like a misspelling of "${right}".`, (t) =>
          t.replace(re, (hit) => (hit[0] === hit[0].toUpperCase() ? right[0].toUpperCase() + right.slice(1) : right)),
        );
      }
    }

    const repeated = /\b([A-Za-z]{2,})\s+\1\b/i.exec(text);
    if (repeated) {
      add(target, 'Grammar', repeated[0], repeated[1], `The word "${repeated[1]}" is repeated.`, (t) =>
        t.replace(new RegExp(`\\b(${repeated[1]})\\s+\\1\\b`, 'gi'), '$1'),
      );
    }

    if (/ {2,}/.test(text)) {
      add(target, 'Style', 'Double space', 'Single space', 'Remove extra spaces between words.', (t) => t.replace(/ {2,}/g, ' '));
    }

    if (/\bi\b/.test(text)) {
      add(target, 'Grammar', 'i', 'I', 'The pronoun "I" should always be capitalised.', (t) => t.replace(/\bi\b/g, 'I'));
    }

    const lowStart = /(^|[.!?]\s+)([a-z])/.exec(text);
    if (lowStart && !/^[a-z]+[A-Z]/.test(text)) {
      const lead = `${lowStart[1]}${lowStart[2]}`.trim();
      add(target, 'Grammar', lead, lead.toUpperCase(), 'Sentences should start with a capital letter.', (t) =>
        t.replace(/(^|[.!?]\s+)([a-z])/g, (_m, p1: string, p2: string) => `${p1}${p2.toUpperCase()}`),
      );
    }

    if (/\s+$/.test(text)) {
      add(target, 'Style', 'Trailing space', 'No trailing space', 'Remove the trailing space at the end of the line.', (t) => t.replace(/\s+$/g, ''));
    }

    if (target.path.field === 'description' && text.trim().length > 45 && !/[.!?]$/.test(text.trim())) {
      add(target, 'Punctuation', `…${text.trim().slice(-16)}`, `…${text.trim().slice(-16)}.`, 'Long descriptions should end with a full stop.', (t) => `${t.trimEnd()}.`);
    }
  }

  return issues;
}

export function applyGrammarIssues(content: ResumeContent, issues: GrammarIssue[]): void {
  for (const issue of issues) issue.apply(content);
}

export function findSection(content: ResumeContent, type: Section['type']): Section | undefined {
  return content.sections.find((s) => s.type === type);
}
