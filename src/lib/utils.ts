import { clsx, type ClassValue } from 'clsx';
import type { Design } from '../types';

export const cn = (...inputs: ClassValue[]) => clsx(inputs);

export const uid = (prefix = 'id'): string => {
  try {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return `${prefix}-${crypto.randomUUID()}`;
  } catch {
    /* ignore */
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
};

export const uuid = (): string => {
  try {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  } catch {
    /* ignore */
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

export const MONTHS_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
export const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const ordinal = (n: number): string => {
  const rem100 = n % 100;
  if (rem100 >= 11 && rem100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
};

export const parseDateValue = (value: string): { y: number; m: number; d: number } | null => {
  if (!value) return null;
  const match = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?/.exec(value.trim());
  if (match) {
    const y = Number(match[1]);
    const m = Math.min(12, Math.max(1, Number(match[2])));
    const d = Math.min(31, Math.max(1, Number(match[3] || 1)));
    return { y, m, d };
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return { y: parsed.getFullYear(), m: parsed.getMonth() + 1, d: parsed.getDate() };
};

export const formatDate = (value: string | { y: number; m: number; d: number }, pattern: string): string => {
  const parts = typeof value === 'string' ? parseDateValue(value) : value;
  if (!parts) return '';
  const { y, m, d } = parts;
  const map: Record<string, string> = {
    YYYY: String(y),
    YY: String(y).slice(-2),
    MMMM: MONTHS_FULL[m - 1],
    MMM: MONTHS_SHORT[m - 1],
    MM: String(m).padStart(2, '0'),
    M: String(m),
    Do: ordinal(d),
    DD: String(d).padStart(2, '0'),
    D: String(d),
  };
  return pattern.replace(/YYYY|YY|MMMM|MMM|MM|M|Do|DD|D/g, (token) => map[token] ?? token);
};

export const DATE_EXAMPLE_DATE = { y: 2026, m: 12, d: 20 };

export const formatDateExample = (formatKey: string, custom?: string): string => {
  if (formatKey === 'Custom') return formatDate(DATE_EXAMPLE_DATE, custom || 'DD MMM YYYY');
  return formatDate(DATE_EXAMPLE_DATE, formatKey);
};

export const activeDateFormat = (design: Design): string => {
  if (design.dateFormat === 'Custom') return design.customDateFormat?.trim() || 'DD MMM YYYY';
  return design.dateFormat || 'DD/MM/YYYY';
};

export const formatResumeDate = (value: string, design: Design): string => {
  if (!value) return '';
  const trimmed = value.trim();
  const fmt = activeDateFormat(design);
  // If the user explicitly stored a month-only value (YYYY-MM), strip day tokens so we don't invent "01".
  if (/^\d{4}-\d{2}$/.test(trimmed)) {
    const monthFmt = fmt
      .replace(/\bDo\b|\bDD\b|\bD\b/g, '')
      .replace(/^[./\s,-]+|[./\s,-]+$/g, '')
      .replace(/([./\s,-]){2,}/g, '$1')
      .trim();
    return formatDate(trimmed, monthFmt || 'MM/YYYY');
  }
  return formatDate(trimmed, fmt);
};

export const timeAgo = (iso: string): string => {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return 'just now';
  const diff = Math.max(0, Date.now() - then);
  const sec = Math.floor(diff / 1000);
  if (sec < 45) return 'just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${Math.max(1, min)} minute${min === 1 ? '' : 's'} ago`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? '' : 's'} ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks} week${weeks === 1 ? '' : 's'} ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${Math.max(1, months)} month${months === 1 ? '' : 's'} ago`;
  const years = Math.floor(days / 365);
  return `${years} year${years === 1 ? '' : 's'} ago`;
};

export const hexToRgba = (hex: string, alpha: number): string => {
  let h = (hex || '').replace('#', '').trim();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (h.length !== 6 || /[^0-9a-f]/i.test(h)) return `rgba(90, 47, 228, ${alpha})`;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const normalizeUrl = (value: string): string => {
  const v = (value || '').trim();
  if (!v) return '';
  if (/^(https?:|mailto:|tel:)/i.test(v)) return v;
  return `https://${v}`;
};

export const initials = (name: string): string => {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
};

export const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

export const roundTo = (value: number, step: number): number => Math.round(value / step) * step;

export const formatSigned = (value: number, digits = 1): string => {
  const rounded = Number(value.toFixed(digits));
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(digits);
  return rounded > 0 ? `+${text}` : text;
};

export const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error || new Error('Could not read file'));
    reader.readAsDataURL(file);
  });

export const compressImageFile = async (file: File, maxSize = 640, quality = 0.86): Promise<string> => {
  const dataUrl = await readFileAsDataUrl(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not load image'));
    image.src = dataUrl;
  });
  const ratio = Math.min(1, maxSize / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * ratio));
  const h = Math.max(1, Math.round(img.height * ratio));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const type = file.type === 'image/png' && dataUrl.length < 900_000 ? 'image/png' : 'image/jpeg';
  return canvas.toDataURL(type, quality);
};

export const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
};

export const sanitizeFilename = (name: string): string =>
  (name || 'resume').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'resume';

export const isUuid = (value: string): boolean =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

export const clone = <T,>(value: T): T => {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value)) as T;
};
