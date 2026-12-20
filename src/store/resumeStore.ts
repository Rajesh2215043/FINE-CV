import { create } from 'zustand';
import type { Resume, ResumeContent, ResumeTemplate } from '../types';
import * as api from '../lib/api';
import { blankDefaults } from '../lib/defaults';
import { clone } from '../lib/utils';
import { applyTemplateToDesign, makeRecord, makeResumeTitle } from '../lib/templates';

const DRAFT_PREFIX = 'flowcv:draft:';
const draftKey = (id: string) => `${DRAFT_PREFIX}${id}`;

interface DraftPayload {
  savedAt: number;
  resume: Resume;
}

function writeDraft(resume: Resume) {
  try {
    localStorage.setItem(draftKey(resume.id), JSON.stringify({ savedAt: Date.now(), resume } satisfies DraftPayload));
  } catch {
    /* storage full / unavailable */
  }
}

function readDraft(id: string): DraftPayload | null {
  try {
    const raw = localStorage.getItem(draftKey(id));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DraftPayload;
    if (parsed && parsed.resume && parsed.resume.id === id) return parsed;
  } catch {
    /* ignore */
  }
  return null;
}

function clearDraft(id: string) {
  try {
    localStorage.removeItem(draftKey(id));
  } catch {
    /* ignore */
  }
}

function clearAllDrafts() {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith(DRAFT_PREFIX)) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}

export type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

interface ResumeState {
  resumes: Resume[];
  listLoading: boolean;
  listLoaded: boolean;
  listError: string | null;

  current: Resume | null;
  currentLoading: boolean;
  currentError: string | null;
  version: number;
  savedVersion: number;
  saveState: SaveState;
  lastSavedAt: string | null;

  fetchResumes: () => Promise<void>;
  openResume: (id: string) => Promise<boolean>;
  closeResume: () => void;
  createFromTemplate: (template: ResumeTemplate) => Promise<Resume>;
  createBlank: () => Promise<Resume>;
  createFromImport: (content: ResumeContent, template: ResumeTemplate | null) => Promise<Resume>;
  duplicateById: (id: string) => Promise<Resume | null>;
  renameById: (id: string, title: string) => Promise<void>;
  deleteById: (id: string) => Promise<void>;
  updateCurrent: (mutator: (draft: Resume) => void) => void;
  flushSave: () => Promise<void>;
  updateShare: (patch: { enabled?: boolean; showDownload?: boolean }) => Promise<void>;
  applyTemplate: (template: ResumeTemplate) => void;
  setCurrentTitle: (title: string) => void;
  /** Duplicate any resume and apply a local transform (AI tools demo). Returns the new resume. */
  translateById: (
    id: string,
    suffix: string,
    transform: (content: ResumeContent, design: Resume['design']) => { content: ResumeContent; design: Resume['design'] },
  ) => Promise<Resume | null>;
  reset: () => void;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let inFlight: Promise<void> | null = null;
let pendingFlush = false;

function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void useResumeStore.getState().flushSave();
  }, 900);
}

function cancelScheduledSave() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
}

const initialData = {
  resumes: [] as Resume[],
  listLoading: false,
  listLoaded: false,
  listError: null as string | null,
  current: null as Resume | null,
  currentLoading: false,
  currentError: null as string | null,
  version: 0,
  savedVersion: 0,
  saveState: 'idle' as SaveState,
  lastSavedAt: null as string | null,
};

