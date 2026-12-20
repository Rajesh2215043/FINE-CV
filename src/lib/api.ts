import type { Design, Entry, PersonalLink, Resume, ResumeContent, Section } from '../types';
import { blankDefaults, defaultEntry } from './defaults';
import { isSupabaseConfigured, supabase } from './supabase';
import { clone, isUuid, uuid } from './utils';

const RESUME_COLS =
  'id,title,template_id,content,design,share_enabled,share_token,share_show_download,created_at,updated_at';

type AnyObj = Record<string, unknown>;

const isPlainObject = (v: unknown): v is AnyObj =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Deep merge saved values over defaults; arrays and primitives from saved win. */
function mergeDeep<T>(base: T, saved: unknown): T {
  if (!isPlainObject(base) || !isPlainObject(saved)) {
    return (saved === undefined || saved === null ? base : saved) as T;
  }
  const out: AnyObj = { ...base };
  for (const key of Object.keys(saved)) {
    const b = (base as AnyObj)[key];
    const s = saved[key];
    if (isPlainObject(b) && isPlainObject(s)) out[key] = mergeDeep(b, s);
    else if (s !== undefined) out[key] = s;
  }
  return out as T;
}

function normalizeEntry(raw: unknown, type?: string): Entry {
  const src = isPlainObject(raw) ? raw : {};
  const base = defaultEntry('custom');
  const entry: Entry = {
    ...base,
    id: typeof src.id === 'string' && src.id ? src.id : base.id,
    title: typeof src.title === 'string' ? src.title : '',
    subtitle: typeof src.subtitle === 'string' ? src.subtitle : '',
    location: typeof src.location === 'string' ? src.location : '',
    startDate: typeof src.startDate === 'string' ? src.startDate : '',
    endDate: typeof src.endDate === 'string' ? src.endDate : '',
    description: typeof src.description === 'string' ? src.description : '',
  };
  if (typeof src.level === 'number') entry.level = Math.max(0, Math.min(5, src.level));
  if (typeof src.url === 'string') entry.url = src.url;
  if (typeof src.techStack === 'string') entry.techStack = src.techStack;
  if (typeof src.mentor === 'string') entry.mentor = src.mentor;
  if (typeof src.score === 'string') entry.score = src.score;
  if (
    src.descriptionAlign === 'left' ||
    src.descriptionAlign === 'center' ||
    src.descriptionAlign === 'right' ||
    src.descriptionAlign === 'justify'
  ) {
    entry.descriptionAlign = src.descriptionAlign;
  }
  if (type && ['skills', 'languages', 'interests', 'certificates'].includes(type) && entry.level === undefined) {
    entry.level = 4;
  }
  return entry;
}

function normalizeSection(raw: unknown, index: number): Section | null {
  if (!isPlainObject(raw)) return null;
  const type = (typeof raw.type === 'string' ? raw.type : 'custom') as Section['type'];
  const entriesRaw = Array.isArray(raw.entries) ? raw.entries : [];
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : uuid(),
    type,
    customName: typeof raw.customName === 'string' ? raw.customName : undefined,
    title: typeof raw.title === 'string' ? raw.title : typeof raw.customName === 'string' ? raw.customName : 'Section',
    icon: typeof raw.icon === 'string' ? raw.icon : 'FileText',
    visible: raw.visible === undefined ? true : Boolean(raw.visible),
    order: typeof raw.order === 'number' ? raw.order : index,
    column: raw.column === 'left' ? 'left' : 'right',
    entries: entriesRaw.map((e) => normalizeEntry(e, type)),
  };
}

function normalizeContent(raw: unknown): ResumeContent {
  const src = isPlainObject(raw) ? raw : {};
  const p = isPlainObject(src.personal) ? src.personal : {};
  const linksRaw = Array.isArray(src.links) ? src.links : [];
  const links: PersonalLink[] = linksRaw.filter(isPlainObject).map((l) => ({
    id: typeof l.id === 'string' && l.id ? l.id : uuid(),
    label: typeof l.label === 'string' ? l.label : 'Link',
    value: typeof l.value === 'string' ? l.value : '',
    icon: (['linkedin', 'github', 'code', 'globe', 'twitter', 'link'].includes(String(l.icon))
      ? l.icon
      : 'link') as PersonalLink['icon'],
  }));
  const sections = (Array.isArray(src.sections) ? src.sections : [])
    .map((s, i) => normalizeSection(s, i))
    .filter((s): s is Section => Boolean(s));
  return {
    personal: {
      fullName: typeof p.fullName === 'string' ? p.fullName : '',
      jobTitle: typeof p.jobTitle === 'string' ? p.jobTitle : '',
      email: typeof p.email === 'string' ? p.email : '',
      phone: typeof p.phone === 'string' ? p.phone : '',
      address: typeof p.address === 'string' ? p.address : '',
      photo: typeof p.photo === 'string' && p.photo ? p.photo : undefined,
    },
    links,
    sections,
  };
}

function normalizeDesign(raw: unknown): Design {
  const merged = mergeDeep(blankDefaults(), isPlainObject(raw) ? raw : {});
  // Ensure date format fields exist after older saves
  if (!merged.customDateFormat) merged.customDateFormat = 'DD MMM YYYY';
  if (!Array.isArray(merged.sectionOrder)) merged.sectionOrder = ['personal'];
  merged.columnWidthLeft = Math.max(20, Math.min(80, merged.columnWidthLeft || 32));
  return merged;
}

type Row = Record<string, unknown>;

