import type { Design, ListOptions, ResumeContent, Section } from '../types';
import { hexToRgba } from './utils';

export const MM_PX = 96 / 25.4;
export const PT_PX = 96 / 72;

export const PAGE_SIZES: Record<Design['pageFormat'], { w: number; h: number }> = {
  A4: { w: 794, h: 1123 },
  Letter: { w: 816, h: 1056 },
};

export interface Palette {
  accent: string;
  text: string;
  subtle: string;
  pageBg: string;
  headerBg: string;
  border?: string;
  image?: string;
  isImage: boolean;
}

export function getPalette(design: Design): Palette {
  const c = design.colors;
  if (c.mode === 'image') {
    return {
      accent: c.accent,
      text: '#FFFFFF',
      subtle: 'rgba(255,255,255,0.82)',
      pageBg: '#18181B',
      headerBg: 'transparent',
      image: c.image,
      isImage: true,
    };
  }
  if (c.mode === 'multi') {
    const full = c.area === 'full';
    const text = c.text || '#18181B';
    return {
      accent: c.accent,
      text,
      subtle: hexToRgba(text, 0.65),
      pageBg: full ? c.background : '#FFFFFF',
      headerBg: c.area === 'header' ? c.background : 'transparent',
      border: c.area === 'border' ? c.background : undefined,
      isImage: false,
    };
  }
  return {
    accent: c.accent,
    text: '#18181B',
    subtle: '#6B6B73',
    pageBg: '#FFFFFF',
    headerBg: 'transparent',
    isImage: false,
  };
}

export const accentOr = (design: Design, key: keyof Design['colors']['apply'], fallback: string, palette: Palette): string =>
  design.colors.apply[key] ? palette.accent : fallback;

export const headingLineColor = (design: Design, palette: Palette): string =>
  design.colors.apply.headingLine ? palette.accent : hexToRgba(palette.text, 0.28);

export const separatorFor = (subinfo: ListOptions['subinfo'], title: string, subtitle: string): string => {
  if (!title && !subtitle) return '';
  if (!subtitle) return title;
  if (!title) return subtitle;
  if (subinfo === 'dash') return `${title} – ${subtitle}`;
  if (subinfo === 'bracket') return `${title} (${subtitle})`;
  return `${title}: ${subtitle}`;
};

/** Full ordered tokens: personal first, valid tokens only, section ids once, missing sections appended. */
export function resolveSectionOrder(content: ResumeContent, design: Design): string[] {
  const validIds = new Set(content.sections.map((s) => s.id));
  const tokens = (design.sectionOrder || []).filter(
    (t) => t === 'personal' || t.startsWith('pagebreak:') || validIds.has(t),
  );
  const seen = new Set<string>();
  const out: string[] = ['personal'];
  for (const t of tokens) {
    if (t === 'personal') continue;
    if (t.startsWith('pagebreak:')) {
      out.push(t);
      continue;
    }
    if (validIds.has(t) && !seen.has(t)) {
      seen.add(t);
      out.push(t);
    }
  }
  for (const s of content.sections) {
    if (!seen.has(s.id)) out.push(s.id);
  }
  return out;
}

export interface PageGroup {
  tokens: string[];
}

/** Split sections into pages at page-break markers. Trailing / empty page breaks are ignored. */
export function buildPages(content: ResumeContent, design: Design): PageGroup[] {
  const order = resolveSectionOrder(content, design);
  const sectionTokens = order.filter((t) => !t.startsWith('pagebreak:'));
  const pages: PageGroup[] = [{ tokens: [] }];
  let seenSections = 0;
  for (let i = 0; i < order.length; i += 1) {
    const token = order[i];
    if (token.startsWith('pagebreak:')) {
      const remaining = order.slice(i + 1).some((t) => !t.startsWith('pagebreak:'));
      const current = pages[pages.length - 1];
      if (remaining && current.tokens.some((t) => t !== 'personal')) {
        pages.push({ tokens: [] });
      }
      continue;
    }
    pages[pages.length - 1].tokens.push(token);
    if (token !== 'personal') seenSections += 1;
  }
  if (!pages.length) pages.push({ tokens: ['personal'] });
  // Ensure pages after the first that ended up empty are dropped unless content is empty.
  void sectionTokens;
  void seenSections;
  return pages;
}

export const sectionGapPx = (design: Design): number => 10 + design.spacing.elementSpacing * 3;
export const entryGapPx = (design: Design): number => 5 + design.spacing.elementSpacing * 2.2;

export const PHOTO_SIZES: Record<Design['photo']['size'], number> = { xs: 48, s: 64, m: 84, l: 104, xl: 128 };

export const listOptionsFor = (section: Section, design: Design): ListOptions => {
  if (section.type === 'skills') return design.sectionOptions.skills;
  if (section.type === 'certificates') return design.sectionOptions.certificates;
  if (section.type === 'languages') return design.sectionOptions.languages;
  if (section.type === 'interests') return design.sectionOptions.interests;
  return design.sectionOptions.skills;
};

export const isListSection = (type: Section['type']): boolean =>
  ['skills', 'languages', 'certificates', 'interests'].includes(type);
