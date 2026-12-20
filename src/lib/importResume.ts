import type { Entry, LinkIconKey, PersonalLink, ResumeContent, Section, SectionType } from '../types';
import { defaultEntry, makeSection } from './defaults';
import { MONTHS_FULL, MONTHS_SHORT, uid } from './utils';

export type ImportStage = 'choose' | 'parsing' | 'review';

export interface ParsedResult {
  personal: ResumeContent['personal'];
  links: PersonalLink[];
  sections: Section[];
}

/* -------------------------------------------------------------------------- */
/*                             Text extraction                                */
/* -------------------------------------------------------------------------- */

export async function extractTextFromFile(
  file: File,
  onProgress: (percent: number, label: string) => void,
): Promise<string> {
  const name = file.name.toLowerCase();
  const type = file.type;

  if (name.endsWith('.txt') || name.endsWith('.md') || type === 'text/plain') {
    onProgress(25, 'Reading text file…');
    const text = await file.text();
    onProgress(100, 'Text extracted');
    return text;
  }

  if (name.endsWith('.pdf') || type === 'application/pdf') {
    onProgress(8, 'Opening PDF…');
    const pdfjs = await import('pdfjs-dist');
    const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    const data = new Uint8Array(await file.arrayBuffer());
    const doc = await pdfjs.getDocument({ data }).promise;
    let out = '';
    for (let p = 1; p <= doc.numPages; p += 1) {
      onProgress(10 + (p / doc.numPages) * 82, `Reading page ${p} of ${doc.numPages}…`);
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      let pageText = '';
      let lastY: number | null = null;
      for (const item of content.items) {
        if (!('str' in item)) continue;
        const y = Array.isArray(item.transform) ? item.transform[5] : null;
        const str = item.str;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 2.5) pageText += '\n';
        else if (pageText && !pageText.endsWith('\n') && !pageText.endsWith(' ') && str && !str.startsWith(' ')) pageText += ' ';
        pageText += str;
        if (y !== null) lastY = y;
      }
      out += `${pageText.trim()}\n\n`;
    }
    onProgress(100, 'Text extracted');
    return out.trim();
  }

  if (name.endsWith('.docx')) {
    onProgress(20, 'Opening Word document…');
    const mammoth = await import('mammoth/mammoth.browser.min.js');
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    onProgress(100, 'Text extracted');
    return result.value || '';
  }

  if (type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(name)) {
    onProgress(4, 'Preparing image OCR…');
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker('eng', 1, {
      logger: (m: { status: string; progress?: number }) => {
        if (m.status === 'recognizing text') {
          onProgress(10 + Math.round((m.progress || 0) * 88), 'Reading text from image…');
        } else {
          onProgress(8, 'Preparing image OCR…');
        }
      },
    });
    try {
      const { data } = await worker.recognize(file);
      onProgress(100, 'Text extracted');
      return data.text || '';
    } finally {
      await worker.terminate();
    }
  }

  throw new Error('Unsupported file. Upload a PDF, DOCX, PNG, JPG or TXT file, or paste your text.');
}

/* -------------------------------------------------------------------------- */
/*                             Heuristic parser                               */
/* -------------------------------------------------------------------------- */

interface SectionMatch {
  type: SectionType;
  re: RegExp;
}

const SECTION_PATTERNS: SectionMatch[] = [
  { type: 'summary', re: /^(professional\s+)?(summary|profile)|^career\s+(vision|objective|summary)|^objective$|^about(\s+me)?$/i },
  { type: 'experience', re: /^(work\s+|professional\s+|employment\s+)?(experience|history)$|^internships?$/i },
  { type: 'education', re: /^education(\s+history)?$|^academic/i },
  { type: 'skills', re: /^(technical\s+|key\s+|core\s+)?skills(\s+set)?$|^competencies$|^areas?\s+of\s+expertise$/i },
  { type: 'languages', re: /^languages?$/i },
  { type: 'certificates', re: /^(certifications?|certificates?|licen[cs]es?)(\s+and\s+certifications?)?$/i },
  { type: 'interests', re: /^(interests?|area\s+of\s+interest|hobbies)(\s+and\s+interests)?$/i },
  { type: 'projects', re: /^(personal\s+|key\s+)?projects?$/i },
  { type: 'courses', re: /^(courses?|training|professional\s+development)$/i },
  { type: 'awards', re: /^(awards?|honors?|honours?|achievements?)$/i },
  { type: 'organisations', re: /^(organi[sz]ations?|memberships?|volunteer(ing)?(\s+experience)?|leadership(\s+activities)?)$/i },
  { type: 'publications', re: /^publications?$/i },
  { type: 'references', re: /^references?$/i },
  { type: 'declaration', re: /^declaration$/i },
];

