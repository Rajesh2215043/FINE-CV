import type { AccentTarget, Design, ResumeTemplate, SectionType, TemplateCategory } from '../types';
import {
  PAGEBREAK_PREFIX,
  blankDefaults,
  createBlankContent,
  createSampleContent,
  populatedDefaults,
  sampleSectionOrder,
  allAccentTargets,
} from './defaults';
import { clone, uuid } from './utils';

const PALETTE = ['#18181B', '#1F4D3D', '#1E293B', '#5B2333', '#6B4F3B'];

const slugify = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const accentSubset = (keys: AccentTarget[]): Record<AccentTarget, boolean> => {
  const base = allAccentTargets(false);
  keys.forEach((k) => (base[k] = true));
  return base;
};

interface Archetype {
  id: string;
  category: TemplateCategory;
  names: string[];
  apply: (d: Design) => void;
}

const archetypes: Archetype[] = [
  {
    id: 'classic',
    category: 'simple',
    names: ['Classic Clear', 'Classic Serif', 'Refined', 'Atlantic Horizon', 'McKinsey', 'Harvard', 'Corporate', 'Executive', 'Heritage'],
    apply: (d) => {
      d.font = { body: 'alegreya', name: 'same' };
      d.columns = 'two';
      d.headerPosition = 'top';
      d.columnWidthLeft = 32;
      d.headings = { style: 'underline', capitalization: 'capitalize', icons: 'none' };
      d.header = { ...d.header, textAlign: 'left', detailsArrangement: 'icon', iconStyle: 'circleOutline' };
      d.photo = { ...d.photo, position: 'right', shape: 'round' };
      d.colors.apply = accentSubset(['name', 'headings', 'headingLine', 'headerIcons', 'bars', 'linkIcons']);
      d.sectionOptions.skills = { display: 'rows', rowSpacing: 'tight', startBullets: true, subinfo: 'colon' };
    },
  },
  {
    id: 'atlantic',
    category: 'modern',
    names: ['Atlantic Blue', 'Atlantic Tide', 'Harbor', 'Coastal', 'Mariner', 'Bay Line', 'Pier', 'Navy Line', 'Seaboard'],
    apply: (d) => {
      d.font = { body: 'source-sans-pro', name: 'same' };
      d.columns = 'two';
      d.headerPosition = 'left';
      d.columnWidthLeft = 34;
      d.headings = { style: 'bar', capitalization: 'uppercase', icons: 'outline' };
      d.header = { ...d.header, textAlign: 'left', detailsArrangement: 'bar', iconStyle: 'roundedOutline' };
      d.photo = { ...d.photo, position: 'left', shape: 'squareRounded', size: 'l' };
      d.colors.apply = accentSubset(['name', 'headings', 'headingLine', 'headerIcons', 'bars', 'dates', 'linkIcons']);
      d.sectionOptions.skills = { display: 'bubble', rowSpacing: 'tight', startBullets: false, subinfo: 'dash' };
    },
  },
  {
    id: 'mercury',
    category: 'modern',
    names: ['Mercury Flow', 'Silver Banner', 'Mercury Wave', 'Mercury Mist', 'Mercury Arc', 'Mercury Core', 'Mercury Prime', 'Mercury Night', 'Mercury Line'],
    apply: (d) => {
      d.font = { body: 'karla', name: 'same' };
      d.columns = 'two';
      d.headerPosition = 'top';
      d.columnWidthLeft = 30;
      d.headings = { style: 'shortLine', capitalization: 'capitalize', icons: 'filled' };
      d.header = { ...d.header, textAlign: 'left', detailsArrangement: 'icon', iconStyle: 'none' };
      d.photo = { ...d.photo, position: 'right', shape: 'round', size: 'm' };
      d.colors.apply = accentSubset(['name', 'headings', 'headingLine', 'headerIcons', 'bars', 'dates']);
      d.sectionOptions.skills = { display: 'level', rowSpacing: 'spacious', startBullets: false, subinfo: 'colon' };
    },
  },
  {
    id: 'trueblue',
    category: 'simple',
    names: ['True Blue', 'Cobalt Edge', 'Blue Ribbon', 'Royal Blue', 'Azure', 'Indigo', 'Sapphire', 'Blue Steel', 'Cobalt'],
    apply: (d) => {
      d.font = { body: 'lato', name: 'same' };
      d.columns = 'one';
      d.headerPosition = 'top';
      d.headings = { style: 'shortLine', capitalization: 'uppercase', icons: 'none' };
      d.header = { ...d.header, textAlign: 'center', detailsArrangement: 'bullet', iconStyle: 'none' };
      d.photo = { ...d.photo, position: 'top', shape: 'round', size: 'm' };
      d.colors.apply = accentSubset(['name', 'headings', 'headingLine', 'headerIcons', 'bars']);
      d.sectionOptions.skills = { display: 'compact', rowSpacing: 'tight', startBullets: false, subinfo: 'dash' };
    },
  },
  {
    id: 'editorial',
    category: 'creative',
    names: ['Editorial Rule', 'Editorial', 'Manuscript', 'Columnist', 'Headline', 'Press', 'Gazette', 'Folio', 'Chronicle'],
    apply: (d) => {
      d.font = { body: 'crimson-pro', name: 'same' };
      d.columns = 'one';
      d.headerPosition = 'left';
      d.headings = { style: 'underline', capitalization: 'uppercase', icons: 'none' };
      d.header = { ...d.header, textAlign: 'left', detailsArrangement: 'bar', iconStyle: 'none' };
      d.photo = { ...d.photo, position: 'left', shape: 'portrait', size: 'l' };
      d.spacing.marginLR = 14;
      d.colors.apply = accentSubset(['name', 'headings', 'headingLine', 'dates', 'entrySubtitle']);
      d.sectionOptions.skills = { display: 'rows', rowSpacing: 'spacious', startBullets: false, subinfo: 'colon' };
    },
  },
  {
    id: 'quicksilver',
    category: 'simple',
    names: ['Quicksilver', 'Slate Focus', 'Slate', 'Graphite', 'Ash', 'Pewter', 'Steel', 'Stone', 'Monolith'],
    apply: (d) => {
      d.font = { body: 'work-sans', name: 'same' };
      d.columns = 'two';
      d.headerPosition = 'top';
      d.columnWidthLeft = 36;
      d.headings = { style: 'dots', capitalization: 'capitalize', icons: 'none' };
      d.header = { ...d.header, textAlign: 'left', detailsArrangement: 'icon', iconStyle: 'squareOutline' };
      d.photo = { ...d.photo, position: 'right', shape: 'squareRounded', size: 's' };
      d.colors.apply = accentSubset(['name', 'headings', 'headingLine', 'headerIcons', 'bars', 'linkIcons']);
      d.sectionOptions.skills = { display: 'rows', rowSpacing: 'tight', startBullets: false, subinfo: 'colon' };
    },
  },
  {
    id: 'saffron',
    category: 'creative',
    names: ['Saffron Line', 'Saffron', 'Amber', 'Marigold', 'Golden', 'Honey', 'Ochre', 'Sunburst', 'Harvest'],
    apply: (d) => {
      d.font = { body: 'jost', name: 'same' };
      d.columns = 'one';
      d.headerPosition = 'right';
      d.headings = { style: 'bar', capitalization: 'uppercase', icons: 'filled' };
      d.header = { ...d.header, textAlign: 'left', detailsArrangement: 'icon', iconStyle: 'squareFilled' };
      d.photo = { ...d.photo, position: 'right', shape: 'round', size: 'l' };
      d.colors.mode = 'multi';
      d.colors.background = '#FFF7ED';
      d.colors.text = '#292524';
      d.colors.area = 'full';
      d.colors.apply = accentSubset(['name', 'headings', 'headingLine', 'headerIcons', 'bars', 'linkIcons', 'dates']);
      d.sectionOptions.skills = { display: 'bubble', rowSpacing: 'spacious', startBullets: false, subinfo: 'colon' };
    },
  },
  {
    id: 'precision',
    category: 'modern',
    names: ['Precision Line', 'Precision', 'Steady Form', 'Steady', 'Blueprint', 'Gridline', 'Draft', 'Measure', 'Caliber'],
    apply: (d) => {
      d.font = { body: 'ibm-plex-sans', name: 'same' };
      d.columns = 'two';
      d.headerPosition = 'top';
      d.columnWidthLeft = 33;
      d.headings = { style: 'bar', capitalization: 'uppercase', icons: 'outline' };
      d.header = { ...d.header, textAlign: 'left', detailsArrangement: 'bar', iconStyle: 'squareOutline' };
      d.photo = { ...d.photo, position: 'left', shape: 'square', size: 'm' };
      d.colors.apply = accentSubset(['name', 'headings', 'headingLine', 'headerIcons', 'bars', 'dates', 'entryTitle', 'linkIcons']);
      d.sectionOptions.skills = { display: 'grid', rowSpacing: 'tight', startBullets: false, subinfo: 'bracket' };
    },
  },
  {
    id: 'hunter',
    category: 'simple',
    names: ['Hunter Green', 'Hunter', 'Evergreen', 'Forest', 'Pine', 'Sage', 'Meadow', 'Botanic', 'Cedar'],
    apply: (d) => {
      d.font = { body: 'lora', name: 'same' };
      d.columns = 'one';
      d.headerPosition = 'left';
      d.headings = { style: 'underline', capitalization: 'capitalize', icons: 'outline' };
      d.header = { ...d.header, textAlign: 'left', detailsArrangement: 'bullet', iconStyle: 'circleOutline' };
      d.photo = { ...d.photo, position: 'left', shape: 'round', size: 'm' };
      d.colors.apply = accentSubset(['name', 'headings', 'headingLine', 'headerIcons', 'bars', 'linkIcons']);
      d.sectionOptions.certificates = { display: 'rows', rowSpacing: 'tight', startBullets: false, subinfo: 'dash' };
    },
  },
  {
    id: 'designer',
    category: 'creative',
    names: ['Designer', 'Neon Green', 'Creative', 'Studio', 'Portfolio', 'Prism', 'Palette', 'Mosaic', 'Canvas'],
    apply: (d) => {
      d.font = { body: 'mulish', name: 'same' };
      d.columns = 'mix';
      d.headerPosition = 'top';
      d.columnWidthLeft = 34;
      d.headings = { style: 'dots', capitalization: 'uppercase', icons: 'filled' };
      d.header = { ...d.header, textAlign: 'center', detailsArrangement: 'icon', iconStyle: 'circleFilled' };
      d.photo = { ...d.photo, position: 'top', shape: 'round', size: 'l' };
      d.spacing.marginLR = 13;
      d.colors.apply = accentSubset(['name', 'jobTitle', 'headings', 'headingLine', 'headerIcons', 'bars', 'dates', 'linkIcons']);
      d.sectionOptions.interests = { display: 'bubble', rowSpacing: 'spacious', startBullets: false, subinfo: 'colon' };
    },
  },
  {
    id: 'banner',
    category: 'modern',
    names: ['Banner', 'Shield', 'Crest', 'Civic', 'Capitol', 'Union', 'Monarch', 'Regent', 'Summit'],
    apply: (d) => {
      d.font = { body: 'barlow', name: 'same' };
      d.columns = 'one';
      d.headerPosition = 'top';
      d.headings = { style: 'plain', capitalization: 'uppercase', icons: 'none' };
      d.header = { ...d.header, textAlign: 'center', detailsArrangement: 'bar', iconStyle: 'squareFilled' };
      d.photo = { ...d.photo, position: 'right', shape: 'square', size: 'm' };
      d.colors.mode = 'multi';
      d.colors.area = 'header';
      d.colors.background = '#EEF2FF';
      d.colors.text = '#1E1B4B';
      d.colors.apply = accentSubset(['name', 'headings', 'headingLine', 'headerIcons', 'bars', 'dates']);
      d.sectionOptions.skills = { display: 'grid', rowSpacing: 'tight', startBullets: false, subinfo: 'colon' };
    },
  },
  {
    id: 'modernist',
    category: 'modern',
    names: ['Modern', 'Metro', 'Urban', 'Nexus', 'Verve', 'Pulse', 'Current', 'Momentum', 'Vanguard'],
    apply: (d) => {
      d.font = { body: 'rubik', name: 'same' };
      d.columns = 'two';
      d.headerPosition = 'left';
      d.columnWidthLeft = 34;
      d.headings = { style: 'shortLine', capitalization: 'uppercase', icons: 'filled' };
      d.header = { ...d.header, textAlign: 'left', detailsArrangement: 'icon', iconStyle: 'roundedFilled' };
      d.photo = { ...d.photo, position: 'left', shape: 'squareRounded', size: 'l' };
      d.colors.apply = accentSubset(['name', 'headings', 'headingLine', 'headerIcons', 'bars', 'dates', 'linkIcons']);
      d.sectionOptions.skills = { display: 'level', rowSpacing: 'tight', startBullets: false, subinfo: 'colon' };
    },
  },
];