function rowToResume(row: Row): Resume {
  const updatedAt = String(row.updated_at || new Date().toISOString());
  return {
    id: String(row.id),
    title: String(row.title || 'Untitled Resume'),
    templateId: String(row.template_id || 'classic-clear'),
    content: normalizeContent(row.content),
    design: normalizeDesign(row.design),
    share: {
      enabled: Boolean(row.share_enabled),
      shareToken: String(row.share_token || ''),
      showDownload: Boolean(row.share_show_download),
    },
    createdAt: String(row.created_at || updatedAt),
    updatedAt,
  };
}

function requireClient() {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.');
}

export async function listResumes(): Promise<Resume[]> {
  requireClient();
  const { data, error } = await supabase
    .from('resumes')
    .select(RESUME_COLS)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return (data || []).map((r) => rowToResume(r as Row));
}

export async function getResume(id: string): Promise<Resume | null> {
  requireClient();
  if (!isUuid(id)) return null;
  const { data, error } = await supabase.from('resumes').select(RESUME_COLS).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? rowToResume(data as Row) : null;
}

export async function createResume(resume: Resume): Promise<Resume> {
  requireClient();
  const payload = {
    id: isUuid(resume.id) ? resume.id : uuid(),
    title: resume.title,
    template_id: resume.templateId,
    content: resume.content,
    design: resume.design,
    share_enabled: resume.share.enabled,
    share_token: isUuid(resume.share.shareToken) ? resume.share.shareToken : uuid(),
    share_show_download: resume.share.showDownload,
  };
  const { data, error } = await supabase.from('resumes').insert(payload).select(RESUME_COLS).single();
  if (error) throw error;
  return rowToResume(data as Row);
}

export interface ResumePatch {
  title?: string;
  templateId?: string;
  content?: ResumeContent;
  design?: Design;
  shareEnabled?: boolean;
  shareShowDownload?: boolean;
}

export async function updateResume(id: string, patch: ResumePatch): Promise<Resume> {
  requireClient();
  const payload: Row = {};
  if (patch.title !== undefined) payload.title = patch.title;
  if (patch.templateId !== undefined) payload.template_id = patch.templateId;
  if (patch.content !== undefined) payload.content = patch.content;
  if (patch.design !== undefined) payload.design = patch.design;
  if (patch.shareEnabled !== undefined) payload.share_enabled = patch.shareEnabled;
  if (patch.shareShowDownload !== undefined) payload.share_show_download = patch.shareShowDownload;
  if (!Object.keys(payload).length) return (await getResume(id)) as Resume;
  const { data, error } = await supabase.from('resumes').update(payload).eq('id', id).select(RESUME_COLS).single();
  if (error) throw error;
  return rowToResume(data as Row);
}

export async function deleteResume(id: string): Promise<void> {
  requireClient();
  const { error } = await supabase.from('resumes').delete().eq('id', id);
  if (error) throw error;
}

export async function duplicateResume(resume: Resume, titles: string[]): Promise<Resume> {
  requireClient();
  let title = `${resume.title} (Copy)`;
  let n = 2;
  while (titles.includes(title)) {
    title = `${resume.title} (Copy ${n})`;
    n += 1;
  }
  const copy: Resume = {
    ...clone(resume),
    id: uuid(),
    title,
    share: { enabled: false, shareToken: uuid(), showDownload: false },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  return createResume(copy);
}

export interface PublicSharedResume {
  id: string;
  title: string;
  templateId: string;
  content: ResumeContent;
  design: Design;
  showDownload: boolean;
  updatedAt: string;
}

export async function getSharedResume(token: string): Promise<PublicSharedResume | null> {
  requireClient();
  if (!isUuid(token)) return null;
  const { data, error } = await supabase.rpc('get_shared_resume', { p_token: token });
  if (error) throw error;
  const rows = (Array.isArray(data) ? data : data ? [data] : []) as Row[];
  if (!rows.length) return null;
  const row = rows[0];
  return {
    id: String(row.id),
    title: String(row.title || 'Resume'),
    templateId: String(row.template_id || 'classic-clear'),
    content: normalizeContent(row.content),
    design: normalizeDesign(row.design),
    showDownload: Boolean(row.share_show_download),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

export async function createCustomTemplate(input: { name: string; templateId: string; design: Design }): Promise<void> {
  requireClient();
  const { error } = await supabase.from('custom_templates').insert({
    name: input.name,
    template_id: input.templateId,
    design: input.design,
  });
  if (error) throw error;
}

export async function submitFeedback(message: string): Promise<void> {
  requireClient();
  const { error } = await supabase.from('feedback').insert({ message });
  if (error) throw error;
}

export function friendlyError(err: unknown): string {
  if (!err) return 'Something went wrong. Please try again.';
  const anyErr = err as { message?: string; error_description?: string; msg?: string };
  const msg = anyErr.message || anyErr.error_description || anyErr.msg || String(err);
  if (/Invalid login credentials/i.test(msg)) return 'Incorrect email or password. Please try again.';
  if (/Email not confirmed/i.test(msg)) return 'Please confirm your email address before signing in.';
  if (/User already registered/i.test(msg)) return 'An account with this email already exists. Try signing in instead.';
  if (/Password should be at least/i.test(msg)) return 'Password must be at least 6 characters long.';
  if (/rate limit|too many/i.test(msg)) return 'Too many attempts. Please wait a moment and try again.';
  if (/Failed to fetch|NetworkError/i.test(msg)) return 'Network error. Check your connection and try again.';
  return msg;
}
