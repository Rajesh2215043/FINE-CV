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
  AlertTriangle,
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  Eye,
  GripVertical,
  Italic,
  List,
  Minus,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
  Underline,
  User,
} from 'lucide-react';
import type { Design, Entry, LinkIconKey, PersonalDetails, PersonalLink, PhotoShape, PhotoSize, Resume, Section, SectionType } from '../../types';
import { LINK_ICON_OPTIONS, LinkIcon, SECTION_ICON_OPTIONS, SectionIcon } from '../../components/icons';
import { Checkbox, Modal, Spinner, TickBox } from '../../components/ui';
import { SECTION_CATALOG, catalogItem } from '../../lib/defaults';
import { toggleBulletSelection, toggleMarkerSelection, type TextAlignMode } from '../../lib/richText';
import { addEntry, applySectionTitle, reorderSections, removeEntry, addSection } from '../../lib/sectionOps';
import { cn, compressImageFile, uid } from '../../lib/utils';
import { useResumeStore } from '../../store/resumeStore';
import { toast } from '../../store/uiStore';

const inputCls =
  'w-full rounded-lg border border-line bg-panel px-2.5 py-1.5 text-[13px] text-ink placeholder:text-tertiary transition-colors duration-150 ease-out hover:border-line-strong focus:border-ink focus:outline-none';

/* ========================================================================== */
/*                           Content verification                             */
/* ========================================================================== */

function isEntryEmpty(entry: Entry): boolean {
  return !(
    entry.title.trim() ||
    entry.subtitle.trim() ||
    entry.location.trim() ||
    entry.description.trim() ||
    entry.startDate.trim() ||
    entry.endDate.trim() ||
    (entry.techStack || '').trim() ||
    (entry.mentor || '').trim() ||
    (entry.score || '').trim() ||
    (entry.url || '').trim()
  );
}

function isSectionEmpty(section: Section): boolean {
  return section.entries.length === 0 || section.entries.every(isEntryEmpty);
}

function getLinkIssue(link: PersonalLink): string | null {
  const noUrl = !link.value.trim();
  const noLabel = !link.label.trim();
  if (noUrl && noLabel) return 'Add a label and URL for this link, or remove it.';
  if (noUrl) return 'Add a URL for this link, or remove it.';
  if (noLabel) return 'Add a label for this link.';
  return null;
}

/* ========================================================================== */
/*                              Personal details                              */
/* ========================================================================== */