const buildTemplates = (): ResumeTemplate[] => {
  const list: ResumeTemplate[] = [];
  archetypes.forEach((arch, aIdx) => {
    arch.names.forEach((name, i) => {
      const d = populatedDefaults();
      arch.apply(d);
      d.colors.accent = PALETTE[(i + aIdx) % PALETTE.length];
      const id = slugify(name);
      d.templateId = id;
      list.push({
        id,
        name,
        category: arch.category,
        archetype: arch.id,
        design: clone(d),
      });
    });
  });
  return list;
};

export const TEMPLATES: ResumeTemplate[] = buildTemplates();

export const getTemplate = (id: string): ResumeTemplate =>
  TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];

export const TEMPLATE_CATEGORIES: { key: 'all' | TemplateCategory; label: string }[] = [
  { key: 'all', label: 'All Templates' },
  { key: 'simple', label: 'Simple' },
  { key: 'modern', label: 'Modern' },
  { key: 'creative', label: 'Creative' },
];

/** Apply a template to an existing design, keeping page setup + section order. */
export const applyTemplateToDesign = (current: Design, template: ResumeTemplate): Design => {
  const next = clone(template.design);
  next.pageFormat = current.pageFormat;
  next.language = current.language;
  next.dateFormat = current.dateFormat;
  next.customDateFormat = current.customDateFormat;
  next.sectionOrder = [...current.sectionOrder];
  next.fontSize.base = current.fontSize.base;
  next.spacing.marginLR = current.spacing.marginLR;
  next.spacing.marginTB = current.spacing.marginTB;
  next.templateId = template.id;
  return next;
};