const stripBullet = (line: string) => line.replace(/^[\s•▪◦●■□◆◇\-–—*·>]+/, '').trim();

function matchHeading(line: string): SectionMatch | null {
  const cleaned = line.replace(/[:\s]+$/g, '').trim();
  if (!cleaned || cleaned.length > 48) return null;
  // Avoid matching sentences like "Skills: Figma, CSS" (contains inline content after colon)
  if (/:\s*\S/.test(line.trim())) {
    const before = line.split(':')[0].replace(/[^a-z\s]/gi, '').trim();
    if (!SECTION_PATTERNS.some((p) => p.re.test(before))) return null;
  }
  if (/[.!?]$/.test(cleaned) && cleaned.length > 22) return null;
  for (const p of SECTION_PATTERNS) if (p.re.test(cleaned)) return p;
  return null;
}

function parseDateToken(token: string): string {
  const t = token.trim().toLowerCase();
  if (/^present|current|now|ongoing$/.test(t)) return '';
  const monthNames = [...MONTHS_FULL, ...MONTHS_SHORT];
  // Month YYYY
  const m = /^([a-z]+)\.?\s+(\d{4})$/.exec(t);
  if (m) {
    const idx = monthNames.findIndex((n) => n.toLowerCase().startsWith(m[1].slice(0, 3)));
    const month = idx >= 0 ? (idx % 12) + 1 : 1;
    return `${m[2]}-${String(month).padStart(2, '0')}-01`;
  }
  // MM/YYYY
  const slash = /^(\d{1,2})\/(\d{4})$/.exec(t);
  if (slash) return `${slash[2]}-${slash[1].padStart(2, '0')}-01`;
  // YYYY
  const year = /^(\d{4})$/.exec(t);
  if (year) return `${year[1]}-01-01`;
  return '';
}

