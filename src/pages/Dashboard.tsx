import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Copy,
  Download as DownloadIcon,
  FilePlus2,
  FileUp,
  Languages,
  MoreVertical,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { Brand } from '../components/Brand';
import { ImportResumeModal } from '../components/ImportResumeModal';
import { DownloadModal, EditTitleModal, TranslateModal } from '../components/modals';
import { SidebarShell } from '../components/SidebarShell';
import { TemplatePicker, TemplatePickerModal } from '../components/TemplatePicker';
import { ConfirmDialog, Spinner } from '../components/ui';
import { ResumeThumbnail } from '../lib/ResumePreview';
import { PAGE_SIZES } from '../lib/renderModel';
import { cn, timeAgo } from '../lib/utils';
import type { Resume } from '../types';
import { useResumeStore } from '../store/resumeStore';
import { toast } from '../store/uiStore';

function ResumeCard({
  resume,
  menuOpen,
  onToggleMenu,
  onCloseMenu,
  onView,
  onDuplicate,
  onRename,
  onTranslate,
  onDownload,
  onDelete,
  duplicating,
}: {
  resume: Resume;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onView: () => void;
  onDuplicate: () => void;
  onRename: () => void;
  onTranslate: () => void;
  onDownload: () => void;
  onDelete: () => void;
  duplicating: boolean;
}) {
  const menuRef = useRef<HTMLDivElement>(null);
  const page = PAGE_SIZES[resume.design.pageFormat];

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) onCloseMenu();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMenu();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen, onCloseMenu]);

  const menuItems: { label: string; icon: React.ReactNode; onClick: () => void; danger?: boolean }[] = [
    { label: 'Edit resume name', icon: <Pencil className="h-3.5 w-3.5" />, onClick: onRename },
    { label: 'Duplicate', icon: <Copy className="h-3.5 w-3.5" />, onClick: onDuplicate },
    { label: 'AI translate', icon: <Languages className="h-3.5 w-3.5" />, onClick: onTranslate },
    { label: 'Download PDF', icon: <DownloadIcon className="h-3.5 w-3.5" />, onClick: onDownload },
    { label: 'Delete', icon: <Trash2 className="h-3.5 w-3.5" />, onClick: onDelete, danger: true },
  ];

  return (
    <article className="group relative rounded-xl border border-line bg-panel p-2.5 transition-colors duration-150 ease-out hover:border-line-strong">
      <div className="relative flex justify-center overflow-hidden rounded-lg border border-line bg-subtle px-4 pb-0 pt-5">
        <div className="pointer-events-none">
          <div className="w-[260px] max-w-full">
            <ThumbWrap resume={resume} />
          </div>
        </div>
        {/* Flat hover overlay */}
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[var(--backdrop)] opacity-0 transition-opacity duration-150 ease-out group-hover:opacity-100 group-focus-within:opacity-100">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-btn-primary px-4 py-2 text-xs font-medium text-btn-primary-text">
            Open resume
          </span>
        </div>
        {/* Open layer */}
        <button
          type="button"
          onClick={onView}
          aria-label={`Open ${resume.title}`}
          className="absolute inset-0 z-10 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
        />
        {/* Duplicate button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDuplicate();
          }}
          disabled={duplicating}
          tabIndex={-1}
          className="pointer-events-none absolute left-1/2 top-1/2 z-20 mt-10 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-lg border border-line bg-panel px-3.5 py-1.5 text-xs font-medium text-ink opacity-0 transition-opacity duration-150 ease-out hover:bg-hover focus-visible:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100 disabled:opacity-60"
        >
          {duplicating ? <Spinner className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {duplicating ? 'Duplicating…' : 'Duplicate'}
        </button>
      </div>

      {/* Kebab menu */}
      <div ref={menuRef} className="absolute right-4 top-4 z-30">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleMenu();
          }}
          aria-label={`More actions for ${resume.title}`}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-panel text-ink transition-colors duration-150 ease-out hover:border-line-strong hover:bg-hover',
            menuOpen && 'border-line-strong bg-hover',
          )}
        >
          <MoreVertical className="h-4 w-4" />
        </button>
        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 top-9 z-30 w-48 overflow-hidden rounded-lg border border-line bg-panel p-1 animate-fade-in"
          >
            {menuItems.map((item) => (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseMenu();
                  item.onClick();
                }}
                className={cn(
                  'flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium transition-colors duration-150 ease-out',
                  item.danger ? 'text-danger hover:bg-danger-bg' : 'text-ink hover:bg-hover',
                )}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="px-1.5 pb-1 pt-3">
        <button type="button" onClick={onView} className="block w-full text-left">
          <span className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink" title={resume.title}>
              {resume.title}
            </span>
            {resume.share.enabled && (
              <span className="shrink-0 rounded-md border border-success-border bg-success-bg px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-success">
                Shared
              </span>
            )}
          </span>
          <span className="mt-0.5 block text-xs text-muted">
            Edited {timeAgo(resume.updatedAt)} · {page.w === 794 ? 'A4' : 'Letter'}
          </span>
        </button>
      </div>
    </article>
  );
}