/** Assign columns to sections based on a template archetype's column mode. */
export const reassignSectionColumns = (
  sections: { id: string; type: SectionType; column: 'left' | 'right' }[],
  design: Design,
) => {
  const compact: SectionType[] = ['skills', 'languages', 'certificates', 'interests', 'declaration'];
  if (design.columns === 'one') return sections;
  return sections.map((s) => ({
    ...s,
    column: compact.includes(s.type) || design.headerPosition === 'left' ? (compact.includes(s.type) ? 'left' : 'right') : s.column,
  }));
};

export const makeResumeTitle = (existingTitles: string[]): string => {
  let n = 1;
  let title = `Resume ${n}`;
  while (existingTitles.includes(title)) {
    n += 1;
    title = `Resume ${n}`;
  }
  return title;
};

export const makeRecord = (
  template: ResumeTemplate | null,
  title: string,
  opts: { populated: boolean },
) => {
  const content = opts.populated ? createSampleContent() : createBlankContent();
  const design = template ? clone(template.design) : blankDefaults();
  if (opts.populated && template) {
    design.sectionOrder = sampleSectionOrder(content);
    design.templateId = template.id;
  } else {
    design.sectionOrder = ['personal'];
    if (template) design.templateId = template.id;
  }
  return {
    id: uuid(),
    title,
    templateId: design.templateId,
    content,
    design,
    share: { enabled: false, shareToken: uuid(), showDownload: false },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
};

export const pageBreakTokens = (order: string[]) => order.filter((t) => t.startsWith(PAGEBREAK_PREFIX));
