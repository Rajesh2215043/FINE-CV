import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Languages,
  Link2,
  Loader2,
  Lock,
  Mail,
  Send,
  Share2,
  Sparkles,
} from 'lucide-react';
import type { Design, Resume, ResumeContent } from '../types';
import { TRANSLATE_LANGUAGES } from '../lib/defaults';
import { friendlyError, createCustomTemplate, submitFeedback } from '../lib/api';
import { downloadResumePdf } from '../lib/pdf';
import { translateResumeOffline } from '../lib/translate';
import { cn, isUuid } from '../lib/utils';
import { useResumeStore } from '../store/resumeStore';
import { toast } from '../store/uiStore';
import { Checkbox, Modal, Spinner, TickBox } from './ui';
import { PreviewCanvas } from './PreviewCanvas';

/* ========================================================================== */
/*                              Preview modal                                 */
/* ========================================================================== */

export function PreviewModal({
  open,
  onClose,
  content,
  design,
  title,
  onDownload,
}: {
  open: boolean;
  onClose: () => void;
  content: ResumeContent;
  design: Design;
  title: string;
  onDownload?: () => void;
}) {
  const [zoom, setZoom] = useState(1);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Preview"
      subtitle={title}
      maxWidth="max-w-5xl"
      className="h-[94vh]"
      bodyClassName="!overflow-hidden bg-canvas p-0"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {[
              { v: 0.9, l: 'Fit' },
              { v: 1, l: '100%' },
              { v: 1.25, l: '125%' },
              { v: 1.5, l: '150%' },
            ].map((z) => (
              <button
                key={z.l}
                type="button"
                onClick={() => setZoom(z.v)}
                className={cn('chip', zoom === z.v && 'chip-active')}
              >
                {z.l}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Close
            </button>
            {onDownload && (
              <button type="button" className="btn-primary" onClick={onDownload}>
                <Download className="h-4 w-4" /> Download PDF
              </button>
            )}
          </div>
        </div>
      }
    >
      <div className="h-full overflow-auto">
        <div style={{ width: zoom > 1 ? `${zoom * 100}%` : undefined }} className={cn('mx-auto', zoom <= 1 && 'w-full')}>
          <PreviewCanvas content={content} design={design} maxScale={zoom <= 1 ? 0.9 * zoom : zoom} padding={24} showPlaceholders />
        </div>
      </div>
    </Modal>
  );
}

/* ========================================================================== */
/*                              Download modal                                */
/* ========================================================================== */

export function DownloadModal({
  open,
  onClose,
  content,
  design,
  title,
}: {
  open: boolean;
  onClose: () => void;
  content: ResumeContent;
  design: Design;
  title: string;
}) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setDone(false);
      setError('');
      setBusy(false);
    }
  }, [open]);

  const onDownload = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await downloadResumePdf(content, design, title);
      setDone(true);
      toast('Your PDF has been downloaded.', 'success');
    } catch (err) {
      const msg = friendlyError(err);
      setError(`We couldn't build your PDF. ${msg}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Download"
      subtitle="Save a crisp, selectable-text PDF of your resume."
      maxWidth="max-w-md"
      icon={
        <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-subtle text-ink">
          <Download className="h-4 w-4" />
        </span>
      }
    >
      {error && (
        <div role="alert" className="mb-3 rounded-lg border border-danger-border bg-danger-bg px-3.5 py-2.5 text-xs leading-relaxed text-danger">
          {error}
        </div>
      )}
      <button
        type="button"
        onClick={onDownload}
        disabled={busy}
        className={cn(
          'flex w-full items-center gap-3.5 rounded-xl border p-4 text-left transition-colors duration-150 ease-out',
          done ? 'border-success-border bg-success-bg' : 'border-line bg-panel hover:border-line-strong hover:bg-hover',
          busy && 'opacity-70',
        )}
      >
        <span
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border',
            done ? 'border-success-border bg-panel text-success' : 'border-line bg-subtle text-ink',
          )}
        >
          {busy ? <Spinner className="h-4 w-4" /> : done ? <Check className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-ink">{busy ? 'Preparing your PDF…' : done ? 'Downloaded — click to save again' : 'Save PDF to device'}</span>
          <span className="mt-0.5 block text-xs text-muted">
            {design.pageFormat} · {design.columns === 'one' ? 'Single column' : design.columns === 'mix' ? 'Mixed layout' : 'Two columns'} · Fonts embedded
          </span>
        </span>
        {!busy && !done && <Download className="h-4 w-4 shrink-0 text-muted" />}
      </button>
      <p className="mt-3 text-center text-[11px] leading-relaxed text-muted">
        Your file is generated in your browser and named <span className="font-semibold text-ink">{title || 'Resume'}.pdf</span>.
      </p>
    </Modal>
  );
}

/* ========================================================================== */
/*                                Share modal                                 */
/* ========================================================================== */

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy copy */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export function ShareModal({ open, onClose, resume }: { open: boolean; onClose: () => void; resume: Pick<Resume, 'title' | 'share'> }) {
  const updateShare = useResumeStore((s) => s.updateShare);
  const [busy, setBusy] = useState<'enable' | 'download' | null>(null);
  const [copied, setCopied] = useState(false);
  const share = resume.share;
  const link = share.enabled && isUuid(share.shareToken) ? `${window.location.origin}/resume/${share.shareToken}` : '';

  useEffect(() => {
    if (open) {
      setCopied(false);
      setBusy(null);
    }
  }, [open]);

  const toggleEnabled = async (next: boolean) => {
    setBusy('enable');
    try {
      await updateShare({ enabled: next });
      if (next) toast('Sharing enabled — your private link is ready.', 'success');
      else toast('Sharing disabled. Your link no longer works.', 'info');
    } catch (err) {
      toast(friendlyError(err), 'error');
    } finally {
      setBusy(null);
    }
  };

  const toggleDownload = async (next: boolean) => {
    setBusy('download');
    try {
      await updateShare({ showDownload: next });
    } catch (err) {
      toast(friendlyError(err), 'error');
    } finally {
      setBusy(null);
    }
  };

  const onCopy = async () => {
    if (!link) return;
    const ok = await copyText(link);
    if (ok) {
      setCopied(true);
      toast('Link copied to clipboard.', 'success');
      window.setTimeout(() => setCopied(false), 2200);
    } else {
      toast('Could not copy automatically — select the link and copy it manually.', 'error');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Get your private resume link"
      subtitle="Enable sharing and copy your private link to share your resume 🔗"
      maxWidth="max-w-lg"
      icon={
        <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-subtle text-ink">
          <Share2 className="h-4 w-4" />
        </span>
      }
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-line bg-subtle p-3.5">
          <p className="mb-2 text-xs leading-relaxed text-muted">Create a private link anyone can open — no account needed.</p>
          <Checkbox
            checked={share.enabled}
            disabled={busy !== null}
            onChange={(v) => void toggleEnabled(v)}
            label={
              <span className="inline-flex items-center gap-2">
                Enable sharing
                {busy === 'enable' && <Spinner className="h-3.5 w-3.5" />}
              </span>
            }
          />
        </div>

        <div>
          <label className="label" htmlFor="share-link">
            Private link
          </label>
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                id="share-link"
                readOnly
                value={link || (share.enabled ? 'Generating your link…' : 'Enable sharing to generate your link')}
                onFocus={(e) => e.currentTarget.select()}
                className="input truncate pl-9 pr-3 font-medium"
              />
            </div>
            <button type="button" className="btn-primary shrink-0 px-4" onClick={onCopy} disabled={!link}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-line bg-panel p-2">
          <Checkbox
            checked={share.showDownload}
            disabled={!share.enabled || busy !== null}
            onChange={(v) => void toggleDownload(v)}
            label="Display download button"
            description="Visitors will see a Download PDF button on your shared resume page."
          />
        </div>

        <div className="flex items-start gap-2.5 rounded-lg border border-line bg-subtle px-3.5 py-2.5 text-xs leading-relaxed text-muted">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Only people with this link can view your resume. Your contact details and edits are never public unless you enable sharing. Disable sharing at any time to revoke access.
          </span>
        </div>
      </div>
    </Modal>
  );
}

/* ========================================================================== */
/*                         Create template modal                              */
/* ========================================================================== */

export function CreateTemplateModal({
  open,
  onClose,
  design,
  templateId,
}: {
  open: boolean;
  onClose: () => void;
  design: Design;
  templateId: string;
}) {
  const [name, setName] = useState('');
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (open) {
      setChecked(false);
      setName('');
      setError('');
      setBusy(false);
      setSaved(false);
    }
  }, [open]);

  const onSubmit = async () => {
    if (!checked) {
      setError('Please tick the checkbox to create your resume template.');
      return;
    }
    if (!name.trim()) {
      setError('Give your template a name so you can recognise it later.');
      return;
    }
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await createCustomTemplate({ name: name.trim(), templateId, design });
      setSaved(true);
      toast(`Template "${name.trim()}" saved.`, 'success');
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={saved ? 'Template saved' : 'Save your design as a resume template'}
      subtitle={
        saved
          ? 'Your custom template is stored in your account and ready to reuse for future resumes.'
          : 'Create a reusable resume template based on your customization settings that you can share with friends via a private link 💡'
      }
      maxWidth="max-w-md"
      icon={
        <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-subtle text-ink">
          {saved ? <CheckCircle2 className="h-4 w-4 text-success" /> : <Sparkles className="h-4 w-4" />}
        </span>
      }
      footer={
        saved ? (
          <div className="flex justify-end">
            <button type="button" className="btn-primary" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={() => void onSubmit()} disabled={busy}>
              {busy ? <Spinner /> : <Sparkles className="h-4 w-4" />}
              {busy ? 'Saving…' : 'Save template'}
            </button>
          </div>
        )
      }
    >
      {saved ? (
        <div className="rounded-xl border border-success-border bg-success-bg px-4 py-3.5 text-sm text-success">
          <p className="font-semibold">{name}</p>
          <p className="mt-1 text-xs leading-relaxed">
            Saved with your current fonts, colours, spacing and section styling.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {error && (
            <div role="alert" className="rounded-lg border border-danger-border bg-danger-bg px-3.5 py-2.5 text-xs leading-relaxed text-danger">
              {error}
            </div>
          )}
          <div className="rounded-xl border border-line bg-panel p-2">
            <Checkbox checked={checked} onChange={setChecked} label="Create resume template" description="Free and unlimited — save as many designs as you like." />
          </div>
          <div>
            <label htmlFor="tpl-name" className="label">
              Template name
            </label>
            <input
              id="tpl-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Product Designer — Indigo"
              className="input"
              disabled={!checked}
            />
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ========================================================================== */
/*                              Feedback modal                                */
/* ========================================================================== */

export function FeedbackModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (open) {
      setMessage('');
      setError('');
      setBusy(false);
      setSent(false);
    }
  }, [open]);

  const onSubmit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (busy) return;
    if (!message.trim()) {
      setError('Please write a short message before sending.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await submitFeedback(message.trim());
      setSent(true);
      setMessage('');
      toast('Thanks for your feedback!', 'success');
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Help us improve Fine CV"
      subtitle="We appreciate your feedback and read every message 🙌"
      maxWidth="max-w-lg"
      icon={
        <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-subtle text-ink">
          <Mail className="h-4 w-4" />
        </span>
      }
    >
      {sent ? (
        <div className="rounded-xl border border-success-border bg-success-bg px-4 py-3.5 text-sm text-success">
          <p className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4" /> Message received
          </p>
          <p className="mt-1 text-xs leading-relaxed">Thank you for helping make Fine CV better. Feel free to send another idea any time.</p>
          <button type="button" className="btn-secondary mt-4" onClick={() => setSent(false)}>
            Send another message
          </button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-3" noValidate>
          {error && (
            <div role="alert" className="rounded-lg border border-danger-border bg-danger-bg px-3.5 py-2.5 text-xs leading-relaxed text-danger">
              {error}
            </div>
          )}
          <label htmlFor="feedback-message" className="sr-only">
            Your feedback
          </label>
          <textarea
            id="feedback-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={5}
            placeholder="Share a feature request, bug, or improvement idea..."
            className="input resize-none leading-relaxed"
          />
          <div className="flex justify-end">
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? <Spinner /> : <Send className="h-4 w-4" />}
              {busy ? 'Sending…' : 'Send feedback'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

/* ========================================================================== */
/*                               Edit title                                   */
/* ========================================================================== */

export function EditTitleModal({
  open,
  onClose,
  initial,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  initial: string;
  onSave: (title: string) => Promise<void> | void;
}) {
  const [value, setValue] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setValue(initial);
      setError('');
      setBusy(false);
      const t = window.setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 60);
      return () => window.clearTimeout(t);
    }
  }, [open, initial]);

  const submit = async () => {
    if (busy) return;
    const next = value.trim();
    if (!next) {
      setError('Resume name cannot be empty.');
      return;
    }
    setBusy(true);
    try {
      await onSave(next);
      onClose();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit resume name"
      maxWidth="max-w-md"
      footer={
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={() => void submit()} disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      }
    >
      {error && (
        <div role="alert" className="mb-3 rounded-lg border border-danger-border bg-danger-bg px-3.5 py-2.5 text-xs text-danger">
          {error}
        </div>
      )}
      <label htmlFor="resume-title-input" className="label">
        Resume name
      </label>
      <input
        id="resume-title-input"
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            void submit();
          }
        }}
        maxLength={80}
        className="input"
        placeholder="e.g. Product Designer – 2026"
      />
    </Modal>
  );
}

/* ========================================================================== */
/*                             Translate modal                                */
/* ========================================================================== */

export function TranslateModal({
  open,
  onClose,
  resume,
  onTranslated,
}: {
  open: boolean;
  onClose: () => void;
  resume: Pick<Resume, 'id' | 'title' | 'design'> | null;
  onTranslated?: (newId: string) => void;
}) {
  const translateById = useResumeStore((s) => s.translateById);
  const navigate = useNavigate();
  const [language, setLanguage] = useState('Spanish');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [missingOpen, setMissingOpen] = useState(false);
  const [missingLang, setMissingLang] = useState('');
  const [missingBusy, setMissingBusy] = useState(false);
  const [missingSent, setMissingSent] = useState(false);

  useEffect(() => {
    if (open) {
      setError('');
      setBusy(false);
      setMissingOpen(false);
      setMissingLang('');
      setMissingSent(false);
      const current = resume?.design.language || '';
      const first = TRANSLATE_LANGUAGES.find((l) => l !== current) || 'Spanish';
      setLanguage(first);
    }
  }, [open, resume]);

  const onTranslate = async () => {
    if (!resume || busy) return;
    setBusy(true);
    setError('');
    try {
      const created = await translateById(resume.id, language, (content, design) => translateResumeOffline(content, design, language));
      if (!created) throw new Error('We could not find that resume.');
      toast(`Translated copy created in ${language}.`, 'success');
      onClose();
      if (onTranslated) onTranslated(created.id);
      else navigate(`/resume/${created.id}/content`);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const sendMissing = async () => {
    if (!missingLang.trim() || missingBusy) return;
    setMissingBusy(true);
    try {
      await submitFeedback(`Language request: ${missingLang.trim()}`);
      setMissingSent(true);
      toast('Thanks! We have noted your language request.', 'success');
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setMissingBusy(false);
    }
  };

  const currentLang = resume?.design.language || 'English (US)';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Translate your resume in one click"
      subtitle="Pick a language and we'll create a translated copy — your original resume stays untouched."
      maxWidth="max-w-xl"
      icon={
        <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-subtle text-ink">
          <Languages className="h-4 w-4" />
        </span>
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            className="text-xs font-medium text-ink underline underline-offset-2 hover:opacity-80"
            onClick={() => {
              setMissingOpen((v) => !v);
              setMissingSent(false);
            }}
          >
            Missing a language?
          </button>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={() => void onTranslate()} disabled={busy || !resume}>
              {busy ? <Spinner /> : <Languages className="h-4 w-4" />}
              {busy ? 'Translating…' : `Translate to ${language}`}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {error && (
          <div role="alert" className="rounded-lg border border-danger-border bg-danger-bg px-3.5 py-2.5 text-xs leading-relaxed text-danger">
            {error}
          </div>
        )}
        {resume && (
          <div className="flex items-center gap-2.5 rounded-lg border border-line bg-subtle px-3.5 py-2.5 text-xs text-muted">
            <FileText className="h-4 w-4 shrink-0 text-ink" />
            <span className="min-w-0 truncate">
              Translating <span className="font-semibold text-ink">{resume.title}</span> · current language: {currentLang}
            </span>
          </div>
        )}
        <div>
          <p className="label">Supported languages</p>
          <div className="grid max-h-[248px] grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3" role="radiogroup" aria-label="Target language">
            {TRANSLATE_LANGUAGES.map((lang) => {
              const active = lang === language;
              return (
                <button
                  key={lang}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setLanguage(lang)}
                  className={cn(
                    'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-[13px] font-medium transition-colors duration-150 ease-out',
                    active ? 'border-line-strong bg-hover text-ink' : 'border-line bg-panel text-muted hover:border-line-strong hover:bg-hover hover:text-ink',
                  )}
                >
                  <TickBox checked={active} size="sm" />
                  <span className="truncate">{lang}</span>
                </button>
              );
            })}
          </div>
        </div>
        <p className="rounded-lg border border-line bg-subtle px-3.5 py-2.5 text-xs leading-relaxed text-muted">
          A new resume copy is created in your account — nothing is overwritten. In this offline demo, section titles and proficiency labels are localised for Spanish, French, German,
          Portuguese, Italian and Dutch; other languages set the resume language and copy the text as-is.
        </p>

        {missingOpen && (
          <div className="rounded-xl border border-line bg-subtle p-4">
            {missingSent ? (
              <p className="flex items-center gap-2 text-sm font-medium text-success">
                <CheckCircle2 className="h-4 w-4" /> Request received — thank you!
              </p>
            ) : (
              <>
                <label htmlFor="missing-lang" className="mb-1.5 block text-xs font-medium text-ink">
                  Which language should we add next?
                </label>
                <div className="flex gap-2">
                  <input
                    id="missing-lang"
                    value={missingLang}
                    onChange={(e) => setMissingLang(e.target.value)}
                    placeholder="e.g. Korean, Swahili, Hindi…"
                    className="input"
                  />
                  <button type="button" className="btn-primary shrink-0" onClick={() => void sendMissing()} disabled={!missingLang.trim() || missingBusy}>
                    {missingBusy ? <Spinner /> : <Send className="h-4 w-4" />}
                    Send
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}

/* ========================================================================== */
/*                        Small icon badge helper                             */
/* ========================================================================== */

export function IconBadge({ children, tone = 'purple' }: { children: ReactNode; tone?: 'purple' | 'emerald' | 'amber' | 'blue' }) {
  const tones: Record<string, string> = {
    purple: 'border-line bg-subtle text-ink',
    emerald: 'border-success-border bg-success-bg text-success',
    amber: 'border-warning-border bg-warning-bg text-warning',
    blue: 'border-line bg-subtle text-ink',
  };
  return <span className={cn('flex h-10 w-10 items-center justify-center rounded-lg border', tones[tone])}>{children}</span>;
}

export { Loader2 };