/** Fixed-height clipped live thumbnail — always flat pure white paper. */
function ThumbWrap({ resume }: { resume: Resume }) {
  const width = 260;
  const height = Math.round((width / PAGE_SIZES[resume.design.pageFormat].w) * PAGE_SIZES[resume.design.pageFormat].h * 0.72);
  return (
    <div style={{ height, width }} className="max-w-full overflow-hidden">
      <ResumeThumbnail content={resume.content} design={resume.design} width={width} className="!rounded-t-md !border-b-0" />
    </div>
  );
}

function CardSkeleton() {
  return (
    <div className="rounded-xl border border-line bg-panel p-2.5">
      <div className="h-[250px] animate-pulse rounded-lg bg-subtle" />
      <div className="px-1.5 pb-1 pt-3">
        <div className="h-4 w-1/2 animate-pulse rounded bg-hover" />
        <div className="mt-2 h-3 w-2/3 animate-pulse rounded bg-subtle" />
      </div>
    </div>
  );
}

export function DashboardPage() {
  const navigate = useNavigate();
  const resumes = useResumeStore((s) => s.resumes);
  const listLoading = useResumeStore((s) => s.listLoading);
  const listLoaded = useResumeStore((s) => s.listLoaded);
  const listError = useResumeStore((s) => s.listError);
  const fetchResumes = useResumeStore((s) => s.fetchResumes);
  const duplicateById = useResumeStore((s) => s.duplicateById);
  const renameById = useResumeStore((s) => s.renameById);
  const deleteById = useResumeStore((s) => s.deleteById);
  const closeResume = useResumeStore((s) => s.closeResume);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<Resume | null>(null);
  const [deleting, setDeleting] = useState<Resume | null>(null);
  const [translating, setTranslating] = useState<Resume | null>(null);
  const [downloading, setDownloading] = useState<Resume | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    closeResume();
    void fetchResumes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sorted = useMemo(() => [...resumes].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)), [resumes]);
  const showSkeleton = (listLoading && !listLoaded) || (!listLoaded && !listError);

  const openResume = (r: Resume) => navigate(`/resume/${r.id}/content`);

  const onDuplicate = async (r: Resume) => {
    if (duplicatingId) return;
    setDuplicatingId(r.id);
    try {
      const copy = await duplicateById(r.id);
      if (copy) toast(`"${copy.title}" created.`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not duplicate this resume.', 'error');
    } finally {
      setDuplicatingId(null);
    }
  };

  const onDelete = async () => {
    if (!deleting || deleteBusy) return;
    setDeleteBusy(true);
    try {
      await deleteById(deleting.id);
      toast(`"${deleting.title}" deleted.`, 'info');
      setDeleting(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not delete this resume.', 'error');
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <SidebarShell>
      <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-8 sm:py-8">
        {showSkeleton ? (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="h-7 w-40 animate-pulse rounded bg-hover" />
                <div className="mt-2.5 h-4 w-64 animate-pulse rounded bg-subtle" />
              </div>
            </div>
            <div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <CardSkeleton key={i} />
              ))}
            </div>
          </>
        ) : listError && !resumes.length ? (
          <div className="mx-auto mt-10 max-w-lg rounded-xl border border-line bg-panel p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-danger-border bg-danger-bg text-danger">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-lg font-semibold text-ink">We couldn't load your resumes</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">{listError}</p>
            <button type="button" className="btn-primary mt-6" onClick={() => void fetchResumes()}>
              <RefreshCw className="h-4 w-4" /> Try again
            </button>
          </div>
        ) : sorted.length === 0 ? (
          <div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <Link to="/resumes" className="lg:hidden">
                <Brand />
              </Link>
              <button type="button" className="btn-secondary btn-sm" onClick={() => setImportOpen(true)}>
                <FileUp className="h-4 w-4" /> Import resume
              </button>
            </div>
            <TemplatePicker mode="onboarding" onOpenImport={() => setImportOpen(true)} />
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">My Resumes</h1>
                <p className="mt-1 text-sm text-muted">
                  {sorted.length} {sorted.length === 1 ? 'resume' : 'resumes'} · autosaved to your account.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className="btn-secondary" onClick={() => setImportOpen(true)}>
                  <FileUp className="h-4 w-4" /> Import resume
                </button>
                <button type="button" className="btn-primary" onClick={() => setPickerOpen(true)}>
                  <Plus className="h-4 w-4" /> New resume
                </button>
              </div>
            </div>

            {listError && (
              <div className="mt-5 flex items-center gap-2 rounded-lg border border-warning-border bg-warning-bg px-4 py-2.5 text-xs text-warning">
                <AlertCircle className="h-4 w-4 shrink-0" /> Couldn't refresh the latest changes ({listError}).
                <button type="button" className="font-semibold underline" onClick={() => void fetchResumes()}>
                  Retry
                </button>
              </div>
            )}

            <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {sorted.map((r) => (
                <ResumeCard
                  key={r.id}
                  resume={r}
                  menuOpen={menuFor === r.id}
                  onToggleMenu={() => setMenuFor((m) => (m === r.id ? null : r.id))}
                  onCloseMenu={() => setMenuFor((m) => (m === r.id ? null : m))}
                  onView={() => openResume(r)}
                  onDuplicate={() => void onDuplicate(r)}
                  onRename={() => setRenaming(r)}
                  onTranslate={() => setTranslating(r)}
                  onDownload={() => setDownloading(r)}
                  onDelete={() => setDeleting(r)}
                  duplicating={duplicatingId === r.id}
                />
              ))}
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="group flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-line-strong bg-panel p-6 text-center transition-colors duration-150 ease-out hover:border-ink hover:bg-hover"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-subtle text-ink transition-colors duration-150 ease-out group-hover:border-line-strong group-hover:bg-panel">
                  <FilePlus2 className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-ink">Create a new resume</span>
                  <span className="mt-0.5 block text-xs text-muted">Start from a template or blank canvas</span>
                </span>
              </button>
            </div>
          </>
        )}
      </div>

      <TemplatePickerModal open={pickerOpen} onClose={() => setPickerOpen(false)} onOpenImport={() => setImportOpen(true)} />
      <ImportResumeModal open={importOpen} onClose={() => setImportOpen(false)} onSwitchToTemplates={() => setPickerOpen(true)} />

      <EditTitleModal
        open={!!renaming}
        onClose={() => setRenaming(null)}
        initial={renaming?.title || ''}
        onSave={async (title) => {
          if (!renaming) return;
          await renameById(renaming.id, title);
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

      <TranslateModal open={!!translating} onClose={() => setTranslating(null)} resume={translating} />

      {downloading && (
        <DownloadModal
          open={!!downloading}
          onClose={() => setDownloading(null)}
          content={downloading.content}
          design={downloading.design}
          title={downloading.title}
        />
      )}
    </SidebarShell>
  );
}
