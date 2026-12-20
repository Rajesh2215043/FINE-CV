import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  Languages,
  Lightbulb,
  Mail,
  PenLine,
  RefreshCw,
  Sparkles,
  SpellCheck2,
  Wand2,
} from 'lucide-react';
import type { Resume } from '../../types';
import { Modal, Spinner } from '../../components/ui';
import { TranslateModal } from '../../components/modals';
import {
  applyGrammarIssues,
  findGrammarIssues,
  generateCoverLetter,
  generateSummary,
  improveWriting,
  type CoverLetterOptions,
  type GrammarIssue,
  type SummaryOptions,
} from '../../lib/aiTools';
import { addSection } from '../../lib/sectionOps';
import { cn, downloadBlob, sanitizeFilename } from '../../lib/utils';
import { useResumeStore } from '../../store/resumeStore';
import { toast } from '../../store/uiStore';

/* ========================================================================== */
/*                           Shared small pieces                              */
/* ========================================================================== */

const fieldCls =
  'w-full rounded-lg border border-line bg-panel px-3 py-2 text-[13px] text-ink placeholder:text-tertiary transition-colors duration-150 ease-out hover:border-line-strong focus:border-ink focus:outline-none';

function ToolModal({
  open,
  onClose,
  title,
  subtitle,
  icon,
  maxWidth = 'max-w-2xl',
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  maxWidth?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      maxWidth={maxWidth}
      icon={
        <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-subtle text-ink">{icon}</span>
      }
      footer={footer}
    >
      {children}
    </Modal>
  );
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through */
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

/* ========================================================================== */
/*                            Improve writing                                 */
/* ========================================================================== */

type TextFieldKey = 'title' | 'subtitle' | 'description';

interface FieldTarget {
  key: string;
  sectionId: string;
  entryId: string;
  field: TextFieldKey;
  group: string;
  name: string;
  text: string;
}

function collectTextFields(resume: Resume): FieldTarget[] {
  const out: FieldTarget[] = [];
  for (const s of resume.content.sections) {
    for (const e of s.entries) {
      const push = (field: TextFieldKey, name: string, text: string) => {
        if (text.trim()) {
          out.push({ key: `${s.id}:${e.id}:${field}`, sectionId: s.id, entryId: e.id, field, group: s.title || 'Section', name, text });
        }
      };
      push('title', 'Title', e.title);
      push('subtitle', 'Subtitle', e.subtitle);
      push('description', 'Description', e.description);
    }
  }
  return out;
}

function ImproveWritingModal({ open, onClose, resume }: { open: boolean; onClose: () => void; resume: Resume }) {
  const updateCurrent = useResumeStore((s) => s.updateCurrent);
  const targets = useMemo(() => collectTextFields(resume), [resume]);
  const [key, setKey] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    setKey((k) => (targets.some((t) => t.key === k) ? k : targets[0]?.key || ''));
  }, [open, targets]);

  const target = targets.find((t) => t.key === key) || null;
  const before = target?.text || '';
  const after = useMemo(() => improveWriting(before), [before]);
  const changed = !!target && after !== before.trim().replace(/\s+/g, ' ');

  const apply = () => {
    if (!target || !changed) return;
    updateCurrent((d) => {
      const s = d.content.sections.find((x) => x.id === target.sectionId);
      const e = s?.entries.find((x) => x.id === target.entryId);
      if (e) e[target.field] = after;
    });
    toast('Improved text applied to your resume.', 'success');
    onClose();
  };

  const copy = async () => {
    if (!after) return;
    const ok = await copyToClipboard(after);
    if (ok) {
      setCopied(true);
      toast('Copied to clipboard.', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } else toast('Could not copy automatically.', 'error');
  };

  return (
    <ToolModal
      open={open}
      onClose={onClose}
      title="Improve your writing"
      subtitle="Tighten wording, remove filler and make every line sound confident. Your original text only changes when you apply."
      icon={<PenLine className="h-5 w-5" />}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" className="text-[13px] font-medium text-ink underline underline-offset-2 disabled:opacity-40" disabled={!after} onClick={() => void copy()}>
            {copied ? 'Copied!' : 'Copy suggestion'}
          </button>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={apply} disabled={!target || !changed}>
              <Wand2 className="h-4 w-4" /> Apply to resume
            </button>
          </div>
        </div>
      }
    >
      {targets.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong bg-subtle px-5 py-9 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-panel text-ink">
            <PenLine className="h-5 w-5" />
          </div>
          <h3 className="mt-3 text-sm font-semibold text-ink">Nothing to improve yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">
            Add a summary, experience, projects or any other text in the Content tab, then come back here to polish it.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-ink">Text to improve</span>
            <select value={key} onChange={(e) => setKey(e.target.value)} className={fieldCls}>
              {targets.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.group} · {t.name}: {t.text.trim().slice(0, 60)}
                  {t.text.trim().length > 60 ? '…' : ''}
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-line bg-subtle p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-tertiary" /> Original
              </div>
              <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-muted">{before}</p>
            </div>
            <div className={cn('rounded-xl border p-3.5', changed ? 'border-line-strong bg-panel' : 'border-success-border bg-success-bg')}>
              <div className={cn('mb-2 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em]', changed ? 'text-ink' : 'text-success')}>
                {changed ? <Sparkles className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                {changed ? 'Improved' : 'Looks polished already'}
              </div>
              <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-ink">{after || before}</p>
            </div>
          </div>

          {!changed && (
            <p className="rounded-lg border border-line bg-subtle px-3.5 py-2.5 text-xs leading-relaxed text-muted">
              This text is already clear and concise. Try another field, or tighten it further by removing repeated words yourself.
            </p>
          )}
        </div>
      )}
    </ToolModal>
  );
}