function PersonalDetailsCard({
  resume,
  update,
  open,
  onToggle,
}: {
  resume: Resume;
  update: (fn: (d: Resume) => void) => void;
  open: boolean;
  onToggle: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const p = resume.content.personal;
  const design = resume.design;
  const setDesign = (fn: (d: Design) => void) =>
    update((d) => {
      fn(d.design);
    });

  const setField = (key: keyof PersonalDetails, value: string) =>
    update((d) => {
      d.content.personal[key] = value;
    });

  const onPhoto = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast('Please choose an image file (PNG or JPG).', 'error');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      toast('That image is larger than 12 MB. Please choose a smaller one.', 'error');
      return;
    }
    setPhotoBusy(true);
    try {
      const dataUrl = await compressImageFile(file, 560, 0.86);
      update((d) => {
        d.content.personal.photo = dataUrl;
      });
      toast('Photo updated.', 'success');
    } catch {
      toast("We couldn't read that image. Try a different file.", 'error');
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = () =>
    update((d) => {
      d.content.personal.photo = undefined;
    });

  const links = resume.content.links;
  const setLink = (id: string, patch: Partial<PersonalLink>) =>
    update((d) => {
      const l = d.content.links.find((x) => x.id === id);
      if (l) Object.assign(l, patch);
    });
  const addLink = () =>
    update((d) => {
      d.content.links.push({ id: uid('link'), label: 'Website', value: '', icon: 'globe' });
    });
  const removeLink = (id: string) =>
    update((d) => {
      d.content.links = d.content.links.filter((l) => l.id !== id);
    });

  const fields: { key: keyof PersonalDetails; label: string; placeholder: string; type?: string; full?: boolean }[] = [
    { key: 'fullName', label: 'Full name', placeholder: 'Your Name' },
    { key: 'jobTitle', label: 'Job title', placeholder: 'Your Job Title' },
    { key: 'email', label: 'Email', placeholder: 'you@example.com', type: 'email' },
    { key: 'phone', label: 'Phone', placeholder: '+0 000 000 0000', type: 'tel' },
    { key: 'address', label: 'Address', placeholder: 'City, Country', full: true },
  ];

  const incompleteLinkCount = links.filter((l) => getLinkIssue(l) !== null).length;

  return (
    <section className="overflow-hidden rounded-xl border border-line bg-panel">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-150 ease-out hover:bg-hover/60"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-subtle text-ink">
            <User className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="truncate text-sm font-semibold text-ink">Personal Details</h2>
              {incompleteLinkCount > 0 && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded border border-warning-border bg-warning-bg px-1.5 py-0.5 text-[10px] font-medium text-warning">
                  <AlertTriangle className="h-2.5 w-2.5" />
                  {incompleteLinkCount} incomplete {incompleteLinkCount === 1 ? 'link' : 'links'}
                </span>
              )}
            </div>
            <p className="truncate text-[11px] text-muted">
              {p.fullName || 'Name, contact details & links'}
              {links.length > 0 ? ` · ${links.length} ${links.length === 1 ? 'link' : 'links'}` : ''}
            </p>
          </div>
        </div>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-muted transition-transform duration-150 ease-out',
            open && 'rotate-180',
          )}
        />
      </button>

      {open && (
        <div className="border-t border-line p-4">
          <div className="mb-4 flex items-center gap-3">
            <div className="relative shrink-0">
              {p.photo ? (
                <img src={p.photo} alt="Profile photo" className="h-14 w-14 rounded-lg border border-line object-cover" />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-line bg-subtle text-muted">
                  <User className="h-6 w-6" />
                </div>
              )}
              {photoBusy && (
                <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-panel/80 text-ink">
                  <Spinner />
                </span>
              )}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label={p.photo ? 'Change photo' : 'Add photo'}
                className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-md border border-line bg-btn-primary text-btn-primary-text transition-colors duration-150 ease-out hover:bg-btn-primary-hover"
              >
                <Camera className="h-3 w-3" />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void onPhoto(f);
                }}
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-ink">Profile photo</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                {p.photo ? 'Click the camera to replace your photo.' : 'Optional — layout options unlock in Customize.'}
              </p>
              {p.photo && (
                <>
                  <div className="mt-1.5 flex gap-3">
                    <button type="button" className="text-[11px] font-medium text-ink underline underline-offset-2" onClick={() => fileRef.current?.click()}>
                      Replace
                    </button>
                    <button type="button" className="text-[11px] font-medium text-danger hover:underline" onClick={removePhoto}>
                      Remove
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {p.photo && (
            <div className="mb-4 space-y-2.5 rounded-lg border border-line bg-subtle p-3">
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                <Checkbox
                  checked={design.photo.show}
                  onChange={(v) => setDesign((d) => { d.photo.show = v; })}
                  label="Show photo"
                  className="py-1 text-xs"
                />
                <Checkbox
                  checked={design.photo.grayscale}
                  onChange={(v) => setDesign((d) => { d.photo.grayscale = v; })}
                  label="Black & white"
                  className="py-1 text-xs"
                />
              </div>

              <div>
                <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-muted">Photo size</div>
                {(() => {
                  const sizes: PhotoSize[] = ['xs', 's', 'm', 'l', 'xl'];
                  const idx = Math.max(0, sizes.indexOf(design.photo.size));
                  const step = (delta: number) => {
                    const next = sizes[Math.min(sizes.length - 1, Math.max(0, idx + delta))];
                    setDesign((d) => { d.photo.size = next; });
                  };
                  return (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => step(-1)}
                        disabled={idx <= 0}
                        aria-label="Decrease photo size"
                        title="Decrease photo size"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-panel text-ink transition-colors duration-150 ease-out hover:border-line-strong hover:bg-hover disabled:opacity-35"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <div className="grid flex-1 grid-cols-5 gap-0.5 rounded-md border border-line bg-panel p-0.5" role="radiogroup" aria-label="Photo size">
                        {sizes.map((sz) => {
                          const on = design.photo.size === sz;
                          return (
                            <button
                              key={sz}
                              type="button"
                              role="radio"
                              aria-checked={on}
                              onClick={() => setDesign((d) => { d.photo.size = sz; })}
                              className={cn(
                                'rounded border py-0.5 text-[10px] font-medium uppercase transition-colors duration-150 ease-out',
                                on ? 'border-line-strong bg-hover text-ink' : 'border-transparent text-muted hover:text-ink',
                              )}
                            >
                              {sz}
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={() => step(1)}
                        disabled={idx >= sizes.length - 1}
                        aria-label="Increase photo size"
                        title="Increase photo size"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-panel text-ink transition-colors duration-150 ease-out hover:border-line-strong hover:bg-hover disabled:opacity-35"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })()}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-muted">Position</div>
                  <div className="grid grid-cols-3 gap-1 rounded-md border border-line bg-panel p-0.5">
                    {(['left', 'top', 'right'] as const).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => setDesign((d) => { d.photo.position = pos; })}
                        className={cn(
                          'rounded border py-1 text-[11px] font-medium capitalize transition-colors duration-150 ease-out',
                          design.photo.position === pos ? 'border-line-strong bg-hover text-ink' : 'border-transparent text-muted hover:text-ink',
                        )}
                      >
                        {pos}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-muted">Shape</div>
                  <select
                    className={inputCls}
                    value={design.photo.shape}
                    onChange={(e) => setDesign((d) => { d.photo.shape = e.target.value as PhotoShape; })}
                  >
                    <option value="round">Circle</option>
                    <option value="square">Square</option>
                    <option value="squareRounded">Rounded square</option>
                    <option value="portrait">Portrait</option>
                    <option value="portraitRounded">Portrait rounded</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {fields.map((f) => (
              <label key={f.key} className={cn('block', f.full && 'sm:col-span-2')}>
                <span className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-muted">{f.label}</span>
                <input
                  type={f.type || 'text'}
                  value={p[f.key] || ''}
                  onChange={(e) => setField(f.key, e.target.value)}
                  placeholder={f.placeholder}
                  className={inputCls}
                  autoComplete="off"
                />
              </label>
            ))}
          </div>

          <div className="dotted-sep my-4" />

          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted">Links</h3>
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-ink transition-colors duration-150 ease-out hover:bg-hover"
              onClick={addLink}
            >
              <Plus className="h-3.5 w-3.5" /> Add link
            </button>
          </div>
          {links.length === 0 ? (
            <p className="rounded-lg border border-line bg-subtle px-3 py-2.5 text-xs leading-relaxed text-muted">
              Add LinkedIn, GitHub, a portfolio or any other link. They appear in your header.
            </p>
          ) : (
            <div className="space-y-2.5">
              {links.map((l) => {
                const issue = getLinkIssue(l);
                const missingUrl = !l.value.trim();
                const missingLabel = !l.label.trim();
                return (
                  <div key={l.id} className="space-y-1">
                    <div className="flex items-start gap-1.5">
                      <div
                        className="relative flex h-[34px] w-[46px] shrink-0 items-center justify-center gap-0.5 rounded-lg border border-line bg-panel text-ink transition-colors duration-150 ease-out hover:border-line-strong hover:bg-hover focus-within:border-ink"
                        title="Choose link icon"
                      >
                        <LinkIcon name={l.icon} className="h-4 w-4 shrink-0 text-ink" />
                        <ChevronDown className="h-2.5 w-2.5 shrink-0 text-muted" />
                        <select
                          value={l.icon}
                          onChange={(e) => setLink(l.id, { icon: e.target.value as LinkIconKey })}
                          aria-label={`Link icon for ${l.label || 'link'}`}
                          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                        >
                          {LINK_ICON_OPTIONS.map((o) => (
                            <option key={o.key} value={o.key}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        value={l.label}
                        onChange={(e) => setLink(l.id, { label: e.target.value })}
                        placeholder="Label"
                        aria-label="Link label"
                        className={cn(inputCls, '!w-[88px] shrink-0', missingLabel && 'border-warning-border')}
                      />
                      <input
                        value={l.value}
                        onChange={(e) => setLink(l.id, { value: e.target.value })}
                        placeholder="linkedin.com/in/you"
                        aria-label="Link URL"
                        className={cn(inputCls, 'min-w-0 flex-1', missingUrl && 'border-warning-border')}
                      />
                      <button
                        type="button"
                        onClick={() => removeLink(l.id)}
                        aria-label={`Remove ${l.label || 'link'}`}
                        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors duration-150 ease-out hover:bg-danger-bg hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {issue && (
                      <p className="flex items-center gap-1.5 pl-1 text-[11px] text-warning" role="alert">
                        <AlertTriangle className="h-3 w-3 shrink-0" /> {issue}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Collapsible Personal Details & Header customization */}
          <div className="dotted-sep my-4" />
          <div className="overflow-hidden rounded-lg border border-line bg-subtle">
            <button
              type="button"
              onClick={() => setOptionsOpen((v) => !v)}
              aria-expanded={optionsOpen}
              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium text-ink transition-colors duration-150 ease-out hover:bg-hover"
            >
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal className="h-3.5 w-3.5 text-muted" />
                Header &amp; display options
              </span>
              <ChevronDown
                className={cn('h-3.5 w-3.5 text-muted transition-transform duration-150 ease-out', optionsOpen && 'rotate-180')}
              />
            </button>
            {optionsOpen && (
              <div className="space-y-3 border-t border-line bg-panel p-3">
                {/* Alignment & Header position */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <div className="mb-1 text-[11px] font-medium text-muted">Text alignment</div>
                    <div className="grid grid-cols-2 gap-1 rounded-lg border border-line bg-subtle p-0.5" role="radiogroup" aria-label="Header text alignment">
                      {(
                        [
                          { value: 'left', label: 'Left', icon: <AlignLeft className="h-3.5 w-3.5" /> },
                          { value: 'center', label: 'Center', icon: <AlignCenter className="h-3.5 w-3.5" /> },
                        ] as const
                      ).map((opt) => {
                        const active = design.header.textAlign === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => setDesign((d) => { d.header.textAlign = opt.value; })}
                            className={cn(
                              'flex items-center justify-center gap-1.5 rounded-md border py-1.5 text-xs font-medium transition-colors duration-150 ease-out',
                              active ? 'border-line-strong bg-panel text-ink' : 'border-transparent text-muted hover:text-ink',
                            )}
                          >
                            {opt.icon}
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 text-[11px] font-medium text-muted">Header position</div>
                    <div className="grid grid-cols-3 gap-1 rounded-lg border border-line bg-subtle p-0.5" role="radiogroup" aria-label="Header position">
                      {(['top', 'left', 'right'] as const).map((pos) => {
                        const active = design.headerPosition === pos;
                        return (
                          <button
                            key={pos}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => setDesign((d) => { d.headerPosition = pos; })}
                            className={cn(
                              'rounded-md border py-1.5 text-xs font-medium capitalize transition-colors duration-150 ease-out',
                              active ? 'border-line-strong bg-panel text-ink' : 'border-transparent text-muted hover:text-ink',
                            )}
                          >
                            {pos}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Contact arrangement */}
                <div>
                  <div className="mb-1 text-[11px] font-medium text-muted">Contact details style</div>
                  <div className="grid grid-cols-3 gap-1 rounded-lg border border-line bg-subtle p-0.5" role="radiogroup" aria-label="Contact details style">
                    {(
                      [
                        { value: 'icon', label: 'Icons' },
                        { value: 'bullet', label: 'Bullets •' },
                        { value: 'bar', label: 'Bars |' },
                      ] as const
                    ).map((opt) => {
                      const active = design.header.detailsArrangement === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setDesign((d) => { d.header.detailsArrangement = opt.value; })}
                          className={cn(
                            'rounded-md border py-1.5 text-xs font-medium transition-colors duration-150 ease-out',
                            active ? 'border-line-strong bg-panel text-ink' : 'border-transparent text-muted hover:text-ink',
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Icon frame */}
                {design.header.detailsArrangement === 'icon' && (
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-medium text-muted">Contact icon frame</span>
                    <select
                      className={inputCls}
                      value={design.header.iconStyle}
                      onChange={(e) => setDesign((d) => { d.header.iconStyle = e.target.value as Design['header']['iconStyle']; })}
                    >
                      <option value="none">No frame (icon only)</option>
                      <option value="circleFilled">Circle — filled</option>
                      <option value="roundedFilled">Rounded square — filled</option>
                      <option value="squareFilled">Square — filled</option>
                      <option value="circleOutline">Circle — outline</option>
                      <option value="roundedOutline">Rounded square — outline</option>
                      <option value="squareOutline">Square — outline</option>
                    </select>
                  </label>
                )}

                {/* Visibility & Link tick straps */}
                <div className="space-y-0.5 rounded-lg border border-line bg-subtle/50 p-1.5">
                  <Checkbox
                    checked={design.header.advanced.showJobTitle}
                    onChange={(v) => setDesign((d) => { d.header.advanced.showJobTitle = v; })}
                    label="Show job title under name"
                    className="py-1.5 text-xs"
                  />
                  <Checkbox
                    checked={design.header.advanced.showLocation}
                    onChange={(v) => setDesign((d) => { d.header.advanced.showLocation = v; })}
                    label="Show location in contact details"
                    className="py-1.5 text-xs"
                  />
                  <Checkbox
                    checked={design.linkStyle.icon}
                    onChange={(v) => setDesign((d) => { d.linkStyle.icon = v; })}
                    label="Show link icons"
                    className="py-1.5 text-xs"
                  />
                  <Checkbox
                    checked={design.linkStyle.advanced.showLabel}
                    onChange={(v) => setDesign((d) => { d.linkStyle.advanced.showLabel = v; })}
                    label="Show link labels instead of full URLs"
                    className="py-1.5 text-xs"
                  />
                  <Checkbox
                    checked={design.linkStyle.underline}
                    onChange={(v) => setDesign((d) => { d.linkStyle.underline = v; })}
                    label="Underline links"
                    className="py-1.5 text-xs"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/* ========================================================================== */
/*                              Entry editors                                */
/* ========================================================================== */

function DateField({
  label,
  value,
  onChange,
  optional,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  optional?: boolean;
}) {
  const isFullDate = /^\d{4}-\d{2}-\d{2}$/.test(value.trim());
  const [mode, setMode] = useState<'month' | 'date'>(isFullDate ? 'date' : 'month');

  const displayValue = (() => {
    const v = value.trim();
    if (!v) return '';
    const full = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    if (full) {
      return mode === 'date' ? `${full[3]}/${full[2]}/${full[1]}` : `${full[2]}/${full[1]}`;
    }
    const mon = /^(\d{4})-(\d{2})$/.exec(v);
    if (mon) {
      return `${mon[2]}/${mon[1]}`;
    }
    return v;
  })();

  const handleText = (raw: string) => {
    const t = raw.trim();
    if (!t) {
      onChange('');
      return;
    }
    // Parse DD/MM/YYYY
    const dmy = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(t);
    if (dmy) {
      const dd = dmy[1].padStart(2, '0');
      const mm = dmy[2].padStart(2, '0');
      setMode('date');
      onChange(`${dmy[3]}-${mm}-${dd}`);
      return;
    }
    // Parse MM/YYYY
    const my = /^(\d{1,2})[./-](\d{4})$/.exec(t);
    if (my) {
      const mm = my[1].padStart(2, '0');
      setMode('month');
      onChange(`${my[2]}-${mm}`);
      return;
    }
    // Keep raw value while user is typing (e.g. "2024" or partial)
    onChange(raw);
  };

  const handlePicker = (picked: string) => {
    if (!picked) {
      onChange('');
      return;
    }
    if (mode === 'date') {
      onChange(picked); // YYYY-MM-DD
    } else {
      onChange(picked.slice(0, 7)); // YYYY-MM
    }
  };

  const switchMode = (next: 'month' | 'date') => {
    setMode(next);
    const v = value.trim();
    if (next === 'month' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
      onChange(v.slice(0, 7));
    } else if (next === 'date' && /^\d{4}-\d{2}$/.test(v)) {
      onChange(`${v}-01`);
    }
  };

  const pickerValue =
    mode === 'date'
      ? /^\d{4}-\d{2}-\d{2}$/.test(value.trim())
        ? value.trim()
        : ''
      : /^\d{4}-\d{2}/.test(value.trim())
        ? value.trim().slice(0, 7)
        : '';

  return (
    <div className="block">
      <div className="mb-1 flex items-center justify-between gap-1">
        <span className="truncate text-[10px] font-semibold uppercase tracking-wide text-muted">
          {label} {optional && <span className="font-normal normal-case text-tertiary">(optional)</span>}
        </span>
        <span className="inline-flex shrink-0 rounded border border-line bg-panel p-0.5" role="group" aria-label={`${label} format`}>
          <button
            type="button"
            onClick={() => switchMode('month')}
            className={cn(
              'rounded px-1.5 py-0.5 text-[9px] font-medium transition-colors duration-150 ease-out',
              mode === 'month' ? 'bg-hover text-ink' : 'text-tertiary hover:text-ink',
            )}
          >
            MM/YYYY
          </button>
          <button
            type="button"
            onClick={() => switchMode('date')}
            className={cn(
              'rounded px-1.5 py-0.5 text-[9px] font-medium transition-colors duration-150 ease-out',
              mode === 'date' ? 'bg-hover text-ink' : 'text-tertiary hover:text-ink',
            )}
          >
            DD/MM/YYYY
          </button>
        </span>
      </div>
      <div className="relative flex items-center">
        <input
          type="text"
          value={displayValue}
          onChange={(e) => handleText(e.target.value)}
          placeholder={mode === 'date' ? 'DD/MM/YYYY' : 'MM/YYYY'}
          aria-label={label}
          className={cn(inputCls, 'pr-9')}
        />
        <div
          className="absolute right-1 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors duration-150 ease-out hover:bg-hover hover:text-ink"
          title={mode === 'date' ? 'Pick full date' : 'Pick month and year'}
        >
          <Calendar className="h-3.5 w-3.5" />
          <input
            type={mode === 'date' ? 'date' : 'month'}
            value={pickerValue}
            onChange={(e) => handlePicker(e.target.value)}
            aria-label={`Open ${mode === 'date' ? 'date' : 'month'} picker for ${label}`}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </div>
      </div>
    </div>
  );
}

function DeleteEntryButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title="Remove entry"
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors duration-150 ease-out hover:bg-danger-bg hover:text-danger"
    >
      <Trash2 className="h-3.5 w-3.5" />
    </button>
  );
}

function FormattedTextarea({
  value,
  onChange,
  align = 'left',
  onAlignChange,
  rows = 3,
  placeholder,
  ariaLabel,
}: {
  value: string;
  onChange: (next: string) => void;
  align?: TextAlignMode;
  onAlignChange: (next: TextAlignMode) => void;
  rows?: number;
  placeholder?: string;
  ariaLabel: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const applyFormat = (openTag: string, closeTag: string, fallback: string) => {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const { nextValue, nextStart, nextEnd } = toggleMarkerSelection(
      value,
      start,
      end,
      openTag,
      closeTag,
      fallback,
    );
    onChange(nextValue);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(nextStart, nextEnd);
    });
  };

  const applyBullets = () => {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const { nextValue, nextStart, nextEnd } = toggleBulletSelection(value, start, end);
    onChange(nextValue);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(nextStart, nextEnd);
    });
  };

  const alignOptions: { value: TextAlignMode; label: string; icon: React.ReactNode }[] = [
    { value: 'left', label: 'Align left', icon: <AlignLeft className="h-3.5 w-3.5" /> },
    { value: 'center', label: 'Align center', icon: <AlignCenter className="h-3.5 w-3.5" /> },
    { value: 'right', label: 'Align right', icon: <AlignRight className="h-3.5 w-3.5" /> },
    { value: 'justify', label: 'Justify text', icon: <AlignJustify className="h-3.5 w-3.5" /> },
  ];

  const btnCls =
    'inline-flex h-7 w-7 items-center justify-center rounded-md border border-transparent text-muted transition-colors duration-150 ease-out hover:bg-hover hover:text-ink';

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-panel transition-colors duration-150 ease-out focus-within:border-ink">
      <div className="flex flex-wrap items-center justify-between gap-1 border-b border-line bg-subtle px-1.5 py-1">
        <div className="flex items-center gap-0.5" role="group" aria-label="Text formatting">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyFormat('**', '**', 'bold text')}
            title="Bold (**text**)"
            aria-label="Bold"
            className={btnCls}
          >
            <Bold className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyFormat('*', '*', 'italic text')}
            title="Italic (*text*)"
            aria-label="Italic"
            className={btnCls}
          >
            <Italic className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyFormat('<u>', '</u>', 'underlined text')}
            title="Underline (<u>text</u>)"
            aria-label="Underline"
            className={btnCls}
          >
            <Underline className="h-3.5 w-3.5" />
          </button>
          <span className="mx-0.5 h-4 w-px bg-line" aria-hidden="true" />
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={applyBullets}
            title="Bullet points"
            aria-label="Toggle bullet points"
            className={btnCls}
          >
            <List className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="flex items-center gap-0.5" role="radiogroup" aria-label="Text alignment">
          {alignOptions.map((opt) => {
            const active = align === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={opt.label}
                title={opt.label}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onAlignChange(opt.value)}
                className={cn(
                  'inline-flex h-7 w-7 items-center justify-center rounded-md border transition-colors duration-150 ease-out',
                  active
                    ? 'border-line-strong bg-panel text-ink'
                    : 'border-transparent text-muted hover:bg-hover hover:text-ink',
                )}
              >
                {opt.icon}
              </button>
            );
          })}
        </div>
      </div>
      <textarea
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        aria-label={ariaLabel}
        style={{ textAlign: align }}
        className="w-full resize-y border-0 bg-panel px-2.5 py-2 text-[13px] leading-relaxed text-ink placeholder:text-tertiary focus:outline-none"
      />
    </div>
  );
}

function EntryEditor({
  section,
  entry,
  index,
  onChange,
  onRemove,
}: {
  section: Section;
  entry: Entry;
  index: number;
  onChange: (patch: Partial<Entry>) => void;
  onRemove: () => void;
}) {
  const type = section.type;

  if (type === 'summary' || type === 'declaration') {
    return (
      <div className="relative">
        <FormattedTextarea
          value={entry.description}
          onChange={(description) => onChange({ description })}
          align={entry.descriptionAlign || 'left'}
          onAlignChange={(descriptionAlign) => onChange({ descriptionAlign })}
          rows={type === 'summary' ? 4 : 3}
          placeholder={type === 'summary' ? 'Write 2–4 sentences about your experience, strengths and goals…' : 'Add your declaration statement…'}
          ariaLabel={type === 'summary' ? 'Summary text' : 'Declaration text'}
        />
        {section.entries.length > 1 && (
          <div className="mt-1 flex justify-end">
            <DeleteEntryButton onClick={onRemove} label="Remove entry" />
          </div>
        )}
      </div>
    );
  }

  if (type === 'skills' || type === 'languages' || type === 'interests' || type === 'certificates') {
    const isCert = type === 'certificates';
    const hasLevel = type === 'skills' || type === 'languages';
    return (
      <div className="space-y-2 rounded-lg border border-line bg-subtle p-2.5">
        <div className="flex items-start gap-1.5">
          <input
            value={entry.title}
            onChange={(e) => onChange({ title: e.target.value })}
            placeholder={type === 'skills' ? 'Skill (e.g. Figma)' : type === 'languages' ? 'Language (e.g. Spanish)' : type === 'interests' ? 'Interest (e.g. Photography)' : 'Certificate name'}
            aria-label="Title"
            className={cn(inputCls, 'min-w-0 flex-1 font-medium')}
          />
          <DeleteEntryButton onClick={onRemove} label={`Remove ${entry.title || 'entry'}`} />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <input
            value={entry.subtitle}
            onChange={(e) => onChange({ subtitle: e.target.value })}
            placeholder={isCert ? 'Issuer (e.g. Coursera)' : hasLevel ? 'Level shown (e.g. Advanced)' : 'Details (optional)'}
            aria-label="Subtitle"
            className={cn(inputCls, 'min-w-[120px] flex-1')}
          />
          {hasLevel && (
            <label className="flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-muted" title="Level for the dots / bars display">
              Level
              <select
                value={entry.level ?? 3}
                onChange={(e) => onChange({ level: Number(e.target.value) })}
                aria-label="Level"
                className="h-[32px] rounded-lg border border-line bg-panel px-2 text-xs font-medium text-ink focus:border-ink focus:outline-none"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} / 5
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        {isCert && (
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            <DateField label="Issued" value={entry.startDate} onChange={(startDate) => onChange({ startDate })} optional />
            <DateField label="Expires" value={entry.endDate} onChange={(endDate) => onChange({ endDate })} optional />
          </div>
        )}
      </div>
    );
  }

  // Standard structured sections
  const ph = (() => {
    switch (type) {
      case 'experience':
        return { title: 'Job title (e.g. Product Designer)', subtitle: 'Company / Employer', desc: 'Describe what you did and the impact you had…' };
      case 'education':
        return { title: 'Degree / Programme', subtitle: 'School / University', desc: 'Focus areas, honours, activities…' };
      case 'projects':
        return { title: 'Project name', subtitle: 'Role or context (e.g. Personal project)', desc: 'What the project is, what you built and the outcome…' };
      case 'courses':
        return { title: 'Course name', subtitle: 'Provider', desc: 'What you learned…' };
      case 'awards':
        return { title: 'Award / honour', subtitle: 'Issuer', desc: 'What it was for…' };
      case 'organisations':
        return { title: 'Role', subtitle: 'Organisation', desc: 'What you contributed…' };
      case 'publications':
        return { title: 'Title', subtitle: 'Publisher / Journal', desc: 'Summary or citation…' };
      case 'references':
        return { title: 'Name', subtitle: 'Role & company', desc: 'Contact details or a short note…' };
      default:
        return { title: 'Title', subtitle: 'Subtitle', desc: 'Add a description…' };
    }
  })();

  if (type === 'projects') {
    return (
      <div className="space-y-2 rounded-lg border border-line bg-subtle p-2.5">
        <div className="flex items-start gap-1.5">
          <span className="mt-1.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line bg-panel text-[10px] font-semibold text-muted">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1 space-y-1.5">
            <label className="block">
              <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide text-muted">Project name</span>
              <input
                value={entry.title}
                onChange={(e) => onChange({ title: e.target.value })}
                placeholder="Project name"
                aria-label="Project name"
                className={cn(inputCls, 'font-semibold')}
              />
            </label>
            <label className="block">
              <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide text-muted">Role</span>
              <input
                value={entry.subtitle}
                onChange={(e) => onChange({ subtitle: e.target.value })}
                placeholder="e.g. Backend Developer, Team Lead, Personal project"
                aria-label="Role"
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide text-muted">Tech stack</span>
              <input
                value={entry.techStack || ''}
                onChange={(e) => onChange({ techStack: e.target.value })}
                placeholder="e.g. React, TypeScript, Node.js, PostgreSQL"
                aria-label="Tech stack"
                className={inputCls}
              />
            </label>
          </div>
          <DeleteEntryButton onClick={onRemove} label={`Remove ${entry.title || 'project'}`} />
        </div>

        <div className="grid grid-cols-1 gap-1.5 pl-7 sm:grid-cols-2">
          <DateField label="Start" value={entry.startDate} onChange={(startDate) => onChange({ startDate })} optional />
          <DateField label="End" value={entry.endDate} onChange={(endDate) => onChange({ endDate })} optional />
        </div>

        <div className="pl-7">
          <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide text-muted">Project description</span>
          <FormattedTextarea
            value={entry.description}
            onChange={(description) => onChange({ description })}
            align={entry.descriptionAlign || 'left'}
            onAlignChange={(descriptionAlign) => onChange({ descriptionAlign })}
            rows={3}
            placeholder="What the project is, what you built and the outcome…"
            ariaLabel="Project description"
          />
        </div>

        <div className="pl-7">
          <label className="block">
            <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide text-muted">
              Guide / Mentor <span className="font-normal normal-case text-tertiary">(optional)</span>
            </span>
            <input
              value={entry.mentor || ''}
              onChange={(e) => onChange({ mentor: e.target.value })}
              placeholder="e.g. Dr. R. Sharma, Faculty Guide"
              aria-label="Guide or Mentor"
              className={inputCls}
            />
          </label>
        </div>

        <div className="pl-7">
          <label className="block">
            <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide text-muted">
              Project link <span className="font-normal normal-case text-tertiary">(optional)</span>
            </span>
            <input
              value={entry.url || ''}
              onChange={(e) => onChange({ url: e.target.value })}
              placeholder="e.g. github.com/you/project"
              aria-label="Project link"
              className={inputCls}
            />
          </label>
        </div>
      </div>
    );
  }

  if (type === 'education') {
    return (
      <div className="space-y-2 rounded-lg border border-line bg-subtle p-2.5">
        <div className="flex items-start gap-1.5">
          <span className="mt-1.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line bg-panel text-[10px] font-semibold text-muted">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1 space-y-1.5">
            <label className="block">
              <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide text-muted">Degree / Qualification</span>
              <input
                value={entry.title}
                onChange={(e) => onChange({ title: e.target.value })}
                placeholder="e.g. B.Tech IT, HSC, SSLC"
                aria-label="Degree or qualification"
                className={cn(inputCls, 'font-semibold')}
              />
            </label>
            <label className="block">
              <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide text-muted">School / College / University</span>
              <input
                value={entry.subtitle}
                onChange={(e) => onChange({ subtitle: e.target.value })}
                placeholder="e.g. National Engineering College"
                aria-label="School, college, or university"
                className={inputCls}
              />
            </label>
          </div>
          <DeleteEntryButton onClick={onRemove} label={`Remove ${entry.title || 'education'}`} />
        </div>

        <div className="grid grid-cols-1 gap-1.5 pl-7 sm:grid-cols-2">
          <DateField label="Start" value={entry.startDate} onChange={(startDate) => onChange({ startDate })} optional />
          <DateField label="End" value={entry.endDate} onChange={(endDate) => onChange({ endDate })} optional />
        </div>

        <div className="grid grid-cols-1 gap-1.5 pl-7 sm:grid-cols-2">
          <label className="block">
            <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide text-muted">
              Grade / CGPA / % <span className="font-normal normal-case text-tertiary">(optional)</span>
            </span>
            <input
              value={entry.score || ''}
              onChange={(e) => onChange({ score: e.target.value })}
              placeholder="e.g. 8.55 CGPA or 87.3%"
              aria-label="Grade, CGPA, or percentage"
              className={inputCls}
            />
          </label>
          <label className="block">
            <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide text-muted">
              Location <span className="font-normal normal-case text-tertiary">(optional)</span>
            </span>
            <input
              value={entry.location}
              onChange={(e) => onChange({ location: e.target.value })}
              placeholder="e.g. City, State"
              aria-label="Location"
              className={inputCls}
            />
          </label>
        </div>

        <div className="pl-7">
          <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide text-muted">
            Details / Coursework <span className="font-normal normal-case text-tertiary">(optional)</span>
          </span>
          <FormattedTextarea
            value={entry.description}
            onChange={(description) => onChange({ description })}
            align={entry.descriptionAlign || 'left'}
            onAlignChange={(descriptionAlign) => onChange({ descriptionAlign })}
            rows={3}
            placeholder="Focus areas, honours, relevant coursework…"
            ariaLabel="Education details"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-lg border border-line bg-subtle p-2.5">
      <div className="flex items-start gap-1.5">
        <span className="mt-1.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line bg-panel text-[10px] font-semibold text-muted">
          {index + 1}
        </span>
        <div className="min-w-0 flex-1 space-y-1.5">
          <input
            value={entry.title}
            onChange={(e) => onChange({ title: e.target.value })}
            placeholder={ph.title}
            aria-label="Title"
            className={cn(inputCls, 'font-semibold')}
          />
          <input
            value={entry.subtitle}
            onChange={(e) => onChange({ subtitle: e.target.value })}
            placeholder={ph.subtitle}
            aria-label="Subtitle"
            className={inputCls}
          />
        </div>
        <DeleteEntryButton onClick={onRemove} label={`Remove ${entry.title || 'entry'}`} />
      </div>

      <div className="grid grid-cols-1 gap-1.5 pl-7 sm:grid-cols-2">
        <DateField label="Start" value={entry.startDate} onChange={(startDate) => onChange({ startDate })} optional />
        <DateField label="End" value={entry.endDate} onChange={(endDate) => onChange({ endDate })} optional />
      </div>

      <div className="pl-7">
        <input
          value={entry.location}
          onChange={(e) => onChange({ location: e.target.value })}
          placeholder="Location (e.g. Remote, San Francisco, CA)"
          aria-label="Location"
          className={inputCls}
        />
      </div>

      <div className="pl-7">
        <FormattedTextarea
          value={entry.description}
          onChange={(description) => onChange({ description })}
          align={entry.descriptionAlign || 'left'}
          onAlignChange={(descriptionAlign) => onChange({ descriptionAlign })}
          rows={3}
          placeholder={ph.desc}
          ariaLabel="Description"
        />
      </div>

      {type === 'publications' && (
        <div className="pl-7">
          <input
            value={entry.url || ''}
            onChange={(e) => onChange({ url: e.target.value })}
            placeholder="Link (optional) — e.g. github.com/you/project"
            aria-label="Link"
            className={inputCls}
          />
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/*                              Section card                                  */
/* ========================================================================== */

function SectionCard({
  section,
  update,
  onDelete,
  open,
  onToggle,
  isPending,
  lockedOut,
  onConfirmPending,
  onCancelPending,
}: {
  section: Section;
  update: (fn: (d: Resume) => void) => void;
  onDelete: (s: Section) => void;
  open: boolean;
  onToggle: () => void;
  isPending?: boolean;
  lockedOut?: boolean;
  onConfirmPending?: () => void;
  onCancelPending?: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
    disabled: isPending || lockedOut,
  });
  const [editing, setEditing] = useState(false);
  const [iconOpen, setIconOpen] = useState(false);

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 30 : undefined,
    position: 'relative',
  };

  const patchEntry = (entryId: string, patch: Partial<Entry>) =>
    update((d) => {
      const s = d.content.sections.find((x) => x.id === section.id);
      const e = s?.entries.find((x) => x.id === entryId);
      if (e) Object.assign(e, patch);
    });

  const onAddEntry = () =>
    update((d) => {
      addEntry(d, section.id);
    });

  const onRemoveEntry = (entryId: string) =>
    update((d) => {
      removeEntry(d, section.id, entryId);
    });

  const toggleVisible = () =>
    update((d) => {
      const s = d.content.sections.find((x) => x.id === section.id);
      if (s) s.visible = !s.visible;
    });

  const addLabel = (() => {
    switch (section.type) {
      case 'experience':
        return 'Add position';
      case 'education':
        return 'Add education';
      case 'skills':
        return 'Add skill';
      case 'languages':
        return 'Add language';
      case 'certificates':
        return 'Add certificate';
      case 'interests':
        return 'Add interest';
      case 'projects':
        return 'Add project';
      default:
        return 'Add entry';
    }
  })();

  const iconOptions = useMemo(() => SECTION_ICON_OPTIONS, []);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group rounded-xl border bg-panel transition-colors duration-150 ease-out',
        isPending
          ? 'border-ink'
          : isDragging
            ? 'border-ink'
            : section.visible
              ? 'border-line'
              : 'border-line bg-subtle',
        lockedOut && 'opacity-55',
      )}
    >
      {/* Header row with crisp tick strap for section visibility */}
      <div
        className={cn(
          'flex items-center gap-1.5 rounded-t-xl px-2.5 py-2.5 transition-colors duration-150 ease-out',
          section.visible ? 'hover:bg-hover/60' : 'bg-subtle',
        )}
      >
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Drag to reorder ${section.title}`}
          className="flex h-8 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-tertiary transition-colors duration-150 ease-out hover:bg-hover hover:text-ink active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <button
          type="button"
          role="checkbox"
          aria-checked={section.visible}
          aria-label={section.visible ? `Hide ${section.title}` : `Show ${section.title}`}
          title={section.visible ? 'Visible on resume (click to hide)' : 'Hidden from resume (click to show)'}
          onClick={toggleVisible}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors duration-150 ease-out hover:bg-hover"
        >
          <TickBox checked={section.visible} />
        </button>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-0.5 py-0.5 text-left transition-colors duration-150 ease-out hover:bg-hover/60"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-subtle text-ink">
            <SectionIcon name={section.icon} className="h-3.5 w-3.5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-1.5">
              <h3 className={cn('truncate text-[13.5px] font-semibold', section.visible ? 'text-ink' : 'text-muted line-through')}>
                {section.title || 'Untitled section'}
              </h3>
              {section.visible && isSectionEmpty(section) && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded border border-warning-border bg-warning-bg px-1.5 py-0.5 text-[10px] font-medium text-warning">
                  <AlertTriangle className="h-2.5 w-2.5" /> Empty
                </span>
              )}
            </span>
            <p className="text-[11px] text-muted">
              {section.entries.length} {section.entries.length === 1 ? 'entry' : 'entries'}
              {!section.visible ? ' · hidden' : ''}
            </p>
          </span>
        </button>
        <div className="flex shrink-0 items-center gap-0.5">
          {open && (
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              aria-label={`Edit heading for ${section.title}`}
              aria-expanded={editing}
              className={cn(
                'inline-flex h-8 items-center gap-1 rounded-md border px-2 text-xs font-medium transition-colors duration-150 ease-out',
                editing
                  ? 'border-btn-primary bg-btn-primary text-btn-primary-text'
                  : 'border-transparent text-muted hover:border-line hover:bg-hover hover:text-ink',
              )}
            >
              {editing ? <Check className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{editing ? 'Done' : 'Edit'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onDelete(section)}
            aria-label={`Delete ${section.title}`}
            title="Delete section"
            className="flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors duration-150 ease-out hover:bg-danger-bg hover:text-danger"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggle}
            aria-label={open ? `Collapse ${section.title}` : `Expand ${section.title}`}
            aria-expanded={open}
            title={open ? 'Collapse section' : 'Expand section'}
            className="flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors duration-150 ease-out hover:bg-hover hover:text-ink"
          >
            <ChevronDown className={cn('h-4 w-4 transition-transform duration-150 ease-out', open && 'rotate-180')} />
          </button>
        </div>
      </div>

      {/* Edit heading */}
      {open && editing && (
        <div className="mx-3 mb-3 rounded-lg border border-line bg-subtle p-3">
          <div className="flex flex-wrap items-end gap-2">
            <div className="relative w-[144px] shrink-0">
              <span className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted">Icon</span>
              <button
                type="button"
                onClick={() => setIconOpen((o) => !o)}
                aria-haspopup="listbox"
                aria-expanded={iconOpen}
                className="flex h-[34px] w-full items-center justify-between gap-2 rounded-lg border border-line bg-panel px-2.5 text-[13px] text-ink transition-colors duration-150 ease-out hover:border-line-strong focus:border-ink focus:outline-none"
              >
                <span className="flex items-center gap-2">
                  <SectionIcon name={section.icon} className="h-4 w-4 text-ink" />
                  <span className="truncate">{section.icon}</span>
                </span>
                <ChevronDown className={cn('h-3.5 w-3.5 text-muted transition-transform duration-150 ease-out', iconOpen && 'rotate-180')} />
              </button>
              {iconOpen && (
                <div
                  role="listbox"
                  aria-label="Section icon"
                  className="absolute left-0 top-full z-30 mt-1 grid max-h-56 w-[240px] grid-cols-5 gap-1 overflow-y-auto rounded-lg border border-line bg-panel p-1.5"
                >
                  {iconOptions.map((name) => (
                    <button
                      key={name}
                      type="button"
                      role="option"
                      aria-selected={name === section.icon}
                      aria-label={name}
                      title={name}
                      onClick={() => {
                        update((d) => {
                          const s = d.content.sections.find((x) => x.id === section.id);
                          if (s) s.icon = name;
                        });
                        setIconOpen(false);
                      }}
                      className={cn(
                        'flex h-9 items-center justify-center rounded-md border transition-colors duration-150 ease-out',
                        name === section.icon
                          ? 'border-btn-primary bg-btn-primary text-btn-primary-text'
                          : 'border-transparent text-muted hover:bg-hover hover:text-ink',
                      )}
                    >
                      <SectionIcon name={name} className="h-4 w-4" />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <label className="min-w-[160px] flex-1">
              <span className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-muted">Heading</span>
              <input
                value={section.title}
                onChange={(e) =>
                  update((d) => {
                    applySectionTitle(d, section.id, e.target.value);
                  })
                }
                placeholder="Section heading"
                className={cn(inputCls, 'h-[34px]')}
                autoFocus
              />
            </label>
            <button type="button" className="btn-primary btn-sm h-[34px] shrink-0" onClick={() => { setEditing(false); setIconOpen(false); }}>
              Done
            </button>
          </div>
          {section.type === 'custom' && <p className="mt-2 text-[11px] text-muted">Custom sections can use any heading and icon.</p>}
        </div>
      )}

      {/* Entries */}
      {(open || isPending) && (
      <div className={cn('space-y-2 border-t border-line px-3 py-3', !section.visible && !isPending && 'opacity-55')}>
        {isPending && (
          <div className="rounded-lg border border-line-strong bg-subtle px-3 py-2 text-xs text-ink">
            Finish adding your details and click <span className="font-semibold">Done</span> to add this section to your resume, or <span className="font-semibold">Cancel section</span> to discard it.
          </div>
        )}
        {section.visible && isSectionEmpty(section) && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-warning-border bg-warning-bg px-3 py-2 text-xs text-warning">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              This section has no content yet. Add details below, untick it to hide from your resume, or delete it.
            </span>
          </div>
        )}
        {section.entries.length === 0 && (
          <p className="rounded-lg border border-dashed border-line-strong px-3 py-3 text-center text-xs text-muted">
            No entries yet. Add your first one below.
          </p>
        )}
        {section.entries.map((entry, i) => (
          <EntryEditor
            key={entry.id}
            section={section}
            entry={entry}
            index={i}
            onChange={(patch) => patchEntry(entry.id, patch)}
            onRemove={() => onRemoveEntry(entry.id)}
          />
        ))}
        <button
          type="button"
          onClick={onAddEntry}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-line-strong bg-panel px-3 py-2 text-xs font-medium text-ink transition-colors duration-150 ease-out hover:border-ink hover:bg-hover"
        >
          <Plus className="h-3.5 w-3.5" /> {addLabel}
        </button>

        {isPending && (
          <div className="flex items-center justify-end gap-2 border-t border-line pt-3">
            <button type="button" className="btn-secondary btn-sm" onClick={onCancelPending}>
              Cancel section
            </button>
            <button type="button" className="btn-primary btn-sm" onClick={onConfirmPending}>
              <Check className="h-3.5 w-3.5" /> Done
            </button>
          </div>
        )}
      </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/*                            Add content modal                               */
/* ========================================================================== */

export function AddContentModal({
  open,
  onClose,
  resume,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  resume: Resume;
  onAdd: (type: SectionType, customTitle?: string) => void;
}) {
  const [customTitle, setCustomTitle] = useState('');
  const existing = useMemo(() => new Map(resume.content.sections.map((s) => [s.type, s])), [resume.content.sections]);
  const customCount = resume.content.sections.filter((s) => s.type === 'custom').length;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add content"
      subtitle="Choose a section to add to your resume. Everything is free and unlimited."
      maxWidth="max-w-2xl"
      bodyClassName="pb-7"
    >
      <div className="grid gap-2 sm:grid-cols-2">
        {SECTION_CATALOG.map((item) => {
          const added = item.type !== 'custom' && existing.has(item.type);
          const isCustom = item.type === 'custom';
          return (
            <div
              key={item.type}
              className={cn(
                'rounded-xl border p-3 transition-colors duration-150 ease-out',
                added
                  ? 'border-line bg-subtle'
                  : 'border-line bg-panel hover:border-line-strong hover:bg-hover/40',
                isCustom && 'sm:col-span-2',
              )}
            >
              <div className="flex items-start gap-3">
                <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line', added ? 'bg-subtle text-muted' : 'bg-panel text-ink')}>
                  <SectionIcon name={item.icon} className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-ink">
                      {item.label}
                      {isCustom && customCount > 0 ? <span className="ml-1.5 text-xs font-normal text-muted">({customCount} added)</span> : null}
                    </h4>
                    {added ? (
                      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-success-border bg-success-bg px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-success">
                        <TickBox checked size="sm" /> Added
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (isCustom) {
                            onAdd('custom', customTitle.trim() || undefined);
                            setCustomTitle('');
                          } else {
                            onAdd(item.type);
                          }
                          onClose();
                        }}
                        className="btn-primary btn-sm shrink-0"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{item.description}</p>
                  {isCustom && !added && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <label className="min-w-[180px] flex-1">
                        <span className="sr-only">Custom section name</span>
                        <input
                          value={customTitle}
                          onChange={(e) => setCustomTitle(e.target.value)}
                          placeholder="Custom section name (optional) — e.g. Volunteering"
                          className={inputCls}
                        />
                      </label>
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => {
                          onAdd('custom', customTitle.trim() || undefined);
                          setCustomTitle('');
                          onClose();
                        }}
                      >
                        <Plus className="h-3.5 w-3.5" /> Add custom section
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

/* ========================================================================== */
/*                                Content tab                                 */
/* ========================================================================== */

export function ContentTab({
  resume,
  onPreview,
  onSwitchToCustomize,
}: {
  resume: Resume;
  onPreview: () => void;
  onDownload: () => void;
  onSwitchToCustomize: () => void;
}) {
  const updateCurrent = useResumeStore((s) => s.updateCurrent);
  const [addOpen, setAddOpen] = useState(false);
  const [deleting, setDeleting] = useState<Section | null>(null);
  const [personalOpen, setPersonalOpen] = useState(true);
  const [openSections, setOpenSections] = useState<Set<string>>(() => new Set());
  const [pendingSectionId, setPendingSectionId] = useState<string | null>(null);

  const activePending = pendingSectionId && resume.content.sections.some((s) => s.id === pendingSectionId)
    ? pendingSectionId
    : null;

  const blockPending = () => {
    toast('Click Done or Cancel section on the active section first.', 'error');
  };

  const toggleSection = (id: string) => {
    if (activePending && id !== activePending) {
      blockPending();
      return;
    }
    if (activePending && id === activePending) {
      blockPending();
      return;
    }
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // Display order follows the heading layout (section tokens in design.sectionOrder).
  const orderedSections = useMemo(() => {
    const map = new Map(resume.content.sections.map((s) => [s.id, s]));
    const out: Section[] = [];
    for (const token of resume.design.sectionOrder) {
      const s = map.get(token);
      if (s) {
        out.push(s);
        map.delete(token);
      }
    }
    for (const s of map.values()) out.push(s);
    return out;
  }, [resume.content.sections, resume.design.sectionOrder]);

  const update = (fn: (d: Resume) => void) => updateCurrent(fn);

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const ids = orderedSections.map((s) => s.id);
    const oldIndex = ids.indexOf(String(active.id));
    const newIndex = ids.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    const next = arrayMove(ids, oldIndex, newIndex);
    updateCurrent((d) => reorderSections(d, next));
  };

  const onAdd = (type: SectionType, customTitle?: string) => {
    if (activePending) {
      blockPending();
      return;
    }
    let newId = '';
    updateCurrent((d) => {
      const created = addSection(d, type, customTitle);
      newId = created.id;
    });
    if (newId) {
      setPersonalOpen(false);
      setOpenSections(new Set([newId]));
      setPendingSectionId(newId);
    }
    const label = type === 'custom' ? customTitle || catalogItem('custom').defaultTitle : catalogItem(type).label;
    toast(`${label} added — fill it in and click Done (or Cancel section).`, 'info');
  };

  const confirmPending = (section: Section) => {
    if (isSectionEmpty(section)) {
      toast('Add at least one entry with content before clicking Done, or click Cancel section.', 'error');
      return;
    }
    setPendingSectionId(null);
    setOpenSections((prev) => {
      const next = new Set(prev);
      next.delete(section.id);
      return next;
    });
    toast(`"${section.title || 'Section'}" saved to your resume.`, 'success');
  };

  const cancelPending = (section: Section) => {
    const id = section.id;
    const title = section.title;
    setPendingSectionId(null);
    setOpenSections((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    updateCurrent((d) => {
      d.content.sections = d.content.sections.filter((s) => s.id !== id);
      d.design.sectionOrder = d.design.sectionOrder.filter((t) => t !== id);
      d.content.sections.forEach((s, i) => (s.order = i));
    });
    toast(`"${title || 'Section'}" cancelled.`, 'info');
  };

  const confirmDelete = () => {
    if (!deleting) return;
    const title = deleting.title;
    const id = deleting.id;
    setDeleting(null);
    if (pendingSectionId === id) setPendingSectionId(null);
    updateCurrent((d) => {
      d.content.sections = d.content.sections.filter((s) => s.id !== id);
      d.design.sectionOrder = d.design.sectionOrder.filter((t) => t !== id);
      d.content.sections.forEach((s, i) => (s.order = i));
    });
    toast(`"${title || 'Section'}" removed.`, 'info');
  };

  const allExpanded = personalOpen && orderedSections.every((s) => openSections.has(s.id));
  const toggleAll = () => {
    if (activePending) {
      blockPending();
      return;
    }
    if (allExpanded) {
      setPersonalOpen(false);
      setOpenSections(new Set());
    } else {
      setPersonalOpen(true);
      setOpenSections(new Set(orderedSections.map((s) => s.id)));
    }
  };

  const emptySections = useMemo(
    () => orderedSections.filter((s) => s.visible && isSectionEmpty(s)),
    [orderedSections],
  );
  const incompleteLinks = useMemo(
    () => resume.content.links.filter((l) => getLinkIssue(l) !== null),
    [resume.content.links],
  );
  const totalWarnings = emptySections.length + incompleteLinks.length;

  return (
    <div className="pb-0">
      <div className="px-4 pb-1 pt-5 sm:px-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-ink">Content</h1>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">Expand any section to edit — changes appear live.</p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={toggleAll}
              className="rounded-md border border-line bg-panel px-2.5 py-1.5 text-xs font-medium text-muted transition-colors duration-150 ease-out hover:border-line-strong hover:bg-hover hover:text-ink"
            >
              {allExpanded ? 'Collapse all' : 'Expand all'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (activePending) blockPending();
                else onSwitchToCustomize();
              }}
              className="hidden shrink-0 rounded-md border border-line bg-panel px-2.5 py-1.5 text-xs font-medium text-ink transition-colors duration-150 ease-out hover:bg-hover sm:inline-flex"
            >
              Customize →
            </button>
          </div>
        </div>

        {/* Content verification summary */}
        {totalWarnings > 0 && (
          <div
            role="status"
            className="mb-3 rounded-xl border border-warning-border bg-warning-bg px-3.5 py-2.5 text-xs text-warning"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {totalWarnings} {totalWarnings === 1 ? 'item needs' : 'items need'} content
                </p>
                <p className="mt-0.5 leading-relaxed">
                  {[
                    incompleteLinks.length > 0
                      ? `${incompleteLinks.length} incomplete ${incompleteLinks.length === 1 ? 'link' : 'links'} in Personal Details`
                      : null,
                    emptySections.length > 0
                      ? `Empty ${emptySections.length === 1 ? 'section' : 'sections'}: ${emptySections.map((s) => s.title || 'Untitled').join(', ')}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-2.5 px-4 pb-6 sm:px-5">
        <div className={cn(activePending && 'opacity-55')}>
          <PersonalDetailsCard
            resume={resume}
            update={update}
            open={personalOpen}
            onToggle={() => {
              if (activePending) blockPending();
              else setPersonalOpen((v) => !v);
            }}
          />
        </div>

        {orderedSections.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line-strong bg-panel px-5 py-9 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-subtle text-ink">
              <Plus className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-ink">Your resume is a blank canvas</h3>
            <p className="mx-auto mt-1.5 max-w-xs text-xs leading-relaxed text-muted">
              Add a summary, experience, education, skills and more. Reorder and restyle every section.
            </p>
            <button type="button" className="btn-primary mt-4" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" /> Add content
            </button>
          </div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={orderedSections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-2.5">
                {orderedSections.map((section) => (
                  <SectionCard
                    key={section.id}
                    section={section}
                    update={update}
                    onDelete={setDeleting}
                    open={openSections.has(section.id)}
                    onToggle={() => toggleSection(section.id)}
                    isPending={activePending === section.id}
                    lockedOut={Boolean(activePending && activePending !== section.id)}
                    onConfirmPending={() => confirmPending(section)}
                    onCancelPending={() => cancelPending(section)}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}

        {orderedSections.length > 0 && (
          <button
            type="button"
            disabled={Boolean(activePending)}
            onClick={() => {
              if (activePending) blockPending();
              else setAddOpen(true);
            }}
            title={activePending ? 'Click Done or Cancel section first' : undefined}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong bg-panel px-4 py-3 text-sm font-medium text-ink transition-colors duration-150 ease-out hover:border-ink hover:bg-hover disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-line-strong disabled:hover:bg-panel"
          >
            <Plus className="h-4 w-4" /> Add another section
          </button>
        )}
      </div>

      {/* Sticky bottom action bar */}
      <div className="sticky bottom-0 z-20 flex items-center gap-2.5 border-t border-line bg-panel px-4 py-3 sm:px-5">
        <button type="button" className="btn-secondary flex-1" onClick={onPreview}>
          <Eye className="h-4 w-4" /> Preview
        </button>
        <button
          type="button"
          className="btn-primary flex-1"
          disabled={Boolean(activePending)}
          title={activePending ? 'Click Done or Cancel section first' : undefined}
          onClick={() => {
            if (activePending) blockPending();
            else setAddOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Add Content
        </button>
      </div>

      <AddContentModal open={addOpen} onClose={() => setAddOpen(false)} resume={resume} onAdd={onAdd} />

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete this section?"
        maxWidth="max-w-md"
        icon={
          <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-danger-border bg-danger-bg text-danger">
            <Trash2 className="h-4 w-4" />
          </span>
        }
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setDeleting(null)}>
              Cancel
            </button>
            <button type="button" className="btn-danger" onClick={confirmDelete}>
              Delete section
            </button>
          </div>
        }
      >
        <p className="text-sm leading-relaxed text-muted">
          <span className="font-semibold text-ink">{deleting?.title}</span> and its {deleting?.entries.length ?? 0}{' '}
          {deleting?.entries.length === 1 ? 'entry' : 'entries'} will be removed from your resume.
        </p>
      </Modal>
    </div>
  );
}
