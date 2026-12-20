import { useMemo, useRef, useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  AlignCenter,
  AlignLeft,
  ChevronDown,
  Columns3,
  FileText,
  GripVertical,
  Image as ImageIcon,
  LayoutGrid,
  MessageSquareHeart,
  Palette,
  Plus,
  Rows3,
  Save,
  Type,
  X,
} from 'lucide-react';
import type { AccentTarget, ColorMode, Design, ListOptions, PhotoShape, Resume, Section, SubinfoStyle } from '../../types';
import { TemplateMini, TemplatePickerModal } from '../../components/TemplatePicker';
import { Checkbox, TickBox, Toggle } from '../../components/ui';
import {
  ACCENT_SWATCHES,
  ACCENT_TARGETS,
  DATE_FORMATS,
  RESUME_LANGUAGES,
  allAccentTargets,
} from '../../lib/defaults';
import { FONTS, FONT_GROUPS, cssFontFamily, fontLabel } from '../../lib/fonts';
import { addPageBreak, removeLayoutToken, reorderLayoutTokens } from '../../lib/sectionOps';
import { TEMPLATES, getTemplate } from '../../lib/templates';
import { formatDateExample, cn, compressImageFile } from '../../lib/utils';
import { useResumeStore } from '../../store/resumeStore';
import { toast } from '../../store/uiStore';
import { SectionIcon } from '../../components/icons';

/* ========================================================================== */
/*                            Small building blocks                           */
/* ========================================================================== */

function Panel({
  title,
  icon,
  children,
  action,
  open = true,
  onToggle,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  action?: React.ReactNode;
  open?: boolean;
  onToggle?: () => void;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-line bg-panel">
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md py-0.5 text-left transition-colors duration-150 ease-out hover:opacity-80"
        >
          {icon && (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-subtle text-ink">
              {icon}
            </span>
          )}
          <span className="truncate text-sm font-semibold text-ink">{title}</span>
        </button>
        <div className="flex shrink-0 items-center gap-1.5">
          {open && action}
          {onToggle && (
            <button
              type="button"
              onClick={onToggle}
              aria-label={open ? `Collapse ${title}` : `Expand ${title}`}
              aria-expanded={open}
              className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors duration-150 ease-out hover:bg-hover hover:text-ink"
            >
              <ChevronDown className={cn('h-4 w-4 transition-transform duration-150 ease-out', open && 'rotate-180')} />
            </button>
          )}
        </div>
      </div>
      {open && <div className="border-t border-line p-4">{children}</div>}
    </section>
  );
}

function Seg<T extends string>({
  label,
  hint,
  value,
  options,
  onChange,
  columns,
}: {
  label?: string;
  hint?: string;
  value: T;
  options: { value: T; label: React.ReactNode; ariaLabel?: string; title?: string }[];
  onChange: (v: T) => void;
  columns?: number;
}) {
  return (
    <div>
      {label && <div className="mb-1.5 text-xs font-medium text-ink">{label}</div>}
      <div
        className={cn('grid gap-1 rounded-lg border border-line bg-subtle p-1', !columns && 'auto-cols-fr grid-flow-col')}
        style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}
        role="radiogroup"
        aria-label={label}
      >
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={opt.ariaLabel || (typeof opt.label === 'string' ? opt.label : opt.title)}
              title={opt.title || (typeof opt.label === 'string' ? opt.label : undefined)}
              onClick={() => onChange(opt.value)}
              className={cn(
                'flex min-w-0 items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-center text-xs font-medium leading-tight transition-colors duration-150 ease-out',
                active
                  ? 'border-line-strong bg-panel text-ink'
                  : 'border-transparent text-muted hover:text-ink',
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
      {hint && <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{hint}</p>}
    </div>
  );
}

function NumStepper({
  label,
  hint,
  value,
  display,
  step,
  min,
  max,
  onChange,
}: {
  label: string;
  hint?: string;
  value: number;
  display: string;
  step: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  const clampVal = (v: number) => Math.min(max, Math.max(min, Number(v.toFixed(3))));
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-b-0">
      <div className="min-w-0">
        <div className="text-[13px] font-medium text-ink">{label}</div>
        {hint && <div className="mt-0.5 text-[11px] leading-snug text-muted">{hint}</div>}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          onClick={() => onChange(clampVal(value - step))}
          disabled={value - step < min - 1e-6}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-panel text-base font-medium leading-none text-ink transition-colors duration-150 ease-out hover:border-line-strong hover:bg-hover disabled:opacity-30"
        >
          −
        </button>
        <span className="w-[64px] text-center text-[13px] font-semibold tabular-nums text-ink">{display}</span>
        <button
          type="button"
          aria-label={`Increase ${label}`}
          onClick={() => onChange(clampVal(value + step))}
          disabled={value + step > max + 1e-6}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-panel text-base font-medium leading-none text-ink transition-colors duration-150 ease-out hover:border-line-strong hover:bg-hover disabled:opacity-30"
        >
          +
        </button>
      </div>
    </div>
  );
}

function CheckRow({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <Checkbox
      checked={checked}
      onChange={onChange}
      label={label}
      description={description}
      className="my-0.5 text-[13px]"
    />
  );
}

function Swatches({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  const active = ACCENT_SWATCHES.find((s) => s.value.toLowerCase() === value.toLowerCase());
  return (
    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2" role="radiogroup" aria-label="Accent color presets">
      {ACCENT_SWATCHES.map((s) => {
        const on = active?.value === s.value;
        return (
          <button
            key={s.value}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={s.name}
            title={`${s.name} (${s.value})`}
            onClick={() => onChange(s.value)}
            className={cn(
              'flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors duration-150 ease-out',
              on
                ? 'border-line-strong bg-hover text-ink'
                : 'border-line bg-panel text-muted hover:border-line-strong hover:bg-hover hover:text-ink',
            )}
          >
            <span
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border border-black/15"
              style={{ backgroundColor: s.value }}
            >
              {on && (
                <svg
                  viewBox="0 0 16 16"
                  className="h-3 w-3 text-white"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3.5 8.5l3 3 6-6.5" />
                </svg>
              )}
            </span>
            <span className="min-w-0 flex-1 truncate">{s.name}</span>
            <span className="font-mono text-[10px] uppercase text-tertiary">{s.value}</span>
          </button>
        );
      })}
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-lg border border-line bg-panel px-3 py-2">
      <span className="text-xs font-medium text-ink">{label}</span>
      <span className="flex items-center gap-2">
        <span className="font-mono text-[11px] uppercase text-muted">{value}</span>
        <span className="relative h-6 w-6 overflow-hidden rounded-[5px] border border-line-strong">
          <input
            type="color"
            value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#18181B'}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            aria-label={`${label} picker`}
            className="absolute -inset-2 h-[calc(100%+16px)] w-[calc(100%+16px)] cursor-pointer border-0 bg-transparent p-0"
          />
        </span>
      </span>
    </label>
  );
}

/* ========================================================================== */
/*                          Section heading previews                          */
/* ========================================================================== */

function HeadingGlyph({ style, active }: { style: Design['headings']['style']; active: boolean }) {
  const text = active ? 'text-ink' : 'text-muted';
  const line = active ? 'bg-ink' : 'bg-line-strong';
  if (style === 'underline') {
    return (
      <span className="flex w-full flex-col gap-1">
        <span className={cn('text-[11px] font-extrabold leading-none', text)}>Aa</span>
        <span className={cn('h-[2px] w-full rounded-full', line)} />
      </span>
    );
  }
  if (style === 'bar') {
    return (
      <span className="flex w-full items-center gap-1.5">
        <span className={cn('h-3.5 w-[3px] rounded-full', line)} />
        <span className={cn('text-[11px] font-extrabold leading-none', text)}>Aa</span>
      </span>
    );
  }
  if (style === 'shortLine') {
    return (
      <span className="flex w-full items-center gap-1">
        <span className={cn('text-[11px] font-extrabold leading-none', text)}>Aa</span>
        <span className={cn('h-[2px] w-3 rounded-full', line)} />
      </span>
    );
  }
  if (style === 'dots') {
    return (
      <span className="flex w-full items-center gap-1">
        <span className={cn('text-[11px] font-extrabold leading-none', text)}>Aa</span>
        <span className={cn('flex gap-[2px]')}>
          <span className={cn('h-[3px] w-[3px] rounded-full', line)} />
          <span className={cn('h-[3px] w-[3px] rounded-full', line)} />
          <span className={cn('h-[3px] w-[3px] rounded-full', line)} />
        </span>
      </span>
    );
  }
  return <span className={cn('text-[11px] font-extrabold leading-none', text)}>Aa</span>;
}

/* ========================================================================== */
/*                             Heading layout list                            */
/* ========================================================================== */

function LayoutRow({
  token,
  section,
  canColumn,
  onColumn,
  onRemoveBreak,
}: {
  token: string;
  section?: Section;
  canColumn: boolean;
  onColumn: (col: 'left' | 'right') => void;
  onRemoveBreak: () => void;
}) {
  const isBreak = token.startsWith('pagebreak:');
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: token });
  const style: React.CSSProperties = { transform: CSS.Transform.toString(transform), transition };
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'flex items-center gap-2 rounded-lg border px-2 py-1.5 transition-colors duration-150 ease-out',
        isBreak ? 'border-dashed border-line-strong bg-subtle' : 'border-line bg-panel',
        isDragging && 'z-20 border-ink',
      )}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={isBreak ? 'Drag page break' : `Drag ${section?.title || 'section'}`}
        className="flex h-7 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-tertiary transition-colors duration-150 ease-out hover:bg-hover hover:text-ink active:cursor-grabbing"
      >
        <GripVertical className="h-4 w-4" />
      </button>
      {isBreak ? (
        <>
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line bg-panel text-ink">
            <FileText className="h-3.5 w-3.5" />
          </span>
          <span className="min-w-0 flex-1 truncate text-xs font-medium uppercase tracking-wider text-ink">Page break</span>
          <span className="hidden text-[10px] text-muted sm:inline">starts new page</span>
          <button
            type="button"
            onClick={onRemoveBreak}
            aria-label="Remove page break"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors duration-150 ease-out hover:bg-danger-bg hover:text-danger"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </>
      ) : (
        <>
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line bg-subtle text-ink">
            <SectionIcon name={section?.icon || 'FileText'} className="h-3.5 w-3.5" />
          </span>
          <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">{section?.title || 'Section'}</span>
          {canColumn && section && (
            <span className="flex shrink-0 items-center gap-0.5 rounded-md border border-line bg-subtle p-0.5" role="group" aria-label={`Column for ${section.title}`}>
              {(['left', 'right'] as const).map((col) => {
                const on = section.column === col;
                return (
                  <button
                    key={col}
                    type="button"
                    aria-pressed={on}
                    aria-label={col === 'left' ? `Place ${section.title} in left column` : `Place ${section.title} in right column`}
                    title={col === 'left' ? 'Left column' : 'Right column'}
                    onClick={() => onColumn(col)}
                    className={cn(
                      'rounded px-2 py-1 text-[10px] font-medium uppercase tracking-wider transition-colors duration-150 ease-out',
                      on ? 'bg-btn-primary text-btn-primary-text' : 'text-muted hover:text-ink',
                    )}
                  >
                    {col === 'left' ? 'Left' : 'Right'}
                  </button>
                );
              })}
            </span>
          )}
        </>
      )}
    </div>
  );
}

