import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Check, ClipboardPaste, FileText, FileUp, Sparkles, UploadCloud } from 'lucide-react';
import type { Section } from '../types';
import { TEMPLATES, getTemplate } from '../lib/templates';
import { extractTextFromFile, parseResumeText, parsedToContent, type ImportStage, type ParsedResult } from '../lib/importResume';
import { cn } from '../lib/utils';
import { useResumeStore } from '../store/resumeStore';
import { toast } from '../store/uiStore';
import { Modal, Spinner, TickBox } from './ui';

const ACCEPT = '.pdf,.docx,.txt,.md,.png,.jpg,.jpeg,.webp,application/pdf,image/*,text/plain';
const MAX_MB = 15;

function hasUsableParsed(p: ParsedResult): boolean {
  const personal = p.personal;
  const anyPersonal = Boolean(personal.fullName.trim() || personal.jobTitle.trim() || personal.email.trim() || personal.phone.trim());
  const anySection = p.sections.some((s) => s.entries.length > 0 || s.type === 'summary' || s.type === 'declaration');
  return anyPersonal || anySection || p.links.length > 0;
}

function sectionBadge(type: Section['type']): string {
  const map: Record<string, string> = {
    summary: 'Summary',
    experience: 'Experience',
    education: 'Education',
    skills: 'Skills',
    languages: 'Languages',
    certificates: 'Certificates',
    interests: 'Interests',
    projects: 'Projects',
    courses: 'Courses',
    awards: 'Awards',
    organisations: 'Organisations',
    publications: 'Publications',
    references: 'References',
    declaration: 'Declaration',
    custom: 'Custom',
  };
  return map[type] || 'Section';
}