const DATE_RANGE_RE = /((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|\d{4})\s*(?:[-–—]+|to)\s*((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|\d{4}|present|current|now|ongoing)/i;

function splitEntries(block: string): string[][] {
  const lines = block.split('\n').map((l) => l.trimEnd());
  const chunks: string[][] = [];
  let current: string[] = [];
  const flush = () => {
    if (current.some((l) => l.trim())) chunks.push(current.filter((l) => l.trim() !== ''));
    current = [];
  };
  let sawBlank = false;
  for (const line of lines) {
    if (!line.trim()) {
      sawBlank = true;
      flush();
      continue;
    }
    current.push(line);
  }
  flush();
  void sawBlank;
  // If there were no blank-line separators, split where a new date range starts a line.
  if (chunks.length === 1 && chunks[0].length > 3) {
    const startLines = lines.filter((l) => l.trim());
    const grouped: string[][] = [];
    let cur: string[] = [];
    for (const line of startLines) {
      const isDateLine = DATE_RANGE_RE.test(line);
      const isBullet = /^[\s•▪◦●■□◆◇\-–—*·]/.test(line);
      if (cur.length && (isDateLine || (isBullet === false && /^[A-Z]/.test(line) && cur.length >= 2 && /^[A-Z]/.test(cur[cur.length - 1] || '')))) {
        // start new group only if the previous line wasn't a bullet/description
        if (isDateLine && cur.length >= 1) {
          grouped.push(cur);
          cur = [line];
          continue;
        }
      }
      cur.push(line);
    }
    if (cur.length) grouped.push(cur);
    if (grouped.length > 1) return grouped;
  }
  return chunks;
}

function parseDatedEntry(lines: string[]): Entry {
  const entry = defaultEntry('experience');
  let text = lines.join('\n');
  const dateMatch = DATE_RANGE_RE.exec(text);
  if (dateMatch) {
    entry.startDate = parseDateToken(dateMatch[1]);
    entry.endDate = parseDateToken(dateMatch[2]);
    text = text.replace(dateMatch[0], ' ').replace(/\s{2,}/g, ' ').trim();
  }
  const remaining = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const first = stripBullet(remaining[0] || '');
  let title = first;
  let subtitle = '';
  const separators = [/\s+[|–—]\s+/, /\s+at\s+/i, /\s+@\s+/, /\s{2,}/];
  for (const sep of separators) {
    const m = sep.exec(first);
    if (m && m.index > 1) {
      title = first.slice(0, m.index).trim();
      subtitle = first.slice(m.index + m[0].length).trim();
      break;
    }
  }
  if (!subtitle && remaining.length > 1 && !/^[•▪◦●■□◆◇\-–—*·]/.test(remaining[1]) && remaining[1].length < 80 && !/[.!?]$/.test(remaining[1])) {
    subtitle = stripBullet(remaining[1]);
    remaining.splice(1, 1);
  }
  entry.title = title;
  entry.subtitle = subtitle;
  const descLines = remaining.slice(subtitle && remaining[0] !== first ? 1 : 1).map((l) => stripBullet(l));
  entry.description = descLines.join('\n').trim();
  return entry;
}

function dedupeLinkLinks(sections: Section[]): void {
  void sections;
}

export function parseResumeText(rawText: string): ParsedResult {
  const text = rawText.replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ');
  const lines = text.split('\n');

  // Contact fields
  const email = (/[\w.+-]+@[\w-]+\.[\w.-]+/.exec(text) || [''])[0];
  const phoneMatch = /(\+?\d[\d\s().-]{7,}\d)/.exec(text.replace(email, ''));
  const phone = phoneMatch ? phoneMatch[0].trim().replace(/\s{2,}/g, ' ') : '';
  const links: PersonalLink[] = [];
  const urlRe = /((?:https?:\/\/)?(?:www\.)?(?:linkedin\.com|github\.com|leetcode\.com|behance\.net|dribbble\.com|medium\.com|twitter\.com|x\.com)\/[^\s,|)]+)/gi;
  const seenUrls = new Set<string>();
  let um: RegExpExecArray | null;
  while ((um = urlRe.exec(text))) {
    const value = um[1].replace(/[.,;]$/, '');
    if (seenUrls.has(value.toLowerCase())) continue;
    seenUrls.add(value.toLowerCase());
    let icon: LinkIconKey = 'link';
    let label = 'Link';
    if (/linkedin\.com/i.test(value)) {
      icon = 'linkedin';
      label = 'LinkedIn';
    } else if (/github\.com/i.test(value)) {
      icon = 'github';
      label = 'GitHub';
    } else if (/leetcode\.com/i.test(value)) {
      icon = 'code';
      label = 'LeetCode';
    }
    links.push({ id: uid('link'), label, value, icon });
  }

  // Locate headings
  const headingAt: { index: number; match: SectionMatch; raw: string }[] = [];
  lines.forEach((line, i) => {
    const m = matchHeading(line);
    if (m) headingAt.push({ index: i, match: m, raw: line.replace(/[:\s]+$/g, '').trim() });
  });

  // Personal info from preamble (and any lines above the first heading)
  const preambleLines = (headingAt.length ? lines.slice(0, headingAt[0].index) : lines.slice(0, 6))
    .map((l) => l.trim())
    .filter(Boolean);
  const personal = {
    fullName: '',
    jobTitle: '',
    email,
    phone,
    address: '',
  };
  const contactFree = preambleLines.filter((l) => {
    if (email && l.includes(email)) return false;
    if (phone && l.includes(phone)) return false;
    if (urlRe.test(l)) {
      urlRe.lastIndex = 0;
      return false;
    }
    urlRe.lastIndex = 0;
    if (/^(resume|curriculum vitae|cv)$/i.test(l)) return false;
    return true;
  });
  if (contactFree[0]) {
    personal.fullName = contactFree[0].replace(/[|•].*$/, '').trim().slice(0, 70);
  }
  if (contactFree[1] && contactFree[1].length < 80) personal.jobTitle = contactFree[1].replace(/^[|•\-\s]+/, '').trim();
  const addressLine = preambleLines.find((l) => /(?:,\s*[A-Z]{2}\b|\b(?:street|st\.|road|rd\.|avenue|ave\.|city|country|remote)\b)/i.test(l) && !l.includes('@'));
  if (addressLine) personal.address = addressLine.replace(/^[|•\-\s]+/, '').trim().slice(0, 90);

  const sections: Section[] = [];
  const buildBlock = (start: number, end: number) =>
    lines
      .slice(start, end)
      .map((l) => l.trim())
      .join('\n')
      .trim();

  if (!headingAt.length) {
    // No headings found: put the whole text into a summary (plus a skills guess)
    if (text.trim()) {
      const summary = makeSection('summary', {});
      const entry = defaultEntry('summary');
      entry.description = text.trim().slice(0, 4000);
      summary.entries = [entry];
      sections.push(summary);
    }
  } else {
    for (let h = 0; h < headingAt.length; h += 1) {
      const head = headingAt[h];
      const next = headingAt[h + 1];
      const block = buildBlock(head.index + 1, next ? next.index : lines.length);
      if (!block.trim()) continue;
      const type = head.match.type;
      const section = makeSection(type, {});
      section.title = type === 'custom' ? head.raw : section.title;

      if (type === 'summary' || type === 'declaration') {
        section.entries = [Object.assign(defaultEntry(type), { description: block })];
      } else if (type === 'skills' || type === 'languages' || type === 'interests' || type === 'certificates') {
        const items = block
          .split(/\n|,|;|\||•|▪|◦|●/)
          .map((s) => stripBullet(s).replace(/^[-–—:]\s*/, '').trim())
          .filter((s) => s.length > 0 && s.length < 120);
        const seen = new Set<string>();
        section.entries = items
          .filter((item) => {
            const k = item.toLowerCase();
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
          })
          .slice(0, 40)
          .map((item) => {
            const e = defaultEntry(type);
            if (type === 'skills' || type === 'certificates') {
              const m = /^(.{1,60}?)\s*[:\-–(]\s*([^)]+)\)?$/.exec(item);
              if (m) {
                e.title = m[1].trim();
                e.subtitle = m[2].trim();
              } else if (type === 'certificates') {
                const y = /\b(19|20)\d{2}\b/.exec(item);
                if (y) {
                  e.endDate = `${y[0]}-01-01`;
                  e.title = item.replace(y[0], '').replace(/[(),\-–—]\s*$/, '').trim();
                } else e.title = item;
              } else {
                e.title = item;
                e.level = 4;
              }
            } else if (type === 'languages') {
              const m = /^(.{1,50}?)\s*[:\-–(]\s*([^)]+)\)?$/.exec(item);
              if (m) {
                e.title = m[1].trim();
                e.subtitle = m[2].trim();
              } else e.title = item;
            } else {
              e.title = item;
            }
            return e;
          });
      } else {
        const chunks = splitEntries(block);
        section.entries = chunks
          .filter((c) => c.join(' ').trim().length > 0)
          .slice(0, 20)
          .map((chunk) => parseDatedEntry(chunk));
      }

      if (section.entries.length) sections.push(section);
    }
  }

  dedupeLinkLinks(sections);

  const columnFor = (type: SectionType): 'left' | 'right' =>
    ['skills', 'languages', 'certificates', 'interests'].includes(type) ? 'left' : 'right';
  sections.forEach((s, i) => {
    s.order = i;
    s.column = columnFor(s.type);
  });

  return { personal, links, sections };
}