/* ========================================================================== */
/*                            Generate summary                                */
/* ========================================================================== */

function GenerateSummaryModal({ open, onClose, resume }: { open: boolean; onClose: () => void; resume: Resume }) {
  const updateCurrent = useResumeStore((s) => s.updateCurrent);
  const [role, setRole] = useState('');
  const [years, setYears] = useState(5);
  const [tone, setTone] = useState<SummaryOptions['tone']>('professional');
  const [focus, setFocus] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setRole(resume.content.personal.jobTitle || '');
    setYears(5);
    setTone('professional');
    setFocus('');
    setCopied(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const text = useMemo(
    () => generateSummary(resume.content, { role, years, tone, focus }),
    [resume.content, role, years, tone, focus],
  );

  const hasSummary = resume.content.sections.some((s) => s.type === 'summary');

  const apply = () => {
    if (!text.trim()) return;
    updateCurrent((d) => {
      let section = d.content.sections.find((s) => s.type === 'summary');
      if (!section) section = addSection(d, 'summary');
      if (section.entries.length === 0) {
        section.entries.push({
          id: `entry-summary-${Date.now().toString(36)}`,
          title: '',
          subtitle: '',
          location: '',
          startDate: '',
          endDate: '',
          description: text,
        });
      } else {
        section.entries[0].description = text;
        section.entries = section.entries.slice(0, 1);
      }
      section.visible = true;
    });
    toast(hasSummary ? 'Summary replaced with your new version.' : 'Summary section added to your resume.', 'success');
    onClose();
  };

  const copy = async () => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopied(true);
      toast('Copied to clipboard.', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } else toast('Could not copy automatically.', 'error');
  };

  const tones: { value: SummaryOptions['tone']; label: string; hint: string }[] = [
    { value: 'professional', label: 'Professional', hint: 'Polished and achievement-focused' },
    { value: 'concise', label: 'Concise', hint: 'Short and to the point' },
    { value: 'friendly', label: 'Friendly', hint: 'Warm and personable' },
  ];

  return (
    <ToolModal
      open={open}
      onClose={onClose}
      title="Generate a professional summary"
      subtitle="Answer a few quick questions and get a tailored opening paragraph. It uses the skills and latest role already on your resume."
      icon={<Wand2 className="h-5 w-5" />}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" className="text-[13px] font-medium text-ink underline underline-offset-2 disabled:opacity-40" disabled={!text} onClick={() => void copy()}>
            {copied ? 'Copied!' : 'Copy text'}
          </button>
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={apply} disabled={!text.trim()}>
              <Sparkles className="h-4 w-4" /> {hasSummary ? 'Replace Summary' : 'Add Summary to resume'}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-ink">Target role</span>
            <input value={role} onChange={(e) => setRole(e.target.value)} placeholder={resume.content.personal.jobTitle || 'e.g. Senior Product Designer'} className={fieldCls} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-ink">Focus area (optional)</span>
            <input value={focus} onChange={(e) => setFocus(e.target.value)} placeholder="e.g. design systems, mentoring" className={fieldCls} />
          </label>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-ink">
            <span>Years of experience</span>
            <span className="tabular-nums text-ink">{years > 0 ? `${years}${years >= 20 ? '+' : ''} year${years === 1 ? '' : 's'}` : 'No number'}</span>
          </div>
          <input
            type="range"
            min={0}
            max={20}
            step={1}
            value={years}
            onChange={(e) => setYears(Number(e.target.value))}
            aria-label="Years of experience"
            className="rv-range w-full"
          />
          <div className="mt-1 flex justify-between text-[10px] text-muted">
            <span>0</span>
            <span>10</span>
            <span>20+</span>
          </div>
        </div>

        <div>
          <div className="mb-1.5 text-xs font-semibold text-ink">Tone</div>
          <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Tone">
            {tones.map((t) => {
              const on = tone === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setTone(t.value)}
                  className={cn(
                    'rounded-lg border px-3 py-2.5 text-left transition-colors duration-150 ease-out',
                    on ? 'border-ink bg-hover' : 'border-line bg-panel hover:border-line-strong hover:bg-hover',
                  )}
                >
                  <span className={cn('block text-[13px] font-semibold', on ? 'text-ink' : 'text-ink')}>{t.label}</span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-muted">{t.hint}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-ink">Your summary</span>
            <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-muted">
              <Sparkles className="h-3 w-3" /> Live result
            </span>
          </div>
          <div className="rounded-xl border border-line bg-subtle p-4">
            <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink">{text}</p>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            {hasSummary
              ? 'Applying replaces the text of your existing Summary section. The paragraph will show up in the preview immediately.'
              : 'Applying adds a Summary section to your resume near the top and keeps your section order intact.'}
          </p>
        </div>
      </div>
    </ToolModal>
  );
}

/* ========================================================================== */
/*                            Draft cover letter                              */
/* ========================================================================== */

function CoverLetterModal({ open, onClose, resume }: { open: boolean; onClose: () => void; resume: Resume }) {
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [manager, setManager] = useState('');
  const [tone, setTone] = useState<CoverLetterOptions['tone']>('professional');
  const [letter, setLetter] = useState('');
  const [generated, setGenerated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setCompany('');
    setRole(resume.content.personal.jobTitle || '');
    setManager('');
    setTone('professional');
    setLetter('');
    setGenerated(false);
    setBusy(false);
    setCopied(false);
    setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const generate = () => {
    if (busy) return;
    setError('');
    if (!company.trim()) {
      setError('Add the company name so the letter feels personal.');
      return;
    }
    setBusy(true);
    // Brief pause to show a progress state.
    window.setTimeout(() => {
      const text = generateCoverLetter(resume.content, {
        company: company.trim(),
        role: role.trim(),
        hiringManager: manager.trim(),
        tone,
      });
      setLetter(text);
      setGenerated(true);
      setBusy(false);
    }, 350);
  };

  const copy = async () => {
    const ok = await copyToClipboard(letter);
    if (ok) {
      setCopied(true);
      toast('Cover letter copied to clipboard.', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } else toast('Could not copy automatically.', 'error');
  };

  const download = () => {
    if (!letter) return;
    const base = sanitizeFilename(`Cover Letter - ${company || 'Company'} - ${resume.content.personal.fullName || 'Resume'}`);
    downloadBlob(new Blob([letter], { type: 'text/plain;charset=utf-8' }), `${base}.txt`);
    toast('Cover letter downloaded as a .txt file.', 'success');
  };

  const tones: { value: CoverLetterOptions['tone']; label: string }[] = [
    { value: 'professional', label: 'Professional' },
    { value: 'enthusiastic', label: 'Enthusiastic' },
    { value: 'concise', label: 'Concise' },
  ];

  return (
    <ToolModal
      open={open}
      onClose={onClose}
      title="Draft a cover letter"
      subtitle="Tell us where you're applying and we'll write a tailored letter from the experience already on your resume."
      icon={<Mail className="h-5 w-5" />}
      maxWidth="max-w-3xl"
      footer={
        generated ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => {
                setGenerated(false);
                setError('');
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" /> Edit details
            </button>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-secondary" onClick={() => void copy()}>
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button type="button" className="btn-primary" onClick={download}>
                <Download className="h-4 w-4" /> Download .txt
              </button>
            </div>
          </div>
        ) : (
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="btn-primary" onClick={generate} disabled={busy}>
              {busy ? <Spinner /> : <Sparkles className="h-4 w-4" />}
              {busy ? 'Writing your letter…' : 'Generate cover letter'}
            </button>
          </div>
        )
      }
    >
      {generated ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-success-border bg-success-bg px-4 py-2.5 text-xs text-success">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="h-4 w-4" /> Your cover letter is ready
            </span>
            <span>
              {company} · {role || 'Role'}
            </span>
          </div>
          <textarea
            onChange={(event) => setLetter(event.target.value)}
            value={letter}
            rows={17}
            aria-label="Generated cover letter"
            className="w-full resize-y rounded-xl border border-line bg-subtle px-4 py-3.5 font-serif text-[13.5px] leading-relaxed text-ink focus:border-ink focus:outline-none"
          />
          <p className="text-[11px] leading-relaxed text-muted">
            Built locally from the name, summary, latest role and top skills on your resume. You can edit the text above, copy it or download it as a text file — your resume itself isn't changed.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-danger-border bg-danger-bg px-3.5 py-2.5 text-xs leading-relaxed text-danger">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Company name</span>
              <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="e.g. Northwind Studio" className={fieldCls} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Role you're applying for</span>
              <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Senior Product Designer" className={fieldCls} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">
                Hiring manager <span className="font-normal text-muted">(optional)</span>
              </span>
              <input value={manager} onChange={(e) => setManager(e.target.value)} placeholder="e.g. Jordan Lee" className={fieldCls} />
            </label>
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-ink">Tone</span>
              <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Tone">
                {tones.map((t) => {
                  const on = tone === t.value;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setTone(t.value)}
                      className={cn(
                        'rounded-lg border px-2 py-2 text-xs font-medium transition-colors duration-150 ease-out',
                        on ? 'border-ink bg-hover text-ink' : 'border-line bg-panel text-muted hover:border-line-strong hover:text-ink',
                      )}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-line bg-subtle px-4 py-3 text-[11px] leading-relaxed text-muted">
            The letter is written from your resume's content: <span className="font-semibold text-ink">{resume.content.personal.fullName || 'your name'}</span>, your summary, your most recent role and top skills. Fill those in first for the best result.
          </div>
        </div>
      )}
    </ToolModal>
  );
}

/* ========================================================================== */
/*                        Spelling & grammar check                            */
/* ========================================================================== */

const KIND_TONE: Record<GrammarIssue['kind'], string> = {
  Spelling: 'bg-danger-bg text-danger border-danger-border',
  Grammar: 'bg-subtle text-ink border-line-strong',
  Punctuation: 'bg-warning-bg text-warning border-warning-border',
  Style: 'bg-subtle text-muted border-line',
};

function GrammarModal({ open, onClose, resume }: { open: boolean; onClose: () => void; resume: Resume }) {
  const updateCurrent = useResumeStore((s) => s.updateCurrent);
  const issues = useMemo(() => (open ? findGrammarIssues(resume.content) : []), [open, resume.content]);
  const words = useMemo(() => {
    let n = 0;
    for (const s of resume.content.sections) {
      for (const e of s.entries) n += `${e.title} ${e.subtitle} ${e.description}`.trim().split(/\s+/).filter(Boolean).length;
    }
    return n;
  }, [resume.content.sections]);

  const fixAll = () => {
    if (!issues.length) return;
    updateCurrent((d) => {
      applyGrammarIssues(d.content, findGrammarIssues(d.content));
    });
    toast('All suggestions applied.', 'success');
  };

  const fixOne = (issue: GrammarIssue) => {
    updateCurrent((d) => {
      const live = findGrammarIssues(d.content).find((x) => x.kind === issue.kind && x.before === issue.before && x.message === issue.message);
      if (live) live.apply(d.content);
      else issue.apply(d.content);
    });
  };

  return (
    <ToolModal
      open={open}
      onClose={onClose}
      title="Check spelling & grammar"
      subtitle="We scanned every title, subtitle and description on your resume for common slips."
      icon={<SpellCheck2 className="h-5 w-5" />}
      footer={
        issues.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-muted">
              {issues.length} suggestion{issues.length === 1 ? '' : 's'} found across {words} words
            </span>
            <div className="flex gap-2">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Close
              </button>
              <button type="button" className="btn-primary" onClick={fixAll}>
                <Wand2 className="h-4 w-4" /> Fix all
              </button>
            </div>
          </div>
        ) : (
          <div className="flex justify-end">
            <button type="button" className="btn-primary" onClick={onClose}>
              Done
            </button>
          </div>
        )
      }
    >
      {issues.length === 0 ? (
        <div className="rounded-xl border border-success-border bg-success-bg px-5 py-9 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-success-border bg-panel text-success">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <h3 className="mt-3 text-sm font-semibold text-ink">Your resume looks clean</h3>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">
            {words === 0
              ? 'Add some content to your resume first, then run the check again.'
              : `No spelling, grammar or punctuation issues found in ${words} words. Nice work!`}
          </p>
        </div>
      ) : (
        <ul className="max-h-[380px] space-y-2 overflow-y-auto pr-1">
          {issues.map((issue) => (
            <li key={issue.id} className="flex items-start gap-3 rounded-lg border border-line bg-panel p-3.5">
              <span className={cn('mt-0.5 shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider', KIND_TONE[issue.kind])}>
                {issue.kind}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] leading-snug text-ink">
                  <span className="rounded bg-danger-bg px-1 font-medium text-danger line-through">{issue.before}</span>
                  <ArrowRight className="mx-1.5 inline h-3.5 w-3.5 text-muted" />
                  <span className="rounded bg-success-bg px-1 font-medium text-success">{issue.after}</span>
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">{issue.message}</p>
              </div>
              <button type="button" className="btn-secondary btn-sm shrink-0 px-2.5 py-1" onClick={() => fixOne(issue)}>
                Fix
              </button>
            </li>
          ))}
        </ul>
      )}
    </ToolModal>
  );
}

/* ========================================================================== */
/*                                AI Tools tab                                */
/* ========================================================================== */

type ToolKey = 'translate' | 'improve' | 'cover' | 'summary' | 'grammar';

const TOOLS: {
  key: ToolKey;
  title: string;
  description: string;
  icon: React.ReactNode;
  isNew?: boolean;
}[] = [
  {
    key: 'translate',
    title: 'Translate your resume in one click',
    description: 'Create a translated copy in any language while keeping your original resume untouched. Edit each version separately.',
    icon: <Languages className="h-4 w-4" />,
  },
  {
    key: 'improve',
    title: 'Improve writing',
    description: 'Rewrite clunky sentences into sharper, more confident lines and apply the result to any field in one click.',
    icon: <PenLine className="h-4 w-4" />,
    isNew: true,
  },
  {
    key: 'cover',
    title: 'Draft Cover Letter',
    description: "Generate a tailored cover letter from your resume's experience for the company and role you're targeting.",
    icon: <Mail className="h-4 w-4" />,
    isNew: true,
  },
  {
    key: 'summary',
    title: 'Generate Summary',
    description: 'Create a professional summary tuned to your target role, years of experience and preferred tone — then add it to your resume.',
    icon: <Wand2 className="h-4 w-4" />,
    isNew: true,
  },
  {
    key: 'grammar',
    title: 'Check spelling & grammar',
    description: 'Scan every section for typos, repeated words and punctuation slips, then fix them one by one or all at once.',
    icon: <SpellCheck2 className="h-4 w-4" />,
  },
];

export function AiToolsTab({ resume, onFeedback }: { resume: Resume; onFeedback: () => void }) {
  const [tool, setTool] = useState<ToolKey | null>(null);
  const [translateOpen, setTranslateOpen] = useState(false);
  const [openTools, setOpenTools] = useState<Set<ToolKey>>(() => new Set());

  const openTool = (key: ToolKey) => {
    if (key === 'translate') setTranslateOpen(true);
    else setTool(key);
  };

  const toggleTool = (key: ToolKey) => {
    setOpenTools((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const allOpen = TOOLS.every((t) => openTools.has(t.key));
  const toggleAll = () => {
    setOpenTools(allOpen ? new Set() : new Set(TOOLS.map((t) => t.key)));
  };

  const closeTool = () => setTool(null);

  return (
    <div className="pb-6">
      <div className="px-4 pb-1 pt-5 sm:px-5">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-md border border-line bg-panel px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
          <Sparkles className="h-3 w-3" /> Writing Tools
        </div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-ink">What would you like to do?</h1>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">
              Expand any tool to learn more and run it locally.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleAll}
            className="shrink-0 rounded-md border border-line bg-panel px-2.5 py-1.5 text-xs font-medium text-muted transition-colors duration-150 ease-out hover:border-line-strong hover:bg-hover hover:text-ink"
          >
            {allOpen ? 'Collapse all' : 'Expand all'}
          </button>
        </div>
      </div>

      <div className="space-y-2.5 px-4 pt-4 sm:px-5">
        {TOOLS.map((t) => {
          const isOpen = openTools.has(t.key);
          return (
            <div key={t.key} className="overflow-hidden rounded-xl border border-line bg-panel">
              <button
                type="button"
                onClick={() => toggleTool(t.key)}
                aria-expanded={isOpen}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 ease-out hover:bg-hover/60"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-subtle text-ink">
                  {t.icon}
                </span>
                <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                  <span className="truncate text-[13.5px] font-semibold text-ink">{t.title}</span>
                  {t.isNew && (
                    <span className="rounded border border-line-strong bg-subtle px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-[0.08em] text-muted">
                      New
                    </span>
                  )}
                </span>
                <ChevronDown
                  className={cn(
                    'h-4 w-4 shrink-0 text-muted transition-transform duration-150 ease-out',
                    isOpen && 'rotate-180',
                  )}
                />
              </button>
              {isOpen && (
                <div className="border-t border-line px-4 py-3">
                  <p className="text-xs leading-relaxed text-muted">{t.description}</p>
                  <button type="button" onClick={() => openTool(t.key)} className="btn-primary btn-sm mt-3">
                    Open tool <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}

        {/* Idea card */}
        <div className="mt-4 rounded-xl border border-line bg-panel px-4 py-4">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-subtle text-ink">
                <Lightbulb className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-ink">Got an idea for a tool?</h3>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">Tell us what would save you time.</p>
              </div>
            </div>
            <button type="button" className="btn-secondary btn-sm shrink-0" onClick={onFeedback}>
              Let us know
            </button>
          </div>
        </div>

        <p className="pt-2 text-center text-[11px] leading-relaxed text-muted">
          These tools run right in your browser, so your resume content never leaves your device.
        </p>
      </div>

      <TranslateModal open={translateOpen} onClose={() => setTranslateOpen(false)} resume={resume} />
      <ImproveWritingModal open={tool === 'improve'} onClose={closeTool} resume={resume} />
      <CoverLetterModal open={tool === 'cover'} onClose={closeTool} resume={resume} />
      <GenerateSummaryModal open={tool === 'summary'} onClose={closeTool} resume={resume} />
      <GrammarModal open={tool === 'grammar'} onClose={closeTool} resume={resume} />
    </div>
  );
}