export const useResumeStore = create<ResumeState>((set, get) => ({
  ...initialData,

  fetchResumes: async () => {
    set({ listLoading: true, listError: null });
    try {
      const list = await api.listResumes();
      set({ resumes: list, listLoading: false, listLoaded: true });
    } catch (err) {
      set({ listLoading: false, listLoaded: true, listError: api.friendlyError(err) });
    }
  },

  openResume: async (id) => {
    const existing = get().current;
    if (existing && existing.id === id) return true;

    // Flush the previous resume before switching.
    if (existing) await get().flushSave();
    cancelScheduledSave();

    set({ currentLoading: true, currentError: null, current: null, version: 0, savedVersion: 0, saveState: 'idle' });
    try {
      let remote: Resume | null = get().resumes.find((r) => r.id === id) || null;
      if (!remote) remote = await api.getResume(id);
      if (!remote) {
        set({ currentLoading: false, currentError: 'This resume could not be found.' });
        return false;
      }
      const draft = readDraft(id);
      let resume = remote;
      let version = 0;
      let saveState: SaveState = 'idle';
      if (draft && draft.resume.id === id) {
        if (draft.savedAt > Date.parse(remote.updatedAt) + 500) {
          resume = draft.resume;
          version = 1;
          saveState = 'dirty';
          writeDraft(resume);
        } else {
          clearDraft(id);
        }
      }
      set({
        current: resume,
        currentLoading: false,
        currentError: null,
        version,
        savedVersion: 0,
        saveState,
        lastSavedAt: resume.updatedAt,
      });
      // Refresh the list row with the latest remote/normalized record.
      set((s) => ({ resumes: s.resumes.some((r) => r.id === resume.id) ? s.resumes : [resume, ...s.resumes] }));
      if (saveState === 'dirty') scheduleSave();
      return true;
    } catch (err) {
      set({ currentLoading: false, currentError: api.friendlyError(err) });
      return false;
    }
  },

  closeResume: () => {
    cancelScheduledSave();
    set({ current: null, currentError: null, currentLoading: false, version: 0, savedVersion: 0, saveState: 'idle' });
  },

  createFromTemplate: async (template) => {
    const titles = get().resumes.map((r) => r.title);
    const record = makeRecord(template, makeResumeTitle(titles), { populated: true });
    const created = await api.createResume(record);
    set((s) => ({
      resumes: [created, ...s.resumes.filter((r) => r.id !== created.id)],
      current: created,
      listLoaded: true,
      version: 0,
      savedVersion: 0,
      saveState: 'saved',
      lastSavedAt: created.updatedAt,
      currentError: null,
    }));
    return created;
  },

  createBlank: async () => {
    const titles = get().resumes.map((r) => r.title);
    const record = makeRecord(null, makeResumeTitle(titles), { populated: false });
    const created = await api.createResume(record);
    set((s) => ({
      resumes: [created, ...s.resumes.filter((r) => r.id !== created.id)],
      current: created,
      listLoaded: true,
      version: 0,
      savedVersion: 0,
      saveState: 'saved',
      lastSavedAt: created.updatedAt,
      currentError: null,
    }));
    return created;
  },

  createFromImport: async (content, template) => {
    const titles = get().resumes.map((r) => r.title);
    const title = makeResumeTitle(titles);
    const record = makeRecord(template, title, { populated: !!template });
    record.content = { ...content, sections: content.sections.map((s, i) => ({ ...s, order: i })) };
    const design = template ? applyTemplateToDesign(record.design, template) : blankDefaults();
    design.sectionOrder = ['personal', ...record.content.sections.map((s) => s.id)];
    record.design = design;
    record.templateId = design.templateId;
    const created = await api.createResume(record);
    set((s) => ({
      resumes: [created, ...s.resumes.filter((r) => r.id !== created.id)],
      current: created,
      listLoaded: true,
      version: 0,
      savedVersion: 0,
      saveState: 'saved',
      lastSavedAt: created.updatedAt,
      currentError: null,
    }));
    return created;
  },

  duplicateById: async (id) => {
    const list = get().resumes;
    const source = list.find((r) => r.id === id) || (await api.getResume(id));
    if (!source) return null;
    const created = await api.duplicateResume(source, list.map((r) => r.title));
    set((s) => ({ resumes: [created, ...s.resumes] }));
    return created;
  },

  renameById: async (id, rawTitle) => {
    const title = rawTitle.trim() || 'Untitled Resume';
    const updated = await api.updateResume(id, { title });
    set((s) => ({
      resumes: s.resumes.map((r) => (r.id === id ? { ...r, title, updatedAt: updated.updatedAt } : r)),
      current: s.current && s.current.id === id ? { ...s.current, title, updatedAt: updated.updatedAt } : s.current,
    }));
  },

  deleteById: async (id) => {
    await api.deleteResume(id);
    if (get().current?.id === id) cancelScheduledSave();
    clearDraft(id);
    set((s) => ({
      resumes: s.resumes.filter((r) => r.id !== id),
      current: s.current && s.current.id === id ? null : s.current,
    }));
  },

  updateCurrent: (mutator) => {
    const current = get().current;
    if (!current) return;
    const draft = clone(current);
    mutator(draft);
    writeDraft(draft);
    set((s) => ({
      current: draft,
      version: s.version + 1,
      saveState: 'dirty',
    }));
    scheduleSave();
  },

  flushSave: async () => {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    if (inFlight) {
      pendingFlush = true;
      return inFlight;
    }
    const state = get();
    const snapshot = state.current;
    if (!snapshot) return;
    if (state.version === state.savedVersion) {
      if (state.saveState === 'dirty' || state.saveState === 'error') set({ saveState: 'saved' });
      return;
    }
    const versionAtSave = state.version;
    set({ saveState: 'saving' });
    inFlight = (async () => {
      try {
        const updated = await api.updateResume(snapshot.id, {
          content: snapshot.content,
          design: snapshot.design,
          templateId: snapshot.templateId,
        });
        const latest = get();
        const newSaved = Math.max(latest.savedVersion, versionAtSave);
        const sameCurrent = latest.current && latest.current.id === snapshot.id;
        if (sameCurrent) {
          const cur = latest.current as Resume;
          const done = latest.version === newSaved;
          set({
            current: { ...cur, createdAt: updated.createdAt, updatedAt: updated.updatedAt },
            savedVersion: newSaved,
            lastSavedAt: updated.updatedAt,
            saveState: done ? 'saved' : 'dirty',
          });
        } else {
          set({ savedVersion: newSaved, saveState: 'saved' });
        }
        set((s) => ({
          resumes: s.resumes.map((r) =>
            r.id === snapshot.id
              ? {
                  ...r,
                  content: snapshot.content,
                  design: snapshot.design,
                  templateId: snapshot.templateId,
                  createdAt: updated.createdAt,
                  updatedAt: updated.updatedAt,
                }
              : r,
          ),
        }));
        if (get().version === newSaved) {
          clearDraft(snapshot.id);
        } else if (get().current) {
          writeDraft(get().current as Resume);
          scheduleSave();
        }
      } catch {
        set({ saveState: 'error' });
      } finally {
        inFlight = null;
        if (pendingFlush) {
          pendingFlush = false;
          void get().flushSave();
        }
      }
    })();
    return inFlight;
  },

  updateShare: async (patch) => {
    const current = get().current;
    if (!current) return;
    const enabled = patch.enabled !== undefined ? patch.enabled : current.share.enabled;
    const showDownload = patch.showDownload !== undefined ? patch.showDownload : current.share.showDownload;
    const updated = await api.updateResume(current.id, { shareEnabled: enabled, shareShowDownload: showDownload });
    set((s) => ({
      current:
        s.current && s.current.id === current.id
          ? { ...s.current, share: { ...s.current.share, enabled, showDownload } }
          : s.current,
      resumes: s.resumes.map((r) => (r.id === current.id ? { ...r, share: { ...r.share, enabled, showDownload }, updatedAt: updated.updatedAt } : r)),
    }));
  },

  applyTemplate: (template) => {
    get().updateCurrent((draft) => {
      draft.design = applyTemplateToDesign(draft.design, template);
      draft.templateId = template.id;
      // put sections in the appropriate columns for the new column mode
      const compact = ['skills', 'languages', 'certificates', 'interests', 'declaration'];
      draft.content.sections.forEach((sec) => {
        if (draft.design.columns === 'one') sec.column = 'right';
        else sec.column = compact.includes(sec.type) ? 'left' : 'right';
      });
    });
  },

  setCurrentTitle: (title) => {
    get().updateCurrent((draft) => {
      draft.title = title;
    });
  },

  translateById: async (id, suffix, transform) => {
    const list = get().resumes;
    const current = get().current;
    if (current && current.id === id) await get().flushSave();
    const source = current && current.id === id ? get().current : list.find((r) => r.id === id) || (await api.getResume(id));
    if (!source) return null;
    const titles = get().resumes.map((r) => r.title);
    const copy = await api.duplicateResume(source, titles);
    const mod = transform(clone(copy.content), clone(copy.design));
    let title = `${source.title} (${suffix})`;
    let n = 2;
    const taken = new Set(titles);
    while (taken.has(title)) {
      title = `${source.title} (${suffix} ${n})`;
      n += 1;
    }
    const updated = await api.updateResume(copy.id, {
      title,
      content: mod.content,
      design: mod.design,
      templateId: mod.design.templateId,
    });
    set((s) => ({
      resumes: [updated, ...s.resumes.filter((r) => r.id !== updated.id)],
      current: s.current && s.current.id === updated.id ? updated : s.current,
    }));
    return updated;
  },

  reset: () => {
    cancelScheduledSave();
    inFlight = null;
    pendingFlush = false;
    clearAllDrafts();
    set({ ...initialData });
  },
}));
