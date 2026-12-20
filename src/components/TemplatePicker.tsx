import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, FilePlus2, FileUp, LayoutTemplate, Plus } from 'lucide-react';
import type { Design, ResumeTemplate, TemplateCategory } from '../types';
import { getPalette } from '../lib/renderModel';
import { TEMPLATES, TEMPLATE_CATEGORIES } from '../lib/templates';
import { cn, hexToRgba } from '../lib/utils';
import { useResumeStore } from '../store/resumeStore';
import { toast } from '../store/uiStore';
import { Modal, Spinner } from './ui';

/* ========================================================================== */
/*                        Lightweight SVG template mock                       */
/* ========================================================================== */

export function TemplateMini({ design, className }: { design: Design; className?: string }) {
  const W = 180;
  const H = 255;
  const palette = getPalette(design);
  const pad = 13;
  const innerW = W - pad * 2;
  const accent = palette.accent;
  const textAlpha = palette.isImage ? 0.55 : 0.24;
  const line = hexToRgba(palette.text, textAlpha);
  const strong = hexToRgba(palette.text, palette.isImage ? 0.8 : 0.55);
  const subtle = hexToRgba(palette.text, 0.4);
  const headingColor = design.colors.apply.headings ? accent : palette.text;
  const lineColor = design.colors.apply.headingLine ? accent : hexToRgba(palette.text, 0.25);

  const headerTop = design.headerPosition === 'top' || design.columns === 'mix';
  const headerLeft = design.headerPosition !== 'right';
  const colW = innerW * (Math.min(78, Math.max(22, design.columnWidthLeft)) / 100);
  const gap = 8;
  const sectionWidthRight = innerW - colW - gap;
  const centered = design.header.textAlign === 'center';
  const photo = design.photo;
  const photoSize = ['9', '11', '14', '17', '20'][['xs', 's', 'm', 'l', 'xl'].indexOf(photo.size)] ? [9, 11, 14, 17, 20][['xs', 's', 'm', 'l', 'xl'].indexOf(photo.size)] : 14;

  // Build "sections" with tiny style hints
  const skillsStyle = design.sectionOptions.skills.display;
  const rightTitle = design.sectionOptions.experience.order === 'employerTitle' ? 'right' : 'right';

  const drawSection = (x: number, y: number, w: number, idx: number, kind: 'skills' | 'exp' | 'plain' | 'bubble') => {
    const els: React.ReactNode[] = [];
    // Heading
    const hy = y;
    const hw = w * (idx % 2 === 0 ? 0.46 : 0.36);
    let hx = x;
    if (design.headings.icons === 'filled') {
      els.push(<circle key={`hi${idx}`} cx={x + 3.5} cy={hy + 2.5} r={3.5} fill={headingColor} />);
      hx = x + 10;
    } else if (design.headings.icons === 'outline') {
      els.push(<circle key={`hi${idx}`} cx={x + 3.5} cy={hy + 2.5} r={3} fill="none" stroke={headingColor} strokeWidth="1" />);
      hx = x + 10;
    }
    els.push(<rect key={`h${idx}`} x={hx} y={hy} width={Math.max(12, hw - (hx - x))} height={4.6} rx={1.5} fill={headingColor} />);
    let lineY = hy + 8;
    if (design.headings.style === 'underline') {
      els.push(<rect key={`ul${idx}`} x={x} y={hy + 6.4} width={w} height={1} fill={lineColor} />);
      lineY = hy + 10.5;
    } else if (design.headings.style === 'bar') {
      els.push(<rect key={`br${idx}`} x={x} y={hy - 1} width={1.8} height={7.5} rx={0.8} fill={lineColor} />);
    } else if (design.headings.style === 'shortLine') {
      els.push(<rect key={`sl${idx}`} x={hx + Math.max(12, hw - (hx - x)) + 4} y={hy + 1.8} width={12} height={1.2} rx={0.6} fill={lineColor} />);
      lineY = hy + 8;
    } else if (design.headings.style === 'dots') {
      els.push(<circle key={`d1${idx}`} cx={hx + Math.max(12, hw - (hx - x)) + 5} cy={hy + 2.3} r={1.1} fill={lineColor} />);
      els.push(<circle key={`d2${idx}`} cx={hx + Math.max(12, hw - (hx - x)) + 9} cy={hy + 2.3} r={1.1} fill={lineColor} />);
    }

    if (kind === 'bubble') {
      const chips = [0.42, 0.3, 0.5, 0.36, 0.28, 0.44];
      let cx = x;
      let cy = lineY + 1;
      chips.forEach((c, i) => {
        const cw = w * c;
        if (cx + cw > x + w + 0.5) {
          cx = x;
          cy += 8.5;
        }
        els.push(
          <rect
            key={`c${idx}-${i}`}
            x={cx}
            y={cy}
            width={cw}
            height={6}
            rx={3}
            fill={design.colors.apply.bars ? hexToRgba(accent, 0.16) : line}
            stroke={design.colors.apply.bars ? hexToRgba(accent, 0.32) : 'none'}
            strokeWidth="0.5"
          />,
        );
        cx += cw + 3;
      });
      return { els, height: cy - y + 10 };
    }

    if (kind === 'skills') {
      if (skillsStyle === 'compact') {
        els.push(<rect key={`cmp${idx}`} x={x} y={lineY + 1} width={w * 0.94} height={2.4} rx={1.2} fill={line} />);
        els.push(<rect key={`cmp2${idx}`} x={x} y={lineY + 6} width={w * 0.72} height={2.4} rx={1.2} fill={line} />);
        return { els, height: 16 };
      }
      if (skillsStyle === 'bubble') {
        const chips = [0.4, 0.3, 0.36, 0.28, 0.34, 0.3];
        let cx = x;
        let cy = lineY + 1;
        chips.forEach((c, i) => {
          const cw = w * c;
          if (cx + cw > x + w + 0.5) {
            cx = x;
            cy += 8.5;
          }
          els.push(
            <rect
              key={`sc${idx}-${i}`}
              x={cx}
              y={cy}
              width={cw}
              height={6}
              rx={3}
              fill={design.colors.apply.bars ? hexToRgba(accent, 0.16) : line}
              stroke={design.colors.apply.bars ? hexToRgba(accent, 0.34) : 'none'}
              strokeWidth="0.45"
            />,
          );
          cx += cw + 3;
        });
        return { els, height: cy - y + 10 };
      }
      const rows = skillsStyle === 'grid' ? 4 : 5;
      const cols = skillsStyle === 'grid' ? 2 : 1;
      const colW2 = cols === 2 ? (w - 6) / 2 : w;
      for (let i = 0; i < rows; i += 1) {
        const r = Math.floor(i / cols);
        const c = i % cols;
        const rx = x + c * (colW2 + 6);
        const ry = lineY + 1 + r * 8.5;
        if (design.sectionOptions.skills.startBullets) {
          els.push(<circle key={`sb${idx}-${i}`} cx={rx + 1.8} cy={ry + 2} r={1.3} fill={design.colors.apply.bars ? accent : strong} />);
        }
        const bx = rx + (design.sectionOptions.skills.startBullets ? 5 : 0);
        els.push(<rect key={`st${idx}-${i}`} x={bx} y={ry + 0.5} width={colW2 * (0.46 + ((i * 13) % 20) / 100)} height={2.6} rx={1.3} fill={strong} />);
        if (skillsStyle === 'level') {
          const dots = 4 + (i % 2);
          for (let d = 0; d < 5; d += 1) {
            els.push(<circle key={`sd${idx}-${i}-${d}`} cx={x + w - 18 + d * 4.2} cy={ry + 1.8} r={1.35} fill={d < dots ? (design.colors.apply.bars ? accent : strong) : line} />);
          }
        } else {
          els.push(<rect key={`ss${idx}-${i}`} x={bx + colW2 * 0.58} y={ry + 0.8} width={colW2 * 0.3} height={2.2} rx={1.1} fill={line} />);
        }
      }
      const used = Math.ceil(rows / cols);
      return { els, height: 5 + used * 8.5 };
    }

    // Experience / plain paragraph blocks
    const rows = kind === 'exp' ? 3 : 2;
    for (let i = 0; i < rows; i += 1) {
      if (kind === 'exp' && i % 2 === 0) {
        els.push(<rect key={`et${idx}-${i}`} x={x} y={lineY + 1 + i * 8} width={w * (0.5 + ((idx + i) % 3) * 0.06)} height={2.8} rx={1.3} fill={strong} />);
        els.push(<rect key={`ed${idx}-${i}`} x={x + w - 15} y={lineY + 1.5 + i * 8} width={15} height={1.8} rx={0.9} fill={subtle} />);
      } else {
        els.push(<rect key={`el${idx}-${i}`} x={x} y={lineY + 1 + i * 8 + (kind === 'exp' ? 0 : 0)} width={w * (0.94 - (i % 3) * 0.12)} height={2.4} rx={1.2} fill={line} />);
      }
    }
    void rightTitle;
    return { els, height: 5 + rows * 8 };
  };

  const renderColumn = (x: number, startY: number, w: number, kinds: ('skills' | 'exp' | 'plain' | 'bubble')[]) => {
    const nodes: React.ReactNode[] = [];
    let y = startY;
    kinds.forEach((k, i) => {
      const drawn = drawSection(x, y, w, i + (x > 80 ? 3 : 0), k);
      nodes.push(<g key={`sec-${x}-${i}`}>{drawn.els}</g>);
      y += drawn.height + 7.5;
      if (y > H - 22) return;
    });
    return nodes;
  };

  const headerEls: React.ReactNode[] = [];
  let headerBottom = pad + 6;
  const cx = W / 2;
  const nameY = pad + 1;
  const photoW = photo.shape === 'portrait' || photo.shape === 'portraitRounded' ? photoSize * 0.82 : photoSize;

  const nameWidth = innerW * 0.56;
  const nameX = centered ? cx - nameWidth / 2 : pad;

  // Photo block relative to header width (we compute position by header width parameter later)
  const renderHeader = (x: number, y: number, w: number) => {
    const items: React.ReactNode[] = [];
    const isC = centered;
    const nameW = Math.min(w * 0.62, 84);
    const nx = isC ? x + (w - nameW) / 2 : x;
    let ny = y;
    const hasPhoto = photo.show;
    const placeTop = hasPhoto && photo.position === 'top';
    const placeLeft = hasPhoto && photo.position === 'left';
    const placeRight = hasPhoto && photo.position === 'right';
    const photoEl = (px: number, py: number, key: string) => {
      const round = photo.shape === 'round';
      const rounded = photo.shape === 'squareRounded' || photo.shape === 'portraitRounded';
      const rx = round ? photoW / 2 : rounded ? 3.2 : photo.shape === 'portrait' ? 0.8 : 0.4;
      return (
        <g key={key}>
          <rect x={px} y={py} width={photoW} height={photoSize} rx={rx} fill={hexToRgba(accent, 0.28)} />
          <circle cx={px + photoW / 2} cy={py + photoSize * 0.38} r={photoSize * 0.17} fill={hexToRgba(accent, 0.75)} />
          <path
            d={`M ${px + photoW * 0.2} ${py + photoSize * 0.94} q ${photoW * 0.3} ${-photoSize * 0.42} ${photoW * 0.6} 0 Z`}
            fill={hexToRgba(accent, 0.7)}
          />
        </g>
      );
    };

    let textX = x;
    let textW = w;
    if (placeTop) {
      const px = isC ? x + (w - photoW) / 2 : x;
      items.push(photoEl(px, ny, 'photo-top'));
      ny += photoSize + 5;
    }
    if (placeLeft) {
      items.push(photoEl(x, ny, 'photo-left'));
      textX = x + photoW + 5;
      textW = w - photoW - 5;
      if (isC) {
        // keep left-aligned identity next to a left photo
      }
    }
    if (placeRight) {
      items.push(photoEl(x + w - photoW, ny, 'photo-right'));
      textW = w - photoW - 5;
    }
    const nWidth = Math.min(textW * 0.66, 86);
    const nX = isC ? textX + (textW - nWidth) / 2 : textX;
    items.push(<rect key="name" x={nX} y={ny} width={nWidth} height={6.2} rx={2} fill={design.colors.apply.name ? accent : palette.text} />);
    ny += 9.4;
    const jw = Math.min(textW * 0.4, 50);
    const jX = isC ? textX + (textW - jw) / 2 : textX;
    items.push(<rect key="job" x={jX} y={ny} width={jw} height={3.4} rx={1.5} fill={hexToRgba(palette.text, palette.isImage ? 0.75 : 0.55)} />);
    ny += 6.6;
    // details row
    const detailCount = 3;
    let dx = isC ? textX + textW / 2 - 34 : textX;
    for (let i = 0; i < detailCount; i += 1) {
      const dw = 16 + (i % 2) * 5;
      if (i > 0) {
        items.push(<circle key={`dsep${i}`} cx={dx - 3.2} cy={ny + 1.6} r={0.9} fill={subtle} />);
      }
      items.push(<rect key={`det${i}`} x={dx} y={ny} width={dw} height={2.3} rx={1.1} fill={line} />);
      dx += dw + 6.2;
    }
    ny += 6;
    return { items, bottom: Math.max(ny, placeTop ? ny : placeLeft || placeRight ? ny : ny) };
  };

  let columnKindsLeft: ('skills' | 'exp' | 'plain' | 'bubble')[] = [];
  let columnKindsRight: ('skills' | 'exp' | 'plain' | 'bubble')[] = [];
  const headerDraw = renderHeader(pad, pad, innerW);

  let contentNodes: React.ReactNode = null;

  if (headerTop) {
    headerEls.push(<g key="hdr">{headerDraw.items}</g>);
    const startY = headerDraw.bottom + 6;
    if (design.columns === 'one') {
      contentNodes = <>{renderColumn(pad, startY, innerW, ['exp', 'skills', 'plain', 'bubble', 'exp'])}</>;
    } else {
      const lx = pad;
      const rx = pad + colW + gap;
      contentNodes = (
        <>
          {renderColumn(lx, startY, colW, ['skills', 'bubble', 'plain', 'plain'])}
          {renderColumn(rx, startY, sectionWidthRight, ['exp', 'exp', 'plain', 'exp'])}
        </>
      );
    }
  } else if (design.columns === 'one') {
    // header sits in a side column 34% alongside the single content column
    const hw = innerW * 0.34 - 5;
    const sx = headerLeft ? pad + hw + gap : pad;
    const hx = headerLeft ? pad : pad + innerW - hw;
    const single = renderHeader(hx, pad, hw);
    headerEls.push(<g key="hdr">{single.items}</g>);
    contentNodes = <>{renderColumn(sx, pad, innerW - hw - gap, ['exp', 'skills', 'plain', 'exp', 'plain'])}</>;
    void columnKindsLeft;
    void columnKindsRight;
  } else {
    // two columns with side header inside one of the columns
    if (headerLeft) {
      const hw = colW - 2;
      const h = renderHeader(pad, pad, hw);
      headerEls.push(<g key="hdr">{h.items}</g>);
      contentNodes = (
        <>
          {renderColumn(pad, h.bottom + 5, colW, ['skills', 'bubble', 'plain'])}
          {renderColumn(pad + colW + gap, pad, sectionWidthRight, ['exp', 'plain', 'exp', 'plain'])}
        </>
      );
    } else {
      const hw = sectionWidthRight - 2;
      const rx = pad + colW + gap;
      const h = renderHeader(rx, pad, hw);
      headerEls.push(<g key="hdr">{h.items}</g>);
      contentNodes = (
        <>
          {renderColumn(pad, pad, colW, ['skills', 'bubble', 'plain', 'plain'])}
          {renderColumn(rx, h.bottom + 5, sectionWidthRight, ['exp', 'plain', 'exp'])}
        </>
      );
    }
  }
  void nameY;
  void nameX;
  void nameWidth;
  void columnKindsLeft;
  void columnKindsRight;

  return (
    <div className={cn('overflow-hidden rounded-[6px] border border-line bg-white', className)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-full w-full" role="img" aria-label="Resume template preview">
        <rect x="0" y="0" width={W} height={H} fill={palette.isImage ? '#18181B' : palette.pageBg} />
        {palette.border && <rect x="4.5" y="4.5" width={W - 9} height={H - 9} fill="none" stroke={palette.border} strokeWidth="4" />}
        {palette.headerBg !== 'transparent' && !palette.isImage && headerTop && (
          <rect x={pad - 5} y={pad - 5} width={innerW + 10} height={headerDraw.bottom - pad + 9} rx="2.5" fill={palette.headerBg} />
        )}
        {headerEls}
        {contentNodes}
      </svg>
    </div>
  );
}

/* ========================================================================== */
/*                              Template picker                               */
/* ========================================================================== */

export function TemplatePicker({
  mode = 'modal',
  onClose,
  onOpenImport,
  onPick,
}: {
  mode?: 'modal' | 'onboarding' | 'browse';
  onClose?: () => void;
  onOpenImport?: () => void;
  /** When provided, choosing a template calls this instead of creating a new resume. */
  onPick?: (template: ResumeTemplate) => void;
}) {
  const navigate = useNavigate();
  const createFromTemplate = useResumeStore((s) => s.createFromTemplate);
  const createBlank = useResumeStore((s) => s.createBlank);
  const [filter, setFilter] = useState<'all' | TemplateCategory>('all');
  const [limit, setLimit] = useState(12);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [blankBusy, setBlankBusy] = useState(false);
  const [error, setError] = useState('');

  const filtered = useMemo(() => TEMPLATES.filter((t) => filter === 'all' || t.category === filter), [filter]);
  const shown = filtered.slice(0, limit);

  const categoryDesign = useMemo(() => {
    const map: Record<string, Design> = { all: TEMPLATES[0].design };
    for (const c of TEMPLATE_CATEGORIES) {
      if (c.key === 'all') continue;
      const found = TEMPLATES.find((t) => t.category === c.key);
      if (found) map[c.key] = found.design;
    }
    return map;
  }, []);

  const choose = async (template: ResumeTemplate) => {
    if (busyId) return;
    if (onPick) {
      onPick(template);
      return;
    }
    setError('');
    setBusyId(template.id);
    try {
      const created = await createFromTemplate(template);
      toast(`"${template.name}" template applied. Start adding your details.`, 'success');
      onClose?.();
      navigate(`/resume/${created.id}/content`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create your resume. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const createNow = async () => {
    if (blankBusy) return;
    if (onPick) {
      onClose?.();
      return;
    }
    setError('');
    setBlankBusy(true);
    try {
      const created = await createBlank();
      toast('Blank resume created. Add your content to get started.', 'success');
      onClose?.();
      navigate(`/resume/${created.id}/content`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create your resume. Please try again.');
    } finally {
      setBlankBusy(false);
    }
  };

  return (
    <div className="flex flex-col">
      {mode === 'onboarding' && (
        <div className="mb-7 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-panel px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-muted">
            <LayoutTemplate className="h-3.5 w-3.5" /> Step 1 of 2
          </span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Pick a template to get started</h1>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Choose from 100+ designer templates. Every template is fully customizable — and you can swap designs at any time without losing your content.
          </p>
        </div>
      )}

      {mode === 'browse' && (
        <div className="mb-4">
          <h3 className="text-base font-semibold text-ink">Browse templates</h3>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">Applying a template changes your design only — your content and section order stay right where they are.</p>
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Template categories">
          {TEMPLATE_CATEGORIES.map((c) => {
            const active = filter === c.key;
            return (
              <button
                key={c.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setFilter(c.key);
                  setLimit(12);
                }}
                className={cn(
                  'group inline-flex items-center gap-2 rounded-lg border py-1 pl-1 pr-3 text-xs font-medium transition-colors duration-150 ease-out',
                  active
                    ? 'border-btn-primary bg-btn-primary text-btn-primary-text'
                    : 'border-line bg-panel text-muted hover:border-line-strong hover:bg-hover hover:text-ink',
                )}
              >
                <span className="flex h-7 w-5 shrink-0 overflow-hidden rounded-[4px] border border-line bg-white">
                  <TemplateMini design={categoryDesign[c.key] || TEMPLATES[0].design} className="!rounded-none !border-0" />
                </span>
                {c.label}
              </button>
            );
          })}
        </div>
        {onOpenImport && (
          <button type="button" className="btn-secondary btn-sm" onClick={onOpenImport}>
            <FileUp className="h-4 w-4" /> Import resume
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-danger-border bg-danger-bg px-3.5 py-2.5 text-xs leading-relaxed text-danger">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5">
        {shown.map((t) => {
          const busy = busyId === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => void choose(t)}
              disabled={!!busyId || blankBusy}
              aria-label={`Use ${t.name} template`}
              className="group relative block text-left focus-visible:outline-none disabled:cursor-wait"
            >
              <div
                className={cn(
                  'relative aspect-[1/1.414] w-full overflow-hidden rounded-lg border border-line bg-white transition-colors duration-150 ease-out group-hover:border-ink group-focus-visible:ring-2 group-focus-visible:ring-ink group-focus-visible:ring-offset-2',
                  busy && 'border-ink',
                )}
              >
                <TemplateMini design={t.design} className="!rounded-none !border-0" />
                <div className="absolute inset-0 flex items-center justify-center bg-[var(--backdrop)] opacity-0 transition-opacity duration-150 ease-out group-hover:opacity-100 group-focus-visible:opacity-100">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-btn-primary px-3 py-1.5 text-xs font-medium text-btn-primary-text">
                    {busy ? <Spinner className="h-3.5 w-3.5" /> : onPick ? null : <Plus className="h-3.5 w-3.5" />}
                    {busy ? 'Creating…' : onPick ? 'Apply' : 'Use template'}
                  </span>
                </div>
              </div>
              <div className="mt-2 flex items-start justify-between gap-2 px-0.5">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-ink">{t.name}</p>
                  <p className="text-[11px] capitalize text-muted">
                    {t.category} · {t.archetype}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {limit < filtered.length && (
        <div className="mt-6 flex flex-col items-center gap-1.5">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setLimit((l) => l + 12)}
          >
            Show more templates
            <span className="rounded border border-line bg-subtle px-1.5 py-0.5 text-[11px] font-medium text-muted">
              {limit} of {filtered.length}
            </span>
          </button>
        </div>
      )}

      {mode !== 'browse' && (
        <div className="mt-7 rounded-xl border border-line bg-panel px-5 py-5 sm:px-6">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold tracking-tight text-ink">Didn't find the right template?</h3>
              <p className="mt-1 text-sm text-muted">
                Start with a clean blank canvas and design every detail yourself.
              </p>
            </div>
            <button
              type="button"
              className="btn-primary shrink-0"
              onClick={() => void createNow()}
              disabled={blankBusy || !!busyId}
            >
              {blankBusy ? <Spinner /> : <FilePlus2 className="h-4 w-4" />}
              {blankBusy ? 'Creating…' : 'Create blank resume'}
              {!blankBusy && <ArrowRight className="h-4 w-4" />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function TemplatePickerModal({
  open,
  onClose,
  onOpenImport,
  onPick,
  browse,
}: {
  open: boolean;
  onClose: () => void;
  onOpenImport?: () => void;
  onPick?: (template: ResumeTemplate) => void;
  browse?: boolean;
}) {
  if (!open) return null;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={browse ? 'Browse templates' : 'Choose a template'}
      subtitle={browse ? 'All designs are free — apply one and keep your content.' : 'All templates are free and fully customizable.'}
      maxWidth="max-w-6xl"
      bodyClassName="pb-7"
    >
      <TemplatePicker mode={browse ? 'browse' : 'modal'} onClose={onClose} onOpenImport={onOpenImport} onPick={onPick} />
    </Modal>
  );
}
