import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  ChevronDown,
  CloudOff,
  Copy,
  Download,
  Eye,
  FileText,
  Pencil,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { EditorSidebar } from '../components/Sidebar';
import { PreviewCanvas } from '../components/PreviewCanvas';
import {
  CreateTemplateModal,
  DownloadModal,
  EditTitleModal,
  FeedbackModal,
  PreviewModal,
  ShareModal,
} from '../components/modals';
import { ConfirmDialog, Spinner, TickBox } from '../components/ui';
import { cn, timeAgo } from '../lib/utils';
import type { Resume } from '../types';
import { useResumeStore } from '../store/resumeStore';
import { toast } from '../store/uiStore';
import { ContentTab } from './editor/ContentTab';
import { CustomizeTab } from './editor/CustomizeTab';
import { AiToolsTab } from './editor/AiToolsTab';

export type EditorTab = 'content' | 'customization' | 'ai-tools';

/* ========================================================================== */
/*                              Resume switcher                               */
/* ========================================================================== */

function ResumeSwitcher({
  current,
  onRename,
  onDelete,
}: {
  current: Resume;
  onRename: (r: Resume) => void;
  onDelete: (r: Resume) => void;
}) {
  const navigate = useNavigate();
  const resumes = useResumeStore((s) => s.resumes);
  const duplicateById = useResumeStore((s) => s.duplicateById);
  const [open, setOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const list = resumes.some((r) => r.id === current.id) ? resumes : [current, ...resumes];

  const duplicate = async (r: Resume) => {
    if (busyId) return;
    setBusyId(r.id);
    try {
      const copy = await duplicateById(r.id);
      if (copy) toast(`"${copy.title}" created.`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not duplicate this resume.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="relative min-w-0" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Switch resume"
        className="flex min-h-[36px] min-w-0 max-w-full items-center gap-2 rounded-lg border border-line bg-panel px-3 py-1.5 text-left text-sm transition-colors duration-150 ease-out hover:border-line-strong hover:bg-hover"
      >
        <span className="hidden shrink-0 text-xs text-muted sm:inline">Resume:</span>
        <span className="min-w-0 max-w-[140px] truncate text-[13px] font-semibold text-ink sm:max-w-[220px]">{current.title}</span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 shrink-0 text-muted transition-transform duration-150 ease-out',
            open && 'rotate-180',
          )}
        />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute left-0 top-[calc(100%+6px)] z-50 w-[300px] max-w-[calc(100vw-24px)] overflow-hidden rounded-lg border border-line bg-panel p-1 animate-fade-in"
        >
          <div className="flex items-center justify-between px-2.5 pb-1.5 pt-2">
            <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-tertiary">Switch resume</span>
            <span className="text-[11px] text-muted">{list.length} total</span>
          </div>
          <div className="max-h-[280px] overflow-y-auto space-y-0.5">
            {list.map((r) => {
              const active = r.id === current.id;
              return (
                <div
                  key={r.id}
                  className={cn(
                    'group flex items-center gap-1 rounded-md border px-2 py-1.5 transition-colors duration-150 ease-out',
                    active ? 'border-line-strong bg-hover' : 'border-transparent hover:bg-hover',
                  )}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpen(false);
                      if (!active) navigate(`/resume/${r.id}/content`);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2.5 rounded px-1 py-0.5 text-left"
                  >
                    <TickBox checked={active} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-ink">{r.title}</span>
                      <span className="block text-[11px] text-muted">
                        {active ? 'Open now' : `Edited ${timeAgo(r.updatedAt)}`}
                      </span>
                    </span>
                  </button>
                  <div className="flex shrink-0 items-center gap-0.5 opacity-100 sm:opacity-50 sm:transition-opacity sm:duration-150 sm:ease-out sm:group-hover:opacity-100">
                    <button
                      type="button"
                      className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors duration-150 ease-out hover:bg-panel hover:text-ink"
                      title="Rename"
                      aria-label={`Rename ${r.title}`}
                      onClick={() => {
                        setOpen(false);
                        onRename(r);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors duration-150 ease-out hover:bg-panel hover:text-ink disabled:opacity-45"
                      title="Duplicate"
                      aria-label={`Duplicate ${r.title}`}
                      disabled={busyId === r.id}
                      onClick={() => void duplicate(r)}
                    >
                      {busyId === r.id ? <Spinner className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors duration-150 ease-out hover:bg-danger-bg hover:text-danger"
                      title="Delete"
                      aria-label={`Delete ${r.title}`}
                      onClick={() => {
                        setOpen(false);
                        onDelete(r);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-1 border-t border-line pt-1">
            <Link
              to="/resumes"
              className="flex items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-muted transition-colors duration-150 ease-out hover:bg-hover hover:text-ink"
            >
              <FileText className="h-3.5 w-3.5" /> All resumes
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/*                                 Save pill                                  */
/* ========================================================================== */

function SaveStatus() {
  const saveState = useResumeStore((s) => s.saveState);
  const flushSave = useResumeStore((s) => s.flushSave);
  const label =
    saveState === 'saving'
      ? 'Saving…'
      : saveState === 'dirty'
        ? 'Unsaved'
        : saveState === 'error'
          ? "Couldn't save"
          : saveState === 'saved'
            ? 'Saved'
            : 'Autosave on';
  return (
    <div
      className={cn(
        'hidden items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium sm:inline-flex',
        saveState === 'error'
          ? 'border-danger-border bg-danger-bg text-danger'
          : saveState === 'saved'
            ? 'border-success-border bg-success-bg text-success'
            : 'border-line bg-subtle text-muted',
      )}
      role="status"
      aria-live="polite"
    >
      {saveState === 'saving' ? (
        <Spinner className="h-3 w-3" />
      ) : saveState === 'error' ? (
        <CloudOff className="h-3 w-3" />
      ) : saveState === 'dirty' ? (
        <span className="h-1.5 w-1.5 rounded-full bg-warning" />
      ) : (
        <Check className="h-3 w-3" />
      )}
      <span>{label}</span>
      {saveState === 'error' && (
        <button type="button" onClick={() => void flushSave()} className="ml-0.5 inline-flex items-center gap-1 underline">
          <RefreshCw className="h-3 w-3" /> Retry
        </button>
      )}
    </div>
  );
}

/* ========================================================================== */
/*                                  Editor                                    */
/* ========================================================================== */

export function EditorPage({ tab }: { tab: EditorTab }) {
  const { resumeId = '' } = useParams();
  const navigate = useNavigate();
  const current = useResumeStore((s) => s.current);
  const currentError = useResumeStore((s) => s.currentError);
  const openResume = useResumeStore((s) => s.openResume);

  const [mobilePane, setMobilePane] = useState<'editor' | 'preview'>('editor');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [renaming, setRenaming] = useState<Resume | null>(null);
  const [deleting, setDeleting] = useState<Resume | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // Load resume when the route id changes.
  useEffect(() => {
    if (!resumeId) return;
    const state = useResumeStore.getState();
    if (state.current?.id === resumeId) return;
    void openResume(resumeId);
  }, [resumeId, openResume]);

  // Flush pending edits when leaving the editor or closing the tab.
  useEffect(() => {
    const flush = () => {
      void useResumeStore.getState().flushSave();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flush);
      void useResumeStore.getState().flushSave();
    };
  }, []);

  const openPreview = useCallback(() => setPreviewOpen(true), []);
  const openDownload = useCallback(() => setDownloadOpen(true), []);
  const openShare = useCallback(() => setShareOpen(true), []);
  const openFeedback = useCallback(() => setFeedbackOpen(true), []);
  const openTemplate = useCallback(() => setTemplateOpen(true), []);

  const onDelete = async () => {
    if (!deleting || deleteBusy) return;
    setDeleteBusy(true);
    try {
      const wasCurrent = current?.id === deleting.id;
      await useResumeStore.getState().deleteById(deleting.id);
      toast(`"${deleting.title}" deleted.`, 'info');
      setDeleting(null);
      if (wasCurrent) navigate('/resumes', { replace: true });
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not delete this resume.', 'error');
    } finally {
      setDeleteBusy(false);
    }
  };

  const loaded = current && current.id === resumeId;
  const showLoading = !loaded && !currentError;

  return (
    <div className="studio-shell">
      <EditorSidebar
        resumeId={resumeId}
        active={tab}
        actions={{ onPreview: openPreview, onDownload: openDownload, onShare: openShare }}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header className="z-20 flex shrink-0 items-center justify-between gap-2 border-b border-line bg-panel px-3 py-2.5 sm:px-5">
          {loaded ? (
            <>
              <ResumeSwitcher current={current} onRename={setRenaming} onDelete={setDeleting} />
              <div className="flex shrink-0 items-center gap-2">
                <SaveStatus />
                <button
                  type="button"
                  className="btn-secondary btn-sm hidden md:inline-flex lg:hidden"
                  onClick={openPreview}
                  aria-label="Preview resume"
                >
                  <Eye className="h-3.5 w-3.5" /> Preview
                </button>
                <button type="button" className="btn-primary btn-sm" onClick={openDownload}>
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Download</span>
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-between">
              <div className="h-8 w-36 animate-pulse rounded-md bg-subtle" />
              <div className="h-8 w-24 animate-pulse rounded-md bg-subtle" />
            </div>
          )}
        </header>

        {showLoading ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-24 text-center">
            <Spinner className="h-6 w-6 text-ink" />
            <p className="text-sm font-medium text-ink">Opening your resume…</p>
            <p className="text-xs text-muted">Restoring your latest changes.</p>
          </div>
        ) : !loaded ? (
          <div className="flex flex-1 items-center justify-center px-6 py-16">
            <div className="w-full max-w-md rounded-xl border border-line bg-panel p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-danger-border bg-danger-bg text-danger">
                <AlertCircle className="h-6 w-6" />
              </div>
              <h1 className="mt-4 text-lg font-semibold text-ink">We couldn't open this resume</h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">{currentError || 'This resume may have been deleted or the link is invalid.'}</p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                <Link to="/resumes" className="btn-secondary">
                  Back to My Resumes
                </Link>
                <button type="button" className="btn-primary" onClick={() => void openResume(resumeId)}>
                  <RefreshCw className="h-4 w-4" /> Try again
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="studio-body">
            {/* Left / Editor pane */}
            <div className="studio-editor-pane" data-mobile-hidden={mobilePane !== 'editor'}>
              <div className="min-h-0 flex-1 overflow-y-auto">
                {tab === 'content' && (
                  <ContentTab
                    resume={current}
                    onPreview={() => {
                      if (window.innerWidth < 768) setMobilePane('preview');
                      else openPreview();
                    }}
                    onDownload={openDownload}
                    onSwitchToCustomize={() => navigate(`/resume/${current.id}/customization`)}
                  />
                )}
                {tab === 'customization' && (
                  <CustomizeTab
                    resume={current}
                    onPreview={() => {
                      if (window.innerWidth < 768) setMobilePane('preview');
                      else openPreview();
                    }}
                    onDownload={openDownload}
                    onFeedback={openFeedback}
                    onCreateTemplate={openTemplate}
                  />
                )}
                {tab === 'ai-tools' && <AiToolsTab resume={current} onFeedback={openFeedback} />}
              </div>
            </div>

            {/* Right / Live preview pane */}
            <div className="studio-preview-pane" data-mobile-hidden={mobilePane !== 'preview'}>
              <div className="flex shrink-0 items-center justify-between border-b border-line bg-panel px-4 py-2.5 sm:px-5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted">
                  <Eye className="h-3.5 w-3.5" /> Live preview
                </span>
                <span className="rounded-md border border-line bg-subtle px-2 py-0.5 text-[11px] font-medium text-muted">
                  {current.design.pageFormat} · {current.design.columns === 'one' ? '1 column' : current.design.columns === 'mix' ? 'Mixed' : '2 columns'}
                </span>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto bg-canvas">
                <PreviewCanvas content={current.content} design={current.design} padding={28} maxScale={0.98} showPlaceholders />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile (<768px) fixed bottom Editor | Preview segmented switcher */}
      {loaded && (
        <nav className="studio-mobile-switcher" aria-label="Switch editor and preview">
          <div className="grid w-full grid-cols-2 gap-1 rounded-lg border border-line bg-subtle p-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mobilePane === 'editor'}
              onClick={() => setMobilePane('editor')}
              className={cn(
                'flex min-h-[38px] items-center justify-center gap-1.5 rounded-md border text-xs font-semibold transition-colors duration-150 ease-out',
                mobilePane === 'editor'
                  ? 'border-line-strong bg-btn-primary text-btn-primary-text'
                  : 'border-transparent text-muted hover:text-ink',
              )}
            >
              <Pencil className="h-3.5 w-3.5" /> Editor
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobilePane === 'preview'}
              onClick={() => setMobilePane('preview')}
              className={cn(
                'flex min-h-[38px] items-center justify-center gap-1.5 rounded-md border text-xs font-semibold transition-colors duration-150 ease-out',
                mobilePane === 'preview'
                  ? 'border-line-strong bg-btn-primary text-btn-primary-text'
                  : 'border-transparent text-muted hover:text-ink',
              )}
            >
              <Eye className="h-3.5 w-3.5" /> Preview
            </button>
          </div>
        </nav>
      )}

      {/* Modals */}
      {loaded && (
        <>
          <PreviewModal
            open={previewOpen}
            onClose={() => setPreviewOpen(false)}
            content={current.content}
            design={current.design}
            title={current.title}
            onDownload={() => {
              setPreviewOpen(false);
              setDownloadOpen(true);
            }}
          />
          <DownloadModal
            open={downloadOpen}
            onClose={() => setDownloadOpen(false)}
            content={current.content}
            design={current.design}
            title={current.title}
          />
          <ShareModal open={shareOpen} onClose={() => setShareOpen(false)} resume={current} />
          <CreateTemplateModal open={templateOpen} onClose={() => setTemplateOpen(false)} design={current.design} templateId={current.templateId} />
        </>
      )}
      <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />

      <EditTitleModal
        open={!!renaming}
        onClose={() => setRenaming(null)}
        initial={renaming?.title || ''}
        onSave={async (title) => {
          if (!renaming) return;
          if (current?.id === renaming.id) {
            useResumeStore.getState().setCurrentTitle(title);
            await useResumeStore.getState().flushSave();
          } else {
            await useResumeStore.getState().renameById(renaming.id, title);
          }
          toast('Resume name updated.', 'success');
        }}
      />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => {
          if (!deleteBusy) setDeleting(null);
        }}
        title="Delete this resume?"
        message={
          <>
            <span className="font-semibold text-ink">{deleting?.title}</span> will be permanently deleted, along with its shared link. This can't be undone.
          </>
        }
        confirmLabel="Delete resume"
        busy={deleteBusy}
        onConfirm={() => void onDelete()}
      />
    </div>
  );
}