export function ImportResumeModal({
  open,
  onClose,
  onSwitchToTemplates,
}: {
  open: boolean;
  onClose: () => void;
  onSwitchToTemplates?: () => void;
}) {
  const navigate = useNavigate();
  const createFromImport = useResumeStore((s) => s.createFromImport);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState<ImportStage>('choose');
  const [tab, setTab] = useState<'file' | 'paste'>('file');
  const [progress, setProgress] = useState({ pct: 0, label: '' });
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [parsed, setParsed] = useState<ParsedResult | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [templateId, setTemplateId] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setStage('choose');
      setTab('file');
      setProgress({ pct: 0, label: '' });
      setError('');
      setDragOver(false);
      setPasteText('');
      setParsed(null);
      setSelected(new Set());
      setTemplateId('');
      setSaving(false);
    }
  }, [open]);

  const finishParse = useCallback((text: string) => {
    const result = parseResumeText(text);
    if (!hasUsableParsed(result)) {
      throw new Error("We couldn't find readable resume content. Try pasting the text instead, or upload a text-selectable PDF or DOCX.");
    }
    setParsed(result);
    setSelected(new Set(result.sections.map((s) => s.id)));
    setStage('review');
  }, []);

  const handleFile = useCallback(
    async (file: File) => {
      setError('');
      if (file.size > MAX_MB * 1024 * 1024) {
        setError(`That file is larger than ${MAX_MB} MB. Please upload a smaller file.`);
        return;
      }
      setStage('parsing');
      setProgress({ pct: 2, label: 'Preparing your file…' });
      try {
        const text = await extractTextFromFile(file, (pct, label) => setProgress({ pct, label }));
        setProgress({ pct: 100, label: 'Structuring your resume…' });
        finishParse(text);
      } catch (err) {
        const raw = err instanceof Error ? err.message : String(err);
        const friendly = /worker|tesseract|fetch|network/i.test(raw)
          ? "We couldn't run local file reading right now. Check your connection and try again, or paste your resume text instead."
          : /password/i.test(raw)
            ? 'This PDF is password protected. Remove the password and try again.'
            : raw;
        setError(friendly);
        setStage('choose');
      }
    },
    [finishParse],
  );

  const handlePaste = () => {
    setError('');
    if (pasteText.trim().length < 20) {
      setError('Paste a little more text so we can recognise your resume sections.');
      return;
    }
    setStage('parsing');
    setProgress({ pct: 30, label: 'Reading your text…' });
    window.setTimeout(() => {
      try {
        setProgress({ pct: 100, label: 'Structuring your resume…' });
        finishParse(pasteText);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not parse that text.');
        setStage('choose');
      }
    }, 380);
  };

  const toggleSection = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const updatePersonal = (key: keyof ParsedResult['personal'], value: string) => {
    setParsed((p) => (p ? { ...p, personal: { ...p.personal, [key]: value } } : p));
  };

  const canImport = parsed
    ? hasUsableParsed({ ...parsed, sections: parsed.sections.filter((s) => selected.has(s.id)) })
    : false;

  const importNow = async () => {
    if (!parsed || saving) return;
    const chosen: ParsedResult = {
      personal: { ...parsed.personal },
      links: parsed.links,
      sections: parsed.sections.filter((s) => selected.has(s.id)),
    };
    if (!hasUsableParsed(chosen)) {
      setError('Add personal details, links, or at least one section to import.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const content = parsedToContent(chosen);
      const template = templateId ? getTemplate(templateId) : null;
      const created = await createFromImport(content, template);
      toast('Resume imported. Review the details and make them yours!', 'success');
      onClose();
      navigate(`/resume/${created.id}/content`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not import your resume. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const titleByStage: Record<ImportStage, string> = {
    choose: 'Import your resume',
    parsing: 'Reading your resume',
    review: 'Review your imported resume',
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        if (stage === 'parsing') return;
        onClose();
      }}
      title={titleByStage[stage]}
      subtitle={
        stage === 'choose'
          ? 'Upload a file or paste your text — we will sort it into sections for you. Everything is processed locally in your browser.'
          : stage === 'parsing'
            ? 'Hang tight, this usually takes a few seconds.'
            : 'Check what we found, tick the sections you want, then bring it into the editor.'
      }
      maxWidth={stage === 'review' ? 'max-w-2xl' : 'max-w-xl'}
      icon={
        <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-subtle text-ink">
          <FileUp className="h-4 w-4" />
        </span>
      }
      footer={
        stage === 'review' ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => {
                setStage('choose');
                setError('');
              }}
              disabled={saving}
            >
              <ArrowLeft className="h-4 w-4" /> Start over
            </button>
            <div className="flex gap-2">
              <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
                Cancel
              </button>
              <button type="button" className="btn-primary" onClick={() => void importNow()} disabled={saving || !canImport}>
                {saving ? <Spinner /> : <Check className="h-4 w-4" />}
                {saving ? 'Importing…' : `Import resume${selected.size ? ` (${selected.size} section${selected.size === 1 ? '' : 's'})` : ''}`}
              </button>
            </div>
          </div>
        ) : undefined
      }
    >
      {error && (
        <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-lg border border-danger-border bg-danger-bg px-3.5 py-2.5 text-sm text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="min-w-0 flex-1">{error}</span>
        </div>
      )}

      {stage === 'choose' && (
        <div>
          <div className="mb-4 inline-flex rounded-lg border border-line bg-subtle p-1" role="tablist" aria-label="Import method">
            {(
              [
                { key: 'file', label: 'Upload file', icon: <FileText className="h-3.5 w-3.5" /> },
                { key: 'paste', label: 'Paste text', icon: <ClipboardPaste className="h-3.5 w-3.5" /> },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ease-out',
                  tab === t.key ? 'border-line-strong bg-panel text-ink' : 'border-transparent text-muted hover:text-ink',
                )}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'file' ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const file = e.dataTransfer.files?.[0];
                if (file) void handleFile(file);
              }}
              className={cn(
                'flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center transition-colors duration-150 ease-out',
                dragOver ? 'border-ink bg-hover' : 'border-line-strong bg-subtle hover:border-ink',
              )}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-line bg-panel text-ink">
                <UploadCloud className="h-6 w-6" />
              </div>
              <p className="mt-4 text-sm font-semibold text-ink">Drag & drop your resume here</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">or choose a file from your device</p>
              <button type="button" className="btn-primary mt-4" onClick={() => fileInputRef.current?.click()}>
                <FileUp className="h-4 w-4" /> Choose file
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPT}
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void handleFile(file);
                }}
              />
              <div className="mt-6 flex flex-wrap justify-center gap-1.5 text-[11px] font-medium text-muted">
                {['PDF', 'DOCX', 'TXT', 'PNG', 'JPG'].map((f) => (
                  <span key={f} className="rounded border border-line bg-panel px-2 py-0.5">
                    {f}
                  </span>
                ))}
              </div>
              <p className="mt-3 max-w-sm text-[11px] leading-relaxed text-muted">
                PDF and DOCX work best when the text is selectable. Images and scanned PDFs are read with on-device OCR. Max {MAX_MB} MB — nothing leaves your browser.
              </p>
            </div>
          ) : (
            <div>
              <label htmlFor="import-paste" className="label">
                Paste your resume text
              </label>
              <textarea
                id="import-paste"
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                rows={11}
                placeholder={'YOUR NAME\nYour Job Title\nyou@example.com · +0 000 000 0000\n\nSUMMARY\n...\n\nEXPERIENCE\nJob Title | Company Name\nJan 2022 – Present\n• Key responsibility or result'}
                className="input resize-y font-mono text-[12.5px] leading-relaxed"
              />
              <div className="mt-3 flex justify-end">
                <button type="button" className="btn-primary" onClick={handlePaste} disabled={!pasteText.trim()}>
                  <Sparkles className="h-4 w-4" /> Sort my text into sections
                </button>
              </div>
            </div>
          )}

          {onSwitchToTemplates && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-subtle px-4 py-3 text-xs text-muted">
              <span>Prefer to start from a ready-made design?</span>
              <button
                type="button"
                className="font-medium text-ink underline underline-offset-2 hover:opacity-80"
                onClick={() => {
                  onClose();
                  onSwitchToTemplates();
                }}
              >
                Browse templates instead
              </button>
            </div>
          )}
        </div>
      )}

      {stage === 'parsing' && (
        <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-line bg-subtle text-ink">
            <Spinner className="h-5 w-5" />
          </div>
          <p className="mt-4 text-sm font-semibold text-ink">{progress.label || 'Working…'}</p>
          <div className="mt-4 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-subtle border border-line">
            <div className="h-full bg-accent transition-all duration-150 ease-out" style={{ width: `${Math.max(4, Math.min(100, progress.pct))}%` }} />
          </div>
          <p className="mt-2 text-xs tabular-nums text-muted">{Math.round(Math.min(100, progress.pct))}%</p>
        </div>
      )}

      {stage === 'review' && parsed && (
        <div className="space-y-5">
          <div>
            <h4 className="mb-2.5 text-sm font-semibold text-ink">Personal details</h4>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="label">Full name</span>
                <input className="input" value={parsed.personal.fullName} onChange={(e) => updatePersonal('fullName', e.target.value)} placeholder="Full name" />
              </label>
              <label className="block">
                <span className="label">Job title</span>
                <input className="input" value={parsed.personal.jobTitle} onChange={(e) => updatePersonal('jobTitle', e.target.value)} placeholder="Job title" />
              </label>
              <label className="block">
                <span className="label">Email</span>
                <input className="input" value={parsed.personal.email} onChange={(e) => updatePersonal('email', e.target.value)} placeholder="you@example.com" />
              </label>
              <label className="block">
                <span className="label">Phone</span>
                <input className="input" value={parsed.personal.phone} onChange={(e) => updatePersonal('phone', e.target.value)} placeholder="+1 555 010 2030" />
              </label>
              <label className="block sm:col-span-2">
                <span className="label">Location</span>
                <input className="input" value={parsed.personal.address} onChange={(e) => updatePersonal('address', e.target.value)} placeholder="City, Country" />
              </label>
            </div>
            {parsed.links.length > 0 && (
              <p className="mt-2 text-xs text-muted">
                {parsed.links.length} link{parsed.links.length === 1 ? '' : 's'} found: {parsed.links.map((l) => l.label).join(', ')}
              </p>
            )}
          </div>

          <div>
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <h4 className="text-sm font-semibold text-ink">Sections found ({parsed.sections.length})</h4>
              <div className="flex gap-3">
                <button
                  type="button"
                  className="text-xs font-medium text-ink underline underline-offset-2 hover:opacity-80"
                  onClick={() => setSelected(new Set(parsed.sections.map((s) => s.id)))}
                >
                  Select all
                </button>
                <button type="button" className="text-xs font-medium text-muted hover:text-ink" onClick={() => setSelected(new Set())}>
                  Clear
                </button>
              </div>
            </div>
            {parsed.sections.length === 0 ? (
              <p className="rounded-lg border border-line bg-subtle px-3.5 py-3 text-xs leading-relaxed text-muted">
                No labelled sections were recognised. We'll import the personal details you confirmed above — you can add sections in the editor.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {parsed.sections.map((s) => {
                  const on = selected.has(s.id);
                  const first = s.entries[0];
                  const preview = first ? [first.title, first.subtitle].filter(Boolean).join(' · ') || first.description.slice(0, 80) : '';
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={on}
                        aria-label={`Include ${s.title}`}
                        onClick={() => toggleSection(s.id)}
                        className={cn(
                          'flex w-full items-start gap-3 rounded-lg border px-3.5 py-3 text-left transition-colors duration-150 ease-out',
                          on ? 'border-line-strong bg-hover' : 'border-line bg-panel hover:bg-hover/60',
                        )}
                      >
                        <TickBox checked={on} className="mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-ink">{s.title}</span>
                            <span className="rounded border border-line bg-subtle px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted">{sectionBadge(s.type)}</span>
                          </div>
                          {preview && <p className="mt-1 truncate text-xs text-muted">{preview}</p>}
                          <p className="mt-0.5 text-[11px] text-tertiary">
                            {s.entries.length} {s.entries.length === 1 ? 'entry' : 'entries'}
                            {on ? '' : ' · skipped'}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-line bg-subtle p-4">
            <label htmlFor="import-template" className="mb-1.5 block text-sm font-semibold text-ink">
              Start with a template design <span className="font-normal text-muted">(optional)</span>
            </label>
            <select id="import-template" className="input" value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
              <option value="">Clean default (customize later)</option>
              {TEMPLATES.slice(0, 24).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} — {t.category}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">You can switch templates any time from Customize → Design Templates.</p>
          </div>

          {parsed.sections.some((s) => s.entries.length === 0) && (
            <p className="text-[11px] leading-relaxed text-muted">
              Some sections were detected as headings without entries. You can untick them or add entries in the editor afterwards.
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