export function parsedToContent(parsed: ParsedResult, includeSectionIds?: Set<string>): ResumeContent {
  const sections = parsed.sections
    .filter((s) => !includeSectionIds || includeSectionIds.has(s.id))
    .map((s, i) => ({ ...s, order: i }));
  return {
    personal: { ...parsed.personal },
    links: parsed.links.map((l) => ({ ...l })),
    sections,
  };
}

export function mergeImportedContent(current: ResumeContent, imported: ResumeContent): ResumeContent {
  const p = current.personal;
  const ip = imported.personal;
  const personal: ResumeContent['personal'] = {
    fullName: p.fullName.trim() ? p.fullName : ip.fullName,
    jobTitle: p.jobTitle.trim() ? p.jobTitle : ip.jobTitle,
    email: p.email.trim() ? p.email : ip.email,
    phone: p.phone.trim() ? p.phone : ip.phone,
    address: p.address.trim() ? p.address : ip.address,
    photo: p.photo || ip.photo,
  };
  const existingLinkValues = new Set(current.links.map((l) => l.value.toLowerCase()));
  const links = [...current.links, ...imported.links.filter((l) => !existingLinkValues.has(l.value.toLowerCase()))];
  const existingTypes = new Set(current.sections.map((s) => s.type));
  const added: Section[] = [];
  for (const s of imported.sections) {
    if (s.type !== 'custom' && existingTypes.has(s.type)) {
      // Merge entries into the existing standard section rather than duplicating it.
      const target = current.sections.find((c) => c.type === s.type);
      if (target) {
        const existingTexts = new Set(target.entries.map((e) => `${e.title}|${e.description}`.toLowerCase()));
        const newEntries = s.entries.filter((e) => !existingTexts.has(`${e.title}|${e.description}`.toLowerCase()));
        target.entries = [...target.entries, ...newEntries];
      }
    } else {
      added.push(s);
    }
  }
  // Avoid mutating caller's current object if it was frozen; we cloned in store.
  return {
    personal,
    links,
    sections: [...current.sections, ...added].map((s, i) => ({ ...s, order: i })),
  };
}
