import { useEffect, useRef, useState } from 'react';
import { PAGE_SIZES } from '../lib/renderModel';
import type { Design, ResumeContent } from '../types';
import { ResumePreview } from '../lib/ResumePreview';
import { cn } from '../lib/utils';

export function PreviewCanvas({
  content,
  design,
  padding = 28,
  maxScale = 1,
  minScale = 0.2,
  onlyFirstPage,
  className,
  gap = 24,
  showPlaceholders = false,
}: {
  content: ResumeContent;
  design: Design;
  padding?: number;
  maxScale?: number;
  minScale?: number;
  onlyFirstPage?: boolean;
  className?: string;
  gap?: number;
  showPlaceholders?: boolean;
}) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const pageW = PAGE_SIZES[design.pageFormat].w;
  const [scale, setScale] = useState(0.5);
  const [innerH, setInnerH] = useState(1000);
  const [effPad, setEffPad] = useState(padding);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    const update = () => {
      const w = outer.clientWidth;
      // Fit cleanly on narrow mobile viewports without horizontal overflow.
      const pad = w < 480 ? Math.min(padding, 12) : w < 768 ? Math.min(padding, 18) : padding;
      setEffPad(pad);
      const avail = Math.max(120, w - pad * 2);
      const s = Math.max(minScale, Math.min(maxScale, avail / pageW));
      setScale(s);
      setInnerH(inner.scrollHeight || inner.offsetHeight || 1000);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(outer);
    ro.observe(inner);
    const t1 = window.setTimeout(update, 180);
    const t2 = window.setTimeout(update, 700);
    return () => {
      ro.disconnect();
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [pageW, padding, maxScale, minScale, content, design]);

  const scaledW = pageW * scale;
  return (
    <div
      ref={outerRef}
      className={cn('relative w-full max-w-full overflow-hidden', className)}
      style={{ padding: `${effPad}px 0` }}
    >
      <div style={{ height: Math.max(40, innerH * scale) }} className="relative w-full">
        <div
          ref={innerRef}
          style={{
            width: pageW,
            position: 'absolute',
            top: 0,
            left: '50%',
            marginLeft: -scaledW / 2,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          <ResumePreview content={content} design={design} onlyFirstPage={onlyFirstPage} pageGap={gap} showPlaceholders={showPlaceholders} />
        </div>
      </div>
    </div>
  );
}

/** Flat preview canvas workspace. */
export function PreviewWorkspace({
  content,
  design,
  className,
  maxScale = 1,
}: {
  content: ResumeContent;
  design: Design;
  className?: string;
  maxScale?: number;
}) {
  return (
    <div className={cn('w-full bg-canvas', className)}>
      <PreviewCanvas content={content} design={design} maxScale={maxScale} padding={28} />
    </div>
  );
}
