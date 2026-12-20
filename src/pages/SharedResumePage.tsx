import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, Download, FileQuestion, RefreshCw, ShieldCheck } from 'lucide-react';
import { Brand } from '../components/Brand';
import { PreviewCanvas } from '../components/PreviewCanvas';
import { DownloadModal } from '../components/modals';
import { Spinner, ThemeToggle } from '../components/ui';
import { friendlyError, getSharedResume, type PublicSharedResume } from '../lib/api';
import { isUuid, timeAgo } from '../lib/utils';

type LoadState = 'loading' | 'ready' | 'not-found' | 'error';

export function SharedResumePage() {
  const { shareId = '' } = useParams();
  const [state, setState] = useState<LoadState>('loading');
  const [resume, setResume] = useState<PublicSharedResume | null>(null);
  const [error, setError] = useState('');
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!isUuid(shareId)) {
      setState('not-found');
      setResume(null);
      return;
    }
    setState('loading');
    setError('');
    getSharedResume(shareId)
      .then((data) => {
        if (cancelled) return;
        if (!data) {
          setResume(null);
          setState('not-found');
        } else {
          setResume(data);
          setState('ready');
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setError(friendlyError(err));
        setState('error');
      });
    return () => {
      cancelled = true;
    };
  }, [shareId, attempt]);

  useEffect(() => {
    const prev = document.title;
    if (state === 'ready' && resume) document.title = `${resume.title} · Shared resume`;
    else if (state === 'not-found') document.title = 'Shared resume not found';
    return () => {
      document.title = prev;
    };
  }, [state, resume]);

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      {/* Flat top bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-panel">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to="/" aria-label="Fine CV home" className="shrink-0">
            <Brand />
          </Link>
          <div className="min-w-0 flex-1 text-center">
            {state === 'ready' && resume ? (
              <div className="mx-auto max-w-md">
                <p className="truncate text-sm font-semibold text-ink" title={resume.title}>
                  {resume.title}
                </p>
                <p className="hidden text-[11px] text-muted sm:block">Updated {timeAgo(resume.updatedAt)} · Read-only shared copy</p>
              </div>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle compact />
            {state === 'ready' && resume?.showDownload && (
              <button type="button" className="btn-primary btn-sm" onClick={() => setDownloadOpen(true)}>
                <Download className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Download PDF</span>
                <span className="sm:hidden">PDF</span>
              </button>
            )}
            <Link to="/resumes" className="btn-secondary btn-sm hidden md:inline-flex">
              Build your own
            </Link>
          </div>
        </div>
      </header>

      <main className="flex flex-1 flex-col">
        {state === 'loading' && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-28 text-center">
            <Spinner className="h-6 w-6 text-ink" />
            <p className="text-sm font-medium text-ink">Opening the shared resume…</p>
            <p className="text-xs text-muted">Fetching the latest saved version.</p>
          </div>
        )}

        {state === 'not-found' && (
          <div className="flex flex-1 items-center justify-center px-4 py-16">
            <div className="w-full max-w-md rounded-xl border border-line bg-panel p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-line bg-subtle text-ink">
                <FileQuestion className="h-6 w-6" />
              </div>
              <h1 className="mt-4 text-lg font-semibold tracking-tight text-ink">This shared link isn't available</h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                The link may be incomplete, or the owner has turned off sharing for this resume.
              </p>
              <Link to="/resumes" className="btn-primary mt-6">
                Go to Fine CV
              </Link>
            </div>
          </div>
        )}

        {state === 'error' && (
          <div className="flex flex-1 items-center justify-center px-4 py-16">
            <div className="w-full max-w-md rounded-xl border border-line bg-panel p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-danger-border bg-danger-bg text-danger">
                <AlertCircle className="h-6 w-6" />
              </div>
              <h1 className="mt-4 text-lg font-semibold tracking-tight text-ink">We couldn't load this resume</h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">{error || 'Something went wrong while fetching the shared resume.'}</p>
              <button type="button" className="btn-primary mt-6" onClick={() => setAttempt((a) => a + 1)}>
                <RefreshCw className="h-4 w-4" /> Try again
              </button>
            </div>
          </div>
        )}

        {state === 'ready' && resume && (
          <>
            <div className="flex-1 bg-canvas">
              <div className="mx-auto w-full max-w-[900px] px-2 sm:px-4">
                <PreviewCanvas content={resume.content} design={resume.design} padding={28} maxScale={1} />
              </div>
            </div>

            <footer className="border-t border-line bg-panel px-4 py-4">
              <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
                <p className="inline-flex items-center gap-1.5 text-xs text-muted">
                  <ShieldCheck className="h-3.5 w-3.5 text-success" /> Private link · only people with this URL can view this resume.
                </p>
                <Link to="/resumes" className="text-xs font-medium text-ink underline underline-offset-2 hover:opacity-80">
                  Create your own resume →
                </Link>
              </div>
            </footer>

            <DownloadModal
              open={downloadOpen}
              onClose={() => setDownloadOpen(false)}
              content={resume.content}
              design={resume.design}
              title={resume.title}
            />
          </>
        )}
      </main>
    </div>
  );
}

export default SharedResumePage;
