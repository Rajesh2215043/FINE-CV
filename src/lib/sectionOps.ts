import type { Entry, Resume, Section, SectionType } from '../types';
import { PAGEBREAK_PREFIX, PERSONAL_TOKEN, catalogItem, defaultEntry, makeSection } from './defaults';
import { clone, uid } from './utils';

const isSectionToken = (t: string) => t !== PERSONAL_TOKEN && !t.startsWith(PAGEBREAK_PREFIX);

/** Drop tokens for removed sections; append tokens for sections missing from the order. */
export function syncSectionOrder(draft: Pick<Resume, 'content' | 'design'>): void {
  const ids = new Set(draft.content.sections.map((s) => s.id));
  const seen = new Set<string>();
  const next: string[] = [];
  for (const token of draft.design.sectionOrder || []) {
    if (token === PERSONAL_TOKEN) {
      if (!seen.has(PERSONAL_TOKEN)) {
        seen.add(PERSONAL_TOKEN);
        next.push(PERSONAL_TOKEN);
      }
      continue;
    }
    if (token.startsWith(PAGEBREAK_PREFIX)) {
      next.push(token);
      continue;
    }
    if (ids.has(token) && !seen.has(token)) {
      seen.add(token);
      next.push(token);
    }
  }
  if (!seen.has(PERSONAL_TOKEN)) next.unshift(PERSONAL_TOKEN);
  for (const s of draft.content.sections) {
    if (!seen.has(s.id)) next.push(s.id);
  }
  draft.design.sectionOrder = next;
}

export function addSection(draft: Pick<Resume, 'content' | 'design'>, type: SectionType, customTitle?: string): Section {
  const section = makeSection(type, { entries: [defaultEntry(type)] }, draft.design.columns);
  if (type === 'custom' && customTitle?.trim()) {
    section.customName = customTitle.trim();
    section.title = customTitle.trim();
  }
  section.order = draft.content.sections.length;
  draft.content.sections.push(section);
  syncSectionOrder(draft);
  // If the section order previously had no sections, put it right after personal details.
  const idx = draft.design.sectionOrder.indexOf(section.id);
  if (idx > 1) {
    draft.design.sectionOrder.splice(idx, 1);
    const insertAt = draft.design.sectionOrder.filter((t) => t !== PERSONAL_TOKEN && !t.startsWith(PAGEBREAK_PREFIX)).length + 1;
    draft.design.sectionOrder.splice(Math.min(insertAt, draft.design.sectionOrder.length), 0, section.id);
  }
  return section;
}

export function removeSection(draft: Pick<Resume, 'content' | 'design'>, id: string): void {
  draft.content.sections = draft.content.sections.filter((s) => s.id !== id);
  draft.design.sectionOrder = draft.design.sectionOrder.filter((t) => t !== id);
  draft.content.sections.forEach((s, i) => (s.order = i));
}

/** Reorder section rows (by id). Updates content order + section tokens inside sectionOrder. */
export function reorderSections(draft: Pick<Resume, 'content' | 'design'>, orderedIds: string[]): void {
  const map = new Map(draft.content.sections.map((s) => [s.id, s]));
  const next = orderedIds.map((id) => map.get(id)).filter((s): s is Section => Boolean(s));
  for (const s of draft.content.sections) if (!orderedIds.includes(s.id)) next.push(s);
  next.forEach((s, i) => (s.order = i));
  draft.content.sections = next;
  let cursor = 0;
  draft.design.sectionOrder = draft.design.sectionOrder.map((t) => {
    if (!isSectionToken(t)) return t;
    const id = orderedIds[cursor];
    cursor += 1;
    return id && draft.content.sections.some((s) => s.id === id) ? id : t;
  });
  syncSectionOrder(draft);
}

/** Reorder the combined heading-layout tokens (sections + page breaks). `personal` stays first. */
export function reorderLayoutTokens(draft: Pick<Resume, 'content' | 'design'>, orderedTokens: string[]): void {
  const result = [PERSONAL_TOKEN, ...orderedTokens.filter((t) => t !== PERSONAL_TOKEN)];
  draft.design.sectionOrder = result;
  // Keep content.sections in the same relative order as their tokens.
  const ids = result.filter(isSectionToken);
  const map = new Map(draft.content.sections.map((s) => [s.id, s]));
  const sections: Section[] = [];
  for (const id of ids) {
    const s = map.get(id);
    if (s) {
      sections.push(s);
      map.delete(id);
    }
  }
  for (const s of map.values()) sections.push(s);
  sections.forEach((s, i) => (s.order = i));
  draft.content.sections = sections;
}

export function addPageBreak(draft: Pick<Resume, 'content' | 'design'>): string {
  const token = `${PAGEBREAK_PREFIX}${uid('pb')}`;
  syncSectionOrder(draft);
  draft.design.sectionOrder.push(token);
  return token;
}

export function removeLayoutToken(draft: Pick<Resume, 'content' | 'design'>, token: string): void {
  draft.design.sectionOrder = draft.design.sectionOrder.filter((t) => t !== token);
}

export function addEntry(draft: Pick<Resume, 'content'>, sectionId: string): Entry | null {
  const section = draft.content.sections.find((s) => s.id === sectionId);
  if (!section) return null;
  const entry = defaultEntry(section.type);
  section.entries.push(entry);
  return entry;
}

export function removeEntry(draft: Pick<Resume, 'content'>, sectionId: string, entryId: string): void {
  const section = draft.content.sections.find((s) => s.id === sectionId);
  if (!section) return;
  section.entries = section.entries.filter((e) => e.id !== entryId);
}

export function applySectionTitle(draft: Pick<Resume, 'content'>, sectionId: string, title: string): void {
  const section = draft.content.sections.find((s) => s.id === sectionId);
  if (!section) return;
  section.title = title;
  section.customName = section.type === 'custom' ? title : section.customName;
}

export function catalogLabel(type: SectionType): string {
  return catalogItem(type).label;
}

export function cloneContent<T>(value: T): T {
  return clone(value);
}
