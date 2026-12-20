import catalog from '../fontCatalog.json';

export interface FontDef {
  label: string;
  slug: string;
  group: 'serif' | 'sans' | 'mono';
  google: string;
}

export const FONTS = catalog as FontDef[];

export const FONT_GROUPS: { key: 'serif' | 'sans' | 'mono'; label: string }[] = [
  { key: 'serif', label: 'SERIF' },
  { key: 'sans', label: 'SANS' },
  { key: 'mono', label: 'MONO' },
];

export const getFont = (slug: string): FontDef =>
  FONTS.find((f) => f.slug === slug) || FONTS.find((f) => f.slug === 'source-sans-pro')!;

export const cssFontFamily = (slug: string): string => {
  const font = getFont(slug);
  const fallback = font.group === 'serif' ? 'Georgia, serif' : font.group === 'mono' ? '"Courier New", monospace' : 'Arial, Helvetica, sans-serif';
  return `'Rv ${font.slug}', ${fallback}`;
};

export const fontLabel = (slug: string): string => getFont(slug).label;