function HeadingLayoutList({ resume }: { resume: Resume }) {
  const updateCurrent = useResumeStore((s) => s.updateCurrent);
  const design = resume.design;
  const sections = resume.content.sections;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const secMap = useMemo(() => new Map(sections.map((s) => [s.id, s])), [sections]);
  const tokens = useMemo(() => {
    const valid = new Set(sections.map((s) => s.id));
    const out: string[] = [];
    const seen = new Set<string>();
    for (const t of design.sectionOrder) {
      if (t === 'personal') continue;
      if (t.startsWith('pagebreak:')) {
        out.push(t);
      } else if (valid.has(t) && !seen.has(t)) {
        seen.add(t);
        out.push(t);
      }
    }
    for (const s of sections) {
      if (!seen.has(s.id)) out.push(s.id);
    }
    return out;
  }, [design.sectionOrder, sections]);

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = tokens.indexOf(String(active.id));
    const newIndex = tokens.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    const next = arrayMove(tokens, oldIndex, newIndex);
    updateCurrent((d) => reorderLayoutTokens(d, next));
  };

  const addBreak = () => {
    updateCurrent((d) => {
      addPageBreak(d);
    });
  };

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="text-xs font-medium text-ink">Heading layout</div>
        <button
          type="button"
          onClick={addBreak}
          disabled={!sections.length}
          className="inline-flex items-center gap-1 rounded-md border border-line bg-panel px-2 py-1 text-[11px] font-medium text-ink transition-colors duration-150 ease-out hover:bg-hover disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="h-3 w-3" /> Add page break
        </button>
      </div>
      <p className="mb-2.5 text-[11px] leading-relaxed text-muted">
        Drag to change section order. Add a page break to move sections onto a new page.
      </p>

      <div className="flex items-center gap-2 rounded-lg border border-line bg-subtle px-2 py-1.5">
        <span className="flex h-7 w-6 shrink-0 items-center justify-center text-tertiary">
          <GripVertical className="h-4 w-4" />
        </span>
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line bg-panel text-ink">
          <SectionIcon name="User" className="h-3.5 w-3.5" />
        </span>
        <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">Personal Details</span>
        <span className="rounded border border-line bg-panel px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted">Always first</span>
      </div>

      {sections.length === 0 ? (
        <p className="mt-2 rounded-lg border border-line bg-subtle px-3 py-2.5 text-xs leading-relaxed text-muted">You don't have any sections to rearrange yet.</p>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={tokens} strategy={verticalListSortingStrategy}>
            <div className="mt-1.5 space-y-1.5">
              {tokens.map((token) => (
                <LayoutRow
                  key={token}
                  token={token}
                  section={secMap.get(token)}
                  canColumn={design.columns !== 'one'}
                  onColumn={(col) => {
                    updateCurrent((d) => {
                      const s = d.content.sections.find((x) => x.id === token);
                      if (s) s.column = col;
                    });
                  }}
                  onRemoveBreak={() => {
                    updateCurrent((d) => removeLayoutToken(d, token));
                  }}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}

/* ========================================================================== */
/*                          List options (sections)                           */
/* ========================================================================== */

const LIST_DISPLAYS: { value: ListOptions['display']; label: string; hint: string }[] = [
  { value: 'grid', label: 'Grid', hint: 'Two neat columns of items' },
  { value: 'rows', label: 'Rows', hint: 'One item per line' },
  { value: 'compact', label: 'Compact', hint: 'Inline, separated by bullets' },
  { value: 'bubble', label: 'Bubbles', hint: 'Rounded pills wrapping across the page' },
  { value: 'level', label: 'Level', hint: 'Items with 5-dot proficiency meters' },
];

function ListOptionsEditor({
  opts,
  onChange,
}: {
  opts: ListOptions;
  onChange: (patch: Partial<ListOptions>) => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <Seg
          label="Display style"
          value={opts.display}
          options={LIST_DISPLAYS.map((d) => ({ value: d.value, label: d.label, title: d.hint }))}
          onChange={(v) => onChange({ display: v })}
          columns={5}
        />
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{LIST_DISPLAYS.find((d) => d.value === opts.display)?.hint}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Seg
          label="Row spacing"
          value={opts.rowSpacing}
          options={[
            { value: 'tight', label: 'Tight' },
            { value: 'spacious', label: 'Spacious' },
          ]}
          onChange={(v) => onChange({ rowSpacing: v })}
        />
        <Seg
          label="Subtitle style"
          value={opts.subinfo}
          options={[
            { value: 'colon', label: 'Colon :', title: 'Skill: Level' },
            { value: 'dash', label: 'Dash –', title: 'Skill – Level' },
            { value: 'bracket', label: 'Brackets ( )', title: 'Skill (Level)' },
          ]}
          onChange={(v) => onChange({ subinfo: v as SubinfoStyle })}
        />
      </div>
      <CheckRow checked={opts.startBullets} onChange={(v) => onChange({ startBullets: v })} label="Start items with bullets" />
    </div>
  );
}

/* ========================================================================== */
/*                             Customize tab                                  */
/* ========================================================================== */

export function CustomizeTab({
  resume,
  onPreview,
  onFeedback,
  onCreateTemplate,
}: {
  resume: Resume;
  onPreview: () => void;
  onDownload: () => void;
  onFeedback: () => void;
  onCreateTemplate: () => void;
}) {
  const updateCurrent = useResumeStore((s) => s.updateCurrent);
  const applyTemplate = useResumeStore((s) => s.applyTemplate);
  const design = resume.design;
  const content = resume.content;
  const [pickerOpen, setPickerOpen] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [subOpen, setSubOpen] = useState<string | null>(null);
  const PANEL_KEYS = [
    'document',
    'templates',
    'layout',
    'fontSize',
    'spacing',
    'headings',
    'fonts',
    'colors',
    'header',
    'photo',
    'links',
    'footer',
    'sections',
  ];
  const [openPanels, setOpenPanels] = useState<Set<string>>(() => new Set());
  const togglePanel = (key: string) => {
    setOpenPanels((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };
  const allPanelsOpen = PANEL_KEYS.every((k) => openPanels.has(k));
  const toggleAllPanels = () => {
    setOpenPanels(allPanelsOpen ? new Set() : new Set(PANEL_KEYS));
  };
  const imageInputRef = useRef<HTMLInputElement>(null);

  const setDesign = (fn: (d: Design) => void) =>
    updateCurrent((d) => {
      fn(d.design);
    });

  const hasSection = (type: Section['type']) => content.sections.some((s) => s.type === type);

  /* --------------------------- Template strip --------------------------- */
  const stripTemplates = useMemo(() => {
    const currentTpl = TEMPLATES.find((t) => t.id === design.templateId);
    const sameArchetype = currentTpl ? TEMPLATES.filter((t) => t.archetype === currentTpl.archetype && t.id !== currentTpl.id) : [];
    const others = TEMPLATES.filter((t) => (!currentTpl || t.id !== currentTpl.id) && !sameArchetype.includes(t));
    const list = [...(currentTpl ? [currentTpl] : []), ...sameArchetype, ...others];
    return list.slice(0, 8);
  }, [design.templateId]);

  const onPickTemplate = (id: string) => {
    const tpl = getTemplate(id);
    applyTemplate(tpl);
    toast(`"${tpl.name}" design applied. Your content is unchanged.`, 'success');
  };

  /* ------------------------------- Columns ------------------------------ */
  const setColumns = (next: Design['columns']) => {
    updateCurrent((d) => {
      d.design.columns = next;
      const compact = ['skills', 'languages', 'certificates', 'interests', 'declaration'];
      d.content.sections.forEach((s) => {
        s.column = next === 'one' ? 'right' : compact.includes(s.type) ? 'left' : 'right';
      });
    });
  };

  /* ------------------------------ Photo upload --------------------------- */
  const onColorImage = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast('Please choose an image file for the background.', 'error');
      return;
    }
    setImageBusy(true);
    try {
      const dataUrl = await compressImageFile(file, 1280, 0.72);
      setDesign((d) => {
        d.colors.mode = 'image';
        d.colors.image = dataUrl;
      });
      toast('Background image applied.', 'success');
    } catch {
      toast("We couldn't read that image. Try another file.", 'error');
    } finally {
      setImageBusy(false);
    }
  };

  /* --------------------------- Section options -------------------------- */
  const listOpts = (key: 'skills' | 'languages' | 'certificates' | 'interests') => (patch: Partial<ListOptions>) =>
    setDesign((d) => {
      d.sectionOptions[key] = { ...d.sectionOptions[key], ...patch };
    });

  const hint = (what: string) => <p className="rounded-lg border border-line bg-subtle px-3 py-2.5 text-xs leading-relaxed text-muted">To see design options, add {what}.</p>;

  const dateExample = formatDateExample(design.dateFormat, design.customDateFormat);
  const photoUploaded = !!content.personal.photo;
  const accent = design.colors.accent;
  const activeTpl = TEMPLATES.find((t) => t.id === design.templateId);

  const subItem = (key: string, title: string, badge: string | null, body: React.ReactNode) => {
    const open = subOpen === key;
    return (
      <div className="overflow-hidden rounded-lg border border-line bg-panel">
        <button
          type="button"
          onClick={() => setSubOpen(open ? null : key)}
          aria-expanded={open}
          className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors duration-150 ease-out hover:bg-hover"
        >
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate text-[13px] font-medium text-ink">{title}</span>
            {badge && <span className="shrink-0 rounded border border-line bg-subtle px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider text-muted">{badge}</span>}
          </span>
          <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted transition-transform duration-150 ease-out', open && 'rotate-180 text-ink')} />
        </button>
        {open && <div className="border-t border-line px-3.5 py-3">{body}</div>}
      </div>
    );
  };

  return (
    <div>
      <div className="px-4 pb-1 pt-5 sm:px-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-ink">Customize</h1>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">Open any category to fine-tune — updates live.</p>
          </div>
          <button
            type="button"
            onClick={toggleAllPanels}
            className="shrink-0 rounded-md border border-line bg-panel px-2.5 py-1.5 text-xs font-medium text-muted transition-colors duration-150 ease-out hover:border-line-strong hover:bg-hover hover:text-ink"
          >
            {allPanelsOpen ? 'Collapse all' : 'Expand all'}
          </button>
        </div>
      </div>

      <div className="space-y-2.5 px-4 pb-6 pt-4 sm:px-5">
        {/* ============================ Document Settings ============================ */}
        <Panel title="Document Settings" icon={<FileText className="h-4 w-4" />} open={openPanels.has('document')} onToggle={() => togglePanel('document')}>
          <div className="space-y-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Resume language</span>
              <select
                className="input"
                value={design.language}
                onChange={(e) =>
                  setDesign((d) => {
                    d.language = e.target.value;
                  })
                }
              >
                {RESUME_LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <div>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-ink">Date format</span>
                <select
                  className="input"
                  value={design.dateFormat}
                  onChange={(e) =>
                    setDesign((d) => {
                      d.dateFormat = e.target.value;
                    })
                  }
                >
                  {DATE_FORMATS.map((f) => (
                    <option key={f.key} value={f.key}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </label>
              {design.dateFormat === 'Custom' && (
                <div className="mt-2">
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">Custom pattern</span>
                    <input
                      className="input"
                      value={design.customDateFormat}
                      onChange={(e) =>
                        setDesign((d) => {
                          d.customDateFormat = e.target.value;
                        })
                      }
                      placeholder="DD MMM YYYY"
                    />
                  </label>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted">Tokens: YYYY, YY, MMMM, MMM, MM, M, DD, D, Do.</p>
                </div>
              )}
              <p className="mt-1.5 text-xs text-muted">
                Example: <span className="font-semibold text-ink">{dateExample || '—'}</span>
              </p>
            </div>
            <Seg
              label="Page format"
              value={design.pageFormat}
              options={[
                { value: 'A4', label: 'A4 (210 × 297 mm)' },
                { value: 'Letter', label: 'US Letter (8.5 × 11 in)' },
              ]}
              onChange={(v) =>
                setDesign((d) => {
                  d.pageFormat = v;
                })
              }
            />
          </div>
        </Panel>

        {/* ============================ Design Templates ============================ */}
        <Panel
          title="Design Templates"
          icon={<LayoutGrid className="h-4 w-4" />}
          open={openPanels.has('templates')}
          onToggle={() => togglePanel('templates')}
          action={
            <button type="button" className="text-xs font-medium text-ink underline underline-offset-2 hover:opacity-80" onClick={() => setPickerOpen(true)}>
              Browse templates
            </button>
          }
        >
          <p className="mb-3 text-[11px] leading-relaxed text-muted">
            {activeTpl ? (
              <>
                Current: <span className="font-semibold text-ink">{activeTpl.name}</span> · {activeTpl.category} template.
              </>
            ) : (
              'Pick a template to restyle your resume — your content stays the same.'
            )}
          </p>
          <div className="-mx-1 flex gap-2.5 overflow-x-auto px-1 pb-2">
            {stripTemplates.map((t) => {
              const active = t.id === design.templateId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onPickTemplate(t.id)}
                  aria-label={`Apply ${t.name} template`}
                  aria-pressed={active}
                  title={t.name}
                  className="group w-[78px] shrink-0 text-left"
                >
                  <div
                    className={cn(
                      'relative aspect-[1/1.414] overflow-hidden rounded-lg border p-[2px] transition-colors duration-150 ease-out',
                      active ? 'border-ink bg-hover' : 'border-line bg-panel group-hover:border-line-strong',
                    )}
                  >
                    <TemplateMini design={t.design} className="!rounded-[5px] !border-0" />
                    {active && (
                      <span className="absolute right-1.5 top-1.5">
                        <TickBox checked size="sm" />
                      </span>
                    )}
                  </div>
                  <span className={cn('mt-1.5 block truncate text-[11px] font-medium', active ? 'text-ink' : 'text-muted')}>{t.name}</span>
                </button>
              );
            })}
          </div>
        </Panel>

        {/* ================================== Layout ================================== */}
        <Panel title="Layout" icon={<Columns3 className="h-4 w-4" />} open={openPanels.has('layout')} onToggle={() => togglePanel('layout')}>
          <div className="space-y-4">
            <div>
              <div className="mb-1.5 text-xs font-semibold text-ink">Columns</div>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Columns">
                {(
                  [
                    { value: 'one', label: 'One column', glyph: <ColumnsGlyph mode="one" /> },
                    { value: 'two', label: 'Two columns', glyph: <ColumnsGlyph mode="two" /> },
                    { value: 'mix', label: 'Mix', glyph: <ColumnsGlyph mode="mix" /> },
                  ] as const
                ).map((o) => {
                  const on = design.columns === o.value;
                  return (
                    <button
                      key={o.value}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      aria-label={o.label}
                      onClick={() => setColumns(o.value)}
                      className={cn(
                        'flex flex-col items-center gap-1.5 rounded-lg border px-2 py-2.5 text-[11px] font-medium transition-colors duration-150 ease-out',
                        on
                          ? 'border-ink bg-hover text-ink'
                          : 'border-line bg-panel text-muted hover:border-line-strong hover:bg-hover hover:text-ink',
                      )}
                    >
                      {o.glyph}
                      {o.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="dotted-sep !border-t" />

            <div>
              <Seg
                label="Header position"
                value={design.headerPosition}
                options={[
                  { value: 'top', label: 'Top' },
                  { value: 'left', label: 'Left' },
                  { value: 'right', label: 'Right' },
                ]}
                onChange={(v) =>
                  setDesign((d) => {
                    d.headerPosition = v;
                  })
                }
              />
              {design.columns === 'mix' && (
                <p className="mt-1.5 text-[11px] leading-relaxed text-muted">In a mixed layout the header always spans the top of the first page.</p>
              )}
            </div>

            <div className="dotted-sep !border-t" />

            <HeadingLayoutList resume={resume} />

            {design.columns !== 'one' && (
              <>
                <div className="dotted-sep !border-t" />
                <div className="space-y-3">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs font-semibold text-ink">
                      <span>Left column width</span>
                      <span className="tabular-nums text-ink">{Math.round(design.columnWidthLeft)}%</span>
                    </div>
                    <input
                      type="range"
                      min={22}
                      max={78}
                      step={1}
                      value={design.columnWidthLeft}
                      onChange={(e) =>
                        setDesign((d) => {
                          d.columnWidthLeft = Number(e.target.value);
                        })
                      }
                      aria-label="Left column width"
                      className="rv-range w-full"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs font-semibold text-ink">
                      <span>Right column width</span>
                      <span className="tabular-nums text-ink">{100 - Math.round(design.columnWidthLeft)}%</span>
                    </div>
                    <input
                      type="range"
                      min={22}
                      max={78}
                      step={1}
                      value={100 - design.columnWidthLeft}
                      onChange={(e) =>
                        setDesign((d) => {
                          d.columnWidthLeft = 100 - Number(e.target.value);
                        })
                      }
                      aria-label="Right column width"
                      className="rv-range w-full"
                    />
                  </div>
                  <p className="text-[11px] leading-relaxed text-muted">Widths always add up to 100%. Wider columns fit more text per line.</p>
                </div>
              </>
            )}

            <div className="dotted-sep !border-t" />

            <div className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wide text-muted">Entry layout</div>
              <Seg
                label="Structure"
                value={design.entryLayout.structure}
                options={[
                  { value: 'full', label: 'Full width' },
                  { value: 'columns', label: 'Two columns' },
                ]}
                onChange={(v) =>
                  setDesign((d) => {
                    d.entryLayout.structure = v;
                  })
                }
                hint="Two columns puts the title and dates on the left and descriptions on the right. It falls back to full width in narrow columns."
              />
              <Seg
                label="Date position"
                value={design.entryLayout.datePosition}
                options={[
                  { value: 'right', label: 'Right' },
                  { value: 'left', label: 'Left' },
                  { value: 'split', label: 'Split start / end' },
                ]}
                onChange={(v) =>
                  setDesign((d) => {
                    d.entryLayout.datePosition = v;
                  })
                }
              />
              <Seg
                label="Subtitle placement"
                value={design.entryLayout.subtitlePlacement}
                options={[
                  { value: 'sameLine', label: 'Same line as title' },
                  { value: 'belowTitle', label: 'Below title' },
                ]}
                onChange={(v) =>
                  setDesign((d) => {
                    d.entryLayout.subtitlePlacement = v;
                  })
                }
              />
              <button
                type="button"
                onClick={() =>
                  setDesign((d) => {
                    d.entryLayout.advancedOpen = !d.entryLayout.advancedOpen;
                  })
                }
                aria-expanded={!!design.entryLayout.advancedOpen}
                className="flex w-full items-center justify-between rounded-lg border border-line bg-subtle px-3 py-2 text-xs font-medium text-ink transition-colors duration-150 ease-out hover:bg-hover"
              >
                Advanced settings
                <span className={cn('text-sm text-muted transition-transform duration-150 ease-out', design.entryLayout.advancedOpen && 'rotate-180')}>⌄</span>
              </button>
              {design.entryLayout.advancedOpen && (
                <div className="rounded-lg border border-line bg-panel px-2 py-1.5">
                  <CheckRow
                    checked={design.entryLayout.advanced.uppercaseTitles}
                    onChange={(v) =>
                      setDesign((d) => {
                        d.entryLayout.advanced.uppercaseTitles = v;
                      })
                    }
                    label="Uppercase entry titles"
                  />
                  <CheckRow
                    checked={design.entryLayout.advanced.showLocation}
                    onChange={(v) =>
                      setDesign((d) => {
                        d.entryLayout.advanced.showLocation = v;
                      })
                    }
                    label="Show location"
                  />
                  <CheckRow
                    checked={design.entryLayout.advanced.showDescriptions}
                    onChange={(v) =>
                      setDesign((d) => {
                        d.entryLayout.advanced.showDescriptions = v;
                      })
                    }
                    label="Show descriptions"
                  />
                </div>
              )}
            </div>
          </div>
        </Panel>

        {/* ================================= Font Size ================================= */}
        <Panel title="Font Size" icon={<Type className="h-4 w-4" />} open={openPanels.has('fontSize')} onToggle={() => togglePanel('fontSize')}>
          <div>
            <NumStepper
              label="Base font size"
              hint="Body text throughout your resume"
              value={design.fontSize.base}
              display={`${design.fontSize.base} pt`}
              step={0.5}
              min={7}
              max={16}
              onChange={(v) =>
                setDesign((d) => {
                  d.fontSize.base = v;
                })
              }
            />
            <NumStepper
              label="Full name size"
              hint="Offset added to the base size"
              value={design.fontSize.fullNameOffset}
              display={`+${Number(design.fontSize.fullNameOffset.toFixed(1))} pt`}
              step={1}
              min={4}
              max={40}
              onChange={(v) =>
                setDesign((d) => {
                  d.fontSize.fullNameOffset = v;
                })
              }
            />
            <NumStepper
              label="Section headings size"
              hint="Offset added to the base size"
              value={design.fontSize.headingsOffset}
              display={`${design.fontSize.headingsOffset > 0 ? '+' : ''}${Number(design.fontSize.headingsOffset.toFixed(1))} pt`}
              step={0.5}
              min={-2}
              max={12}
              onChange={(v) =>
                setDesign((d) => {
                  d.fontSize.headingsOffset = v;
                })
              }
            />
            <NumStepper
              label="Entry titles size"
              hint="Offset added to the base size"
              value={design.fontSize.entryHeaderOffset}
              display={`${design.fontSize.entryHeaderOffset > 0 ? '+' : ''}${Number(design.fontSize.entryHeaderOffset.toFixed(1))} pt`}
              step={0.5}
              min={-2}
              max={8}
              onChange={(v) =>
                setDesign((d) => {
                  d.fontSize.entryHeaderOffset = v;
                })
              }
            />
          </div>
        </Panel>

        {/* ================================== Spacing ================================== */}
        <Panel title="Spacing" icon={<Rows3 className="h-4 w-4" />} open={openPanels.has('spacing')} onToggle={() => togglePanel('spacing')}>
          <div>
            <NumStepper
              label="Line height"
              hint="Space between lines of text"
              value={design.spacing.lineHeight}
              display={design.spacing.lineHeight.toFixed(2)}
              step={0.05}
              min={1}
              max={2.2}
              onChange={(v) =>
                setDesign((d) => {
                  d.spacing.lineHeight = v;
                })
              }
            />
            <NumStepper
              label="Element spacing"
              hint="Space between sections and entries"
              value={design.spacing.elementSpacing}
              display={`${design.spacing.elementSpacing}`}
              step={1}
              min={0}
              max={6}
              onChange={(v) =>
                setDesign((d) => {
                  d.spacing.elementSpacing = v;
                })
              }
            />
            <div className="flex items-center gap-1.5 pb-3 pt-1" aria-hidden="true">
              {Array.from({ length: 14 }).map((_, i) => (
                <span
                  key={i}
                  className={cn('h-1 flex-1 rounded-sm transition-colors duration-150 ease-out', i < design.spacing.elementSpacing * 2 + 1 ? 'bg-ink' : 'bg-line')}
                />
              ))}
            </div>
            <NumStepper
              label="Left & right margin"
              hint="Horizontal page padding"
              value={design.spacing.marginLR}
              display={`${design.spacing.marginLR} mm`}
              step={0.5}
              min={6}
              max={30}
              onChange={(v) =>
                setDesign((d) => {
                  d.spacing.marginLR = v;
                })
              }
            />
            <NumStepper
              label="Top & bottom margin"
              hint="Vertical page padding"
              value={design.spacing.marginTB}
              display={`${design.spacing.marginTB} mm`}
              step={0.5}
              min={6}
              max={30}
              onChange={(v) =>
                setDesign((d) => {
                  d.spacing.marginTB = v;
                })
              }
            />
          </div>
        </Panel>

        {/* ============================== Section Headings ============================== */}
        <Panel title="Section Headings" icon={<Type className="h-4 w-4" />} open={openPanels.has('headings')} onToggle={() => togglePanel('headings')}>
          <div className="space-y-4">
            <div>
              <div className="mb-1.5 text-xs font-semibold text-ink">Heading style</div>
              <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Heading style">
                {(
                  [
                    { value: 'plain', label: 'Plain' },
                    { value: 'underline', label: 'Underline' },
                    { value: 'shortLine', label: 'Short line' },
                    { value: 'bar', label: 'Bar' },
                    { value: 'dots', label: 'Dots' },
                  ] as const
                ).map((o) => {
                  const on = design.headings.style === o.value;
                  return (
                    <button
                      key={o.value}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      aria-label={o.label}
                      title={o.label}
                      onClick={() =>
                        setDesign((d) => {
                          d.headings.style = o.value;
                        })
                      }
                      className={cn(
                        'flex flex-col items-center justify-center gap-1.5 rounded-lg border px-1.5 py-2.5 transition-colors duration-150 ease-out',
                        on
                          ? 'border-ink bg-hover text-ink'
                          : 'border-line bg-panel text-muted hover:border-line-strong hover:bg-hover hover:text-ink',
                      )}
                    >
                      <HeadingGlyph style={o.value} active={on} />
                      <span className={cn('block w-full truncate text-center text-[10px] font-medium', on ? 'text-ink' : 'text-muted')}>{o.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <Seg
              label="Capitalization"
              value={design.headings.capitalization}
              options={[
                { value: 'capitalize', label: 'Capitalize' },
                { value: 'uppercase', label: 'UPPERCASE', ariaLabel: 'Uppercase' },
              ]}
              onChange={(v) =>
                setDesign((d) => {
                  d.headings.capitalization = v;
                })
              }
            />
            <Seg
              label="Section icons"
              value={design.headings.icons}
              options={[
                { value: 'none', label: 'None' },
                { value: 'outline', label: 'Outline' },
                { value: 'filled', label: 'Filled' },
              ]}
              onChange={(v) =>
                setDesign((d) => {
                  d.headings.icons = v;
                })
              }
              hint="Icons come from each section's heading settings in Content."
            />
          </div>
        </Panel>

        {/* =================================== Font =================================== */}
        <Panel title="Fonts" icon={<Type className="h-4 w-4" />} open={openPanels.has('fonts')} onToggle={() => togglePanel('fonts')}>
          <div className="space-y-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Body font</span>
              <select
                className="input"
                value={design.font.body}
                onChange={(e) =>
                  setDesign((d) => {
                    d.font.body = e.target.value;
                  })
                }
                style={{ fontFamily: cssFontFamily(design.font.body) }}
              >
                {FONT_GROUPS.map((g) => (
                  <optgroup key={g.key} label={g.label}>
                    {FONTS.filter((f) => f.group === g.key).map((f) => (
                      <option key={f.slug} value={f.slug}>
                        {f.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Name font</span>
              <select
                className="input"
                value={design.font.name}
                onChange={(e) =>
                  setDesign((d) => {
                    d.font.name = e.target.value;
                  })
                }
              >
                <option value="same">Same as body font</option>
                {FONT_GROUPS.map((g) => (
                  <optgroup key={g.key} label={g.label}>
                    {FONTS.filter((f) => f.group === g.key).map((f) => (
                      <option key={f.slug} value={f.slug}>
                        {f.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <div
              className="rounded-lg border border-line bg-subtle px-3.5 py-3 text-ink"
              style={{ fontFamily: cssFontFamily(design.font.body), lineHeight: design.spacing.lineHeight }}
            >
              <div
                className="text-[19px] font-bold leading-tight"
                style={{ fontFamily: cssFontFamily(design.font.name === 'same' ? design.font.body : design.font.name) }}
              >
                {content.personal.fullName || 'Your Name'}
              </div>
              <div className="mt-1.5 text-[13px]">
                The quick brown fox jumps over the lazy dog. · <span className="font-bold">{fontLabel(design.font.body)}</span>
              </div>
            </div>
          </div>
        </Panel>

        {/* =================================== Colors =================================== */}
        <Panel title="Colors" icon={<Palette className="h-4 w-4" />} open={openPanels.has('colors')} onToggle={() => togglePanel('colors')}>
          <div className="space-y-4">
            <Seg
              label="Color mode"
              value={design.colors.mode}
              options={[
                { value: 'single', label: 'Single color' },
                { value: 'multi', label: 'Multiple colors' },
                { value: 'image', label: 'Image background' },
              ]}
              onChange={(v: ColorMode) =>
                setDesign((d) => {
                  d.colors.mode = v;
                })
              }
            />

            {design.colors.mode === 'single' && (
              <div className="space-y-3">
                <div>
                  <div className="mb-2 text-xs font-semibold text-ink">Accent color</div>
                  <Swatches
                    value={design.colors.accent}
                    onChange={(hex) =>
                      setDesign((d) => {
                        d.colors.accent = hex;
                      })
                    }
                  />
                </div>
                <ColorField
                  label="Custom accent color"
                  value={design.colors.accent}
                  onChange={(hex) =>
                    setDesign((d) => {
                      d.colors.accent = hex;
                    })
                  }
                />
              </div>
            )}

            {design.colors.mode === 'multi' && (
              <div className="space-y-3">
                <div>
                  <div className="mb-2 text-xs font-semibold text-ink">Accent color</div>
                  <Swatches
                    value={design.colors.accent}
                    onChange={(hex) =>
                      setDesign((d) => {
                        d.colors.accent = hex;
                      })
                    }
                  />
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <ColorField
                    label="Accent (custom)"
                    value={design.colors.accent}
                    onChange={(hex) =>
                      setDesign((d) => {
                        d.colors.accent = hex;
                      })
                    }
                  />
                  <ColorField
                    label="Text color"
                    value={design.colors.text}
                    onChange={(hex) =>
                      setDesign((d) => {
                        d.colors.text = hex;
                      })
                    }
                  />
                  <ColorField
                    label="Background color"
                    value={design.colors.background}
                    onChange={(hex) =>
                      setDesign((d) => {
                        d.colors.background = hex;
                      })
                    }
                  />
                </div>
                <div>
                  <Seg
                    label="Where to apply the background color"
                    value={design.colors.area}
                    options={[
                      { value: 'full', label: 'Full page' },
                      { value: 'header', label: 'Header' },
                      { value: 'border', label: 'Border' },
                    ]}
                    onChange={(v) =>
                      setDesign((d) => {
                        d.colors.area = v;
                      })
                    }
                  />
                  <p className="mt-1.5 text-[11px] leading-relaxed text-muted">basic colors means it covers the full resLet.</p>
                </div>
              </div>
            )}

            {design.colors.mode === 'image' && (
              <div className="space-y-3">
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) void onColorImage(f);
                  }}
                />
                <div
                  className="relative flex h-24 items-center justify-center overflow-hidden rounded-lg border border-line"
                  style={{
                    backgroundColor: '#18181B',
                    backgroundImage: design.colors.image ? `url(${design.colors.image})` : undefined,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                >
                  <span className="rounded-md border border-line bg-panel px-2.5 py-1 text-[11px] font-medium text-ink">
                    {design.colors.image ? 'Background image' : 'Solid charcoal fallback'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-secondary btn-sm" onClick={() => imageInputRef.current?.click()} disabled={imageBusy}>
                    {imageBusy ? 'Uploading…' : design.colors.image ? 'Replace image' : 'Upload background image'}
                  </button>
                  {design.colors.image && (
                    <button
                      type="button"
                      className="btn-ghost btn-sm text-danger hover:bg-danger-bg"
                      onClick={() =>
                        setDesign((d) => {
                          d.colors.image = undefined;
                        })
                      }
                    >
                      Remove image
                    </button>
                  )}
                </div>
                <p className="text-[11px] leading-relaxed text-muted">
                  Text turns white over the background for contrast. Without an image, solid charcoal is used.
                </p>
              </div>
            )}

            <div className="dotted-sep !border-t" />

            <div>
              <div className="mb-1 text-xs font-medium text-ink">Apply accent color to</div>
              <p className="mb-2 text-[11px] leading-relaxed text-muted">Tick the elements that use your selected resume accent color.</p>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {ACCENT_TARGETS.map((t) => {
                  const checked = design.colors.apply[t.key];
                  return (
                    <button
                      key={t.key}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() =>
                        setDesign((d) => {
                          d.colors.apply[t.key as AccentTarget] = !checked;
                        })
                      }
                      className={cn(
                        'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors duration-150 ease-out',
                        checked
                          ? 'border-line-strong bg-hover text-ink'
                          : 'border-line bg-panel text-muted hover:border-line-strong hover:bg-hover hover:text-ink',
                      )}
                    >
                      <TickBox checked={checked} size="sm" color={accent} />
                      <span className="truncate">{t.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-2.5 flex justify-end">
                <button
                  type="button"
                  className="text-[11px] font-medium text-ink underline underline-offset-2 hover:opacity-80"
                  onClick={() =>
                    setDesign((d) => {
                      d.colors.apply = { ...allAccentTargets(true) };
                    })
                  }
                >
                  Apply accent to everything
                </button>
              </div>
            </div>
          </div>
        </Panel>

        {/* =================================== Header =================================== */}
        <Panel title="Header" icon={<AlignLeft className="h-4 w-4" />} open={openPanels.has('header')} onToggle={() => togglePanel('header')}>
          <div className="space-y-4">
            <Seg
              label="Text alignment"
              value={design.header.textAlign}
              options={[
                {
                  value: 'left',
                  label: (
                    <>
                      <AlignLeft className="h-4 w-4" /> Left
                    </>
                  ),
                },
                {
                  value: 'center',
                  label: (
                    <>
                      <AlignCenter className="h-4 w-4" /> Center
                    </>
                  ),
                },
              ]}
              onChange={(v) =>
                setDesign((d) => {
                  d.header.textAlign = v;
                })
              }
            />
            <Seg
              label="Contact details arrangement"
              hint="Choose how email, phone, location and links sit together in the header."
              value={design.header.detailsArrangement}
              options={[
                { value: 'icon', label: 'With icons' },
                { value: 'bullet', label: 'Bullets •' },
                { value: 'bar', label: 'Vertical bars |' },
              ]}
              onChange={(v) =>
                setDesign((d) => {
                  d.header.detailsArrangement = v;
                })
              }
            />
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Contact icon style</span>
              <select
                className="input"
                value={design.header.iconStyle}
                onChange={(e) =>
                  setDesign((d) => {
                    d.header.iconStyle = e.target.value as Design['header']['iconStyle'];
                  })
                }
              >
                <option value="none">No frame (icon only)</option>
                <option value="circleFilled">Circle — filled</option>
                <option value="roundedFilled">Rounded square — filled</option>
                <option value="squareFilled">Square — filled</option>
                <option value="circleOutline">Circle — outline</option>
                <option value="roundedOutline">Rounded square — outline</option>
                <option value="squareOutline">Square — outline</option>
              </select>
              <span className="mt-1.5 block text-[11px] leading-relaxed text-muted">Used when contact details are arranged “With icons”. Frames pick up the header icon accent color.</span>
            </label>

            <button
              type="button"
              onClick={() =>
                setDesign((d) => {
                  d.header.advancedOpen = !d.header.advancedOpen;
                })
              }
              aria-expanded={!!design.header.advancedOpen}
              className="flex w-full items-center justify-between rounded-lg border border-line bg-subtle px-3 py-2 text-xs font-medium text-ink transition-colors duration-150 ease-out hover:bg-hover"
            >
              Advanced settings
              <span className={cn('text-sm text-muted transition-transform duration-150 ease-out', design.header.advancedOpen && 'rotate-180')}>⌄</span>
            </button>
            {design.header.advancedOpen && (
              <div className="rounded-lg border border-line bg-panel px-2 py-1.5">
                <CheckRow
                  checked={design.header.advanced.showJobTitle}
                  onChange={(v) =>
                    setDesign((d) => {
                      d.header.advanced.showJobTitle = v;
                    })
                  }
                  label="Show job title under your name"
                />
                <CheckRow
                  checked={design.header.advanced.showLocation}
                  onChange={(v) =>
                    setDesign((d) => {
                      d.header.advanced.showLocation = v;
                    })
                  }
                  label="Show location in contact details"
                />
              </div>
            )}
          </div>
        </Panel>

        {/* ==================================== Photo =================================== */}
        <Panel title="Photo" icon={<ImageIcon className="h-4 w-4" />} open={openPanels.has('photo')} onToggle={() => togglePanel('photo')}>
          {!photoUploaded ? (
            <p className="rounded-lg border border-line bg-subtle px-3 py-2.5 text-xs leading-relaxed text-muted">
              Photo design options will appear here once you add a photo in Content → Personal Details.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 rounded-lg border border-line bg-panel p-3">
                <div className="flex items-center gap-3">
                  <img src={content.personal.photo} alt="Your photo" className="h-11 w-11 rounded-lg border border-line object-cover" />
                  <div>
                    <div className="text-[13px] font-semibold text-ink">Show photo</div>
                    <div className="text-[11px] text-muted">Hidden photos stay saved but don't appear on the page.</div>
                  </div>
                </div>
                <Toggle
                  checked={design.photo.show}
                  onChange={(v) =>
                    setDesign((d) => {
                      d.photo.show = v;
                    })
                  }
                  label="Show photo"
                />
              </div>

              <PosSeg
                label="Photo position"
                value={design.photo.position}
                options={[
                  { value: 'left', label: 'Left' },
                  { value: 'top', label: 'Top' },
                  { value: 'right', label: 'Right' },
                ]}
                onChange={(v) =>
                  setDesign((d) => {
                    d.photo.position = v;
                  })
                }
              />

              <Seg
                label="Photo size"
                value={design.photo.size}
                options={[
                  { value: 'xs', label: 'XS' },
                  { value: 's', label: 'S' },
                  { value: 'm', label: 'M' },
                  { value: 'l', label: 'L' },
                  { value: 'xl', label: 'XL' },
                ]}
                onChange={(v) =>
                  setDesign((d) => {
                    d.photo.size = v;
                  })
                }
              />

              <div>
                <div className="mb-1.5 text-xs font-semibold text-ink">Photo shape</div>
                <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Photo shape">
                  {(
                    [
                      { value: 'round', label: 'Circle' },
                      { value: 'square', label: 'Square' },
                      { value: 'squareRounded', label: 'Rounded' },
                      { value: 'portrait', label: 'Portrait' },
                      { value: 'portraitRounded', label: 'Portrait soft' },
                    ] as { value: PhotoShape; label: string }[]
                  ).map((o) => {
                    const on = design.photo.shape === o.value;
                    const radius = o.value === 'round' ? '9999px' : o.value === 'square' ? '2px' : o.value === 'squareRounded' ? '5px' : o.value === 'portrait' ? '2px' : '5px';
                    const tall = o.value === 'portrait' || o.value === 'portraitRounded';
                    return (
                      <button
                        key={o.value}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        aria-label={o.label}
                        title={o.label}
                        onClick={() =>
                          setDesign((d) => {
                            d.photo.shape = o.value;
                          })
                        }
                        className={cn(
                          'flex flex-col items-center gap-1.5 rounded-lg border px-1 py-2.5 transition-colors duration-150 ease-out',
                          on
                            ? 'border-ink bg-hover text-ink'
                            : 'border-line bg-panel text-muted hover:border-line-strong hover:bg-hover hover:text-ink',
                        )}
                      >
                        <span
                          className={cn('block', tall ? 'h-6 w-5' : 'h-5 w-5', on ? 'bg-ink' : 'bg-line-strong')}
                          style={{ borderRadius: radius }}
                        />
                        <span className={cn('block w-full truncate text-center text-[10px] font-medium', on ? 'text-ink' : 'text-muted')}>{o.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-lg border border-line bg-panel px-2 py-1">
                <CheckRow
                  checked={design.photo.grayscale}
                  onChange={(v) =>
                    setDesign((d) => {
                      d.photo.grayscale = v;
                    })
                  }
                  label="Black & white photo"
                  description="Applies a grayscale filter to the photo in preview and PDF."
                />
              </div>
            </div>
          )}
        </Panel>

        {/* ================================= Link Styling ================================ */}
        <Panel title="Link Styling" icon={<Type className="h-4 w-4" />} open={openPanels.has('links')} onToggle={() => togglePanel('links')}>
          <div className="divide-y divide-line">
            <div className="flex items-center justify-between gap-3 pb-2.5">
              <div>
                <div className="text-[13px] font-medium text-ink">Underline links</div>
                <div className="text-[11px] text-muted">Draws a line under links in the header and entries.</div>
              </div>
              <Toggle
                checked={design.linkStyle.underline}
                onChange={(v) =>
                  setDesign((d) => {
                    d.linkStyle.underline = v;
                  })
                }
                label="Underline links"
              />
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <div>
                <div className="text-[13px] font-medium text-ink">Show link icons</div>
                <div className="text-[11px] text-muted">Icons appear next to links for icon-style headers.</div>
              </div>
              <Toggle
                checked={design.linkStyle.icon}
                onChange={(v) =>
                  setDesign((d) => {
                    d.linkStyle.icon = v;
                  })
                }
                label="Show link icons"
              />
            </div>
            <div className="py-1.5">
              <CheckRow
                checked={design.linkStyle.blue}
                onChange={(v) =>
                  setDesign((d) => {
                    d.linkStyle.blue = v;
                  })
                }
                label="Blue link color"
                description="Use a classic blue instead of your resume's text and accent colors."
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              setDesign((d) => {
                d.linkStyle.advancedOpen = !d.linkStyle.advancedOpen;
              })
            }
            aria-expanded={!!design.linkStyle.advancedOpen}
            className="mt-2 flex w-full items-center justify-between rounded-lg border border-line bg-subtle px-3 py-2 text-xs font-medium text-ink transition-colors duration-150 ease-out hover:bg-hover"
          >
            Advanced settings
            <span className={cn('text-sm text-muted transition-transform duration-150 ease-out', design.linkStyle.advancedOpen && 'rotate-180')}>⌄</span>
          </button>
          {design.linkStyle.advancedOpen && (
            <div className="mt-2 rounded-lg border border-line bg-panel px-2 py-1.5">
              <CheckRow
                checked={design.linkStyle.advanced.showLabel}
                onChange={(v) =>
                  setDesign((d) => {
                    d.linkStyle.advanced.showLabel = v;
                  })
                }
                label="Show link labels instead of full URLs"
                description='For example "LinkedIn" instead of "linkedin.com/in/you" in the header.'
              />
            </div>
          )}
        </Panel>

        {/* =================================== Footer =================================== */}
        <Panel title="Footer" icon={<FileText className="h-4 w-4" />} open={openPanels.has('footer')} onToggle={() => togglePanel('footer')}>
          <div className="divide-y divide-line">
            <div className="flex items-center justify-between gap-3 pb-2.5">
              <div>
                <div className="text-[13px] font-medium text-ink">Page numbers</div>
                <div className="text-[11px] text-muted">Shows “Page X of Y” on every page.</div>
              </div>
              <Toggle
                checked={design.footer.pageNumbers}
                onChange={(v) =>
                  setDesign((d) => {
                    d.footer.pageNumbers = v;
                  })
                }
                label="Page numbers"
              />
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <div>
                <div className="text-[13px] font-medium text-ink">Your name</div>
                <div className="text-[11px] text-muted">{content.personal.fullName || 'Add your name in Content → Personal Details'}</div>
              </div>
              <Toggle
                checked={design.footer.name}
                onChange={(v) =>
                  setDesign((d) => {
                    d.footer.name = v;
                  })
                }
                label="Name in footer"
              />
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <div>
                <div className="text-[13px] font-medium text-ink">Email address</div>
                <div className="text-[11px] text-muted">{content.personal.email || 'Add your email in Content → Personal Details'}</div>
              </div>
              <Toggle
                checked={design.footer.email}
                onChange={(v) =>
                  setDesign((d) => {
                    d.footer.email = v;
                  })
                }
                label="Email in footer"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              setDesign((d) => {
                d.footer.advancedOpen = !d.footer.advancedOpen;
              })
            }
            aria-expanded={!!design.footer.advancedOpen}
            className="mt-2 flex w-full items-center justify-between rounded-lg border border-line bg-subtle px-3 py-2 text-xs font-medium text-ink transition-colors duration-150 ease-out hover:bg-hover"
          >
            Advanced settings
            <span className={cn('text-sm text-muted transition-transform duration-150 ease-out', design.footer.advancedOpen && 'rotate-180')}>⌄</span>
          </button>
          {design.footer.advancedOpen && (
            <div className="mt-2 rounded-lg border border-line bg-panel px-2 py-1.5">
              <CheckRow
                checked={design.footer.advanced.divider}
                onChange={(v) =>
                  setDesign((d) => {
                    d.footer.advanced.divider = v;
                  })
                }
                label="Divider line above the footer"
              />
            </div>
          )}
        </Panel>

        {/* ============================ Section Customizations ============================ */}
        <Panel title="Section Customizations" icon={<Rows3 className="h-4 w-4" />} open={openPanels.has('sections')} onToggle={() => togglePanel('sections')}>
          <div className="space-y-2">
            {subItem(
              'summary',
              'Summary',
              hasSection('summary') ? null : 'not added',
              hasSection('summary') ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-3 py-1.5">
                    <div>
                      <div className="text-[13px] font-medium text-ink">Move summary to header</div>
                      <div className="text-[11px] text-muted">Places your summary inside the header block instead of as a section.</div>
                    </div>
                    <Toggle
                      checked={design.sectionOptions.summary.inHeader}
                      onChange={(v) =>
                        setDesign((d) => {
                          d.sectionOptions.summary.inHeader = v;
                        })
                      }
                      label="Move summary to header"
                    />
                  </div>
                  <CheckRow
                    checked={design.sectionOptions.summary.showHeading}
                    onChange={(v) =>
                      setDesign((d) => {
                        d.sectionOptions.summary.showHeading = v;
                      })
                    }
                    label="Show heading"
                    description="Turn off to show just the paragraph text."
                  />
                </div>
              ) : (
                hint('Summary')
              ),
            )}
            {subItem(
              'skills',
              'Skills',
              hasSection('skills') ? null : 'not added',
              hasSection('skills') ? <ListOptionsEditor opts={design.sectionOptions.skills} onChange={listOpts('skills')} /> : hint('Skills'),
            )}
            {subItem(
              'experience',
              'Work Experience',
              hasSection('experience') ? null : 'not added',
              hasSection('experience') ? (
                <div className="space-y-3">
                  <Seg
                    label="Title order"
                    value={design.sectionOptions.experience.order}
                    options={[
                      { value: 'titleEmployer', label: 'Job title first' },
                      { value: 'employerTitle', label: 'Company first' },
                    ]}
                    onChange={(v) =>
                      setDesign((d) => {
                        d.sectionOptions.experience.order = v;
                      })
                    }
                  />
                  <div className="flex items-center justify-between gap-3 py-1">
                    <div>
                      <div className="text-[13px] font-medium text-ink">Group promotions</div>
                      <div className="text-[11px] leading-relaxed text-muted">Combine consecutive roles at the same company under one employer heading and date range.</div>
                    </div>
                    <Toggle
                      checked={design.sectionOptions.experience.groupPromotions}
                      onChange={(v) =>
                        setDesign((d) => {
                          d.sectionOptions.experience.groupPromotions = v;
                        })
                      }
                      label="Group promotions"
                    />
                  </div>
                </div>
              ) : (
                hint('Work Experience')
              ),
            )}
            {subItem(
              'education',
              'Education',
              hasSection('education') ? null : 'not added',
              hasSection('education') ? (
                <Seg
                  label="Title order"
                  value={design.sectionOptions.education.order}
                  options={[
                    { value: 'degreeSchool', label: 'Degree first' },
                    { value: 'schoolDegree', label: 'School first' },
                  ]}
                  onChange={(v) =>
                    setDesign((d) => {
                      d.sectionOptions.education.order = v;
                    })
                  }
                />
              ) : (
                hint('Education')
              ),
            )}
            {subItem(
              'certificates',
              'Certificates',
              hasSection('certificates') ? null : 'not added',
              hasSection('certificates') ? (
                <ListOptionsEditor opts={design.sectionOptions.certificates} onChange={listOpts('certificates')} />
              ) : (
                hint('Certificates')
              ),
            )}
            {subItem(
              'languages',
              'Languages',
              hasSection('languages') ? null : 'not added',
              hasSection('languages') ? <ListOptionsEditor opts={design.sectionOptions.languages} onChange={listOpts('languages')} /> : hint('Languages'),
            )}
            {subItem(
              'interests',
              'Interests',
              hasSection('interests') ? null : 'not added',
              hasSection('interests') ? <ListOptionsEditor opts={design.sectionOptions.interests} onChange={listOpts('interests')} /> : hint('Interests'),
            )}
            {subItem(
              'declaration',
              'Declaration',
              hasSection('declaration') ? null : 'not added',
              hasSection('declaration') ? (
                <CheckRow
                  checked={design.sectionOptions.declaration.showHeading}
                  onChange={(v) =>
                    setDesign((d) => {
                      d.sectionOptions.declaration.showHeading = v;
                    })
                  }
                  label="Show heading"
                />
              ) : (
                hint('Declaration')
              ),
            )}
          </div>
        </Panel>

        {/* ============================== Footer actions ============================== */}
        <div className="flex gap-2 pt-1">
          <button type="button" className="btn-secondary flex-1" onClick={onCreateTemplate}>
            <Save className="h-4 w-4" /> Create template
          </button>
          <button type="button" className="btn-secondary flex-1" onClick={onFeedback}>
            <MessageSquareHeart className="h-4 w-4" /> Give feedback
          </button>
        </div>
      </div>

      {/* Sticky Preview */}
      <div className="sticky bottom-0 z-20 border-t border-line bg-panel px-4 py-3 sm:px-5">
        <button type="button" className="btn-primary w-full" onClick={onPreview}>
          Preview my resume
        </button>
      </div>

      <TemplatePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        browse
        onPick={(t) => {
          applyTemplate(t);
          setPickerOpen(false);
          toast(`"${t.name}" design applied. Your content is unchanged.`, 'success');
        }}
      />
    </div>
  );
}

/* ========================================================================== */
/*                            Small custom glyphs                             */
/* ========================================================================== */

function ColumnsGlyph({ mode }: { mode: 'one' | 'two' | 'mix' }) {
  if (mode === 'one') {
    return (
      <span className="flex h-8 w-10 flex-col gap-1 rounded border border-current/30 bg-panel p-1">
        <span className="h-1.5 w-5 rounded-sm bg-current opacity-70" />
        <span className="h-[2px] w-full rounded-sm bg-current opacity-30" />
        <span className="h-[2px] w-4/5 rounded-sm bg-current opacity-30" />
        <span className="h-[2px] w-full rounded-sm bg-current opacity-30" />
      </span>
    );
  }
  if (mode === 'two') {
    return (
      <span className="flex h-8 w-10 flex-col gap-1 rounded border border-current/30 bg-panel p-1">
        <span className="h-1.5 w-5 rounded-sm bg-current opacity-70" />
        <span className="flex flex-1 gap-1">
          <span className="flex w-2/5 flex-col gap-[3px]">
            <span className="h-[2px] w-full rounded-sm bg-current opacity-40" />
            <span className="h-[2px] w-full rounded-sm bg-current opacity-40" />
            <span className="h-[2px] w-2/3 rounded-sm bg-current opacity-40" />
          </span>
          <span className="flex flex-1 flex-col gap-[3px]">
            <span className="h-[2px] w-full rounded-sm bg-current opacity-30" />
            <span className="h-[2px] w-5/6 rounded-sm bg-current opacity-30" />
            <span className="h-[2px] w-full rounded-sm bg-current opacity-30" />
          </span>
        </span>
      </span>
    );
  }
  return (
    <span className="flex h-8 w-10 flex-col gap-1 rounded-md border border-current/30 bg-white p-1">
      <span className="flex items-center gap-1">
        <span className="h-3 w-3 rounded-full bg-current opacity-60" />
        <span className="h-1.5 w-4 rounded-sm bg-current opacity-70" />
      </span>
      <span className="flex flex-1 gap-1">
        <span className="flex w-2/5 flex-col gap-[3px]">
          <span className="h-[2px] w-full rounded-sm bg-current opacity-40" />
          <span className="h-[2px] w-full rounded-sm bg-current opacity-40" />
        </span>
        <span className="flex flex-1 flex-col gap-[3px]">
          <span className="h-[2px] w-full rounded-sm bg-current opacity-30" />
          <span className="h-[2px] w-5/6 rounded-sm bg-current opacity-30" />
        </span>
      </span>
    </span>
  );
}

/** Position control that also accepts arbitrary string values from the design. */
function PosSeg({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: 'left' | 'top' | 'right') => void;
}) {
  return <Seg<string> label={label} value={value} options={options} onChange={(v) => onChange(v as 'left' | 'top' | 'right')} />;
}
