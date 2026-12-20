import type { CSSProperties, ReactNode } from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import type { Design, Entry, PersonalLink, ResumeContent, Section, SectionType } from '../types';
import { formatResumeDate } from './utils';
import { cn, hexToRgba, normalizeUrl } from './utils';
import { cssFontFamily } from './fonts';
import {
  MM_PX,
  PAGE_SIZES,
  PHOTO_SIZES,
  PT_PX,
  accentOr,
  buildPages,
  entryGapPx,
  getPalette,
  headingLineColor,
  isListSection,
  listOptionsFor,
  resolveSectionOrder,
  sectionGapPx,
  separatorFor,
  type PageGroup,
  type Palette,
} from './renderModel';
import { LinkIcon, SectionIcon } from '../components/icons';
import { renderRichTextHtml } from './richText';

/* ========================================================================== */
/*                               Public API                                   */
/* ========================================================================== */

export function ResumePreview({
  content,
  design,
  className,
  onlyFirstPage,
  pageGap = 28,
  showPlaceholders = false,
}: {
  content: ResumeContent;
  design: Design;
  className?: string;
  onlyFirstPage?: boolean;
  pageGap?: number;
  showPlaceholders?: boolean;
}) {
  const pages = buildPages(content, design);
  const palette = getPalette(design);
  const shown = onlyFirstPage ? pages.slice(0, 1) : pages;
  return (
    <div className={cn('flex flex-col items-center', className)} style={{ gap: pageGap }}>
      {shown.map((group, i) => (
        <ResumePage
          key={i}
          content={content}
          design={design}
          group={group}
          pageIndex={i}
          totalPages={pages.length}
          palette={palette}
          showPlaceholders={showPlaceholders}
        />
      ))}
    </div>
  );
}

/** Scaled, clipped first page for dashboard cards + template previews. */
export function ResumeThumbnail({
  content,
  design,
  width,
  className,
}: {
  content: ResumeContent;
  design: Design;
  width: number;
  className?: string;
}) {
  const size = PAGE_SIZES[design.pageFormat];
  const scale = width / size.w;
  const pages = buildPages(content, design);
  const palette = getPalette(design);
  const height = Math.round(size.h * scale);
  return (
    <div
      className={cn('resume-paper overflow-hidden', className)}
      style={{ width, height }}
      aria-hidden="true"
    >
      <div
        style={{
          width: size.w,
          height: size.h,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          overflow: 'hidden',
        }}
      >
        <ResumePage
          content={content}
          design={design}
          group={pages[0] || { tokens: ['personal'] }}
          pageIndex={0}
          totalPages={pages.length}
          palette={palette}
          fixedHeight
        />
      </div>
    </div>
  );
}

/* ========================================================================== */
/*                                 Page                                       */
/* ========================================================================== */

function ResumePage({
  content,
  design,
  group,
  pageIndex,
  totalPages,
  palette,
  fixedHeight,
  showPlaceholders = false,
}: {
  content: ResumeContent;
  design: Design;
  group: PageGroup;
  pageIndex: number;
  totalPages: number;
  palette: Palette;
  fixedHeight?: boolean;
  showPlaceholders?: boolean;
}) {
  const size = PAGE_SIZES[design.pageFormat];
  const padLR = design.spacing.marginLR * MM_PX;
  const padTB = design.spacing.marginTB * MM_PX;
  const basePx = design.fontSize.base * PT_PX;
  const bodyFamily = cssFamily(design.font.body);
  const secMap = new Map<string, Section>(content.sections.map((s) => [s.id, s]));
  const summarySection = content.sections.find((s) => s.type === 'summary');
  const summaryInHeader = design.sectionOptions.summary.inHeader && !!summarySection && summarySection.visible;
  const summaryForHeader = summaryInHeader ? summarySection : undefined;

  const pageSections = group.tokens
    .filter((t) => t !== 'personal' && !t.startsWith('pagebreak:'))
    .map((id) => secMap.get(id))
    .filter((s): s is Section => Boolean(s) && s!.visible && !(s!.type === 'summary' && design.sectionOptions.summary.inHeader));

  const headerExists =
    pageIndex === 0 &&
    (showPlaceholders || hasPersonalContent(content, design, summaryForHeader, palette) || !!summaryForHeader);

  const gap = sectionGapPx(design);
  const twoCol = design.columns !== 'one';
  const headerTop = design.headerPosition === 'top' || design.columns === 'mix';
  const sideHeader = !headerTop && headerExists;
  const headerSide = design.headerPosition === 'right' ? 'right' : 'left';
  const leftPct = Math.min(78, Math.max(22, design.columnWidthLeft));
  const colGap = 26;

  const renderSection = (s: Section, isNarrow: boolean) => (
    <SectionBlock key={s.id} section={s} design={design} palette={palette} isNarrow={isNarrow} />
  );

  const emptyGuide =
    showPlaceholders && pageIndex === 0 && content.sections.length === 0 ? (
      <div
        style={{
          marginTop: gap * 1.4,
          paddingTop: gap * 0.9,
          borderTop: `1px solid ${hexToRgba(palette.text, 0.14)}`,
          display: 'flex',
          flexDirection: 'column',
          gap: gap * 0.9,
          color: palette.subtle,
          opacity: 0.65,
        }}
      >
        <div>
          <div style={{ fontSize: (design.fontSize.base + design.fontSize.headingsOffset) * PT_PX, fontWeight: 700, marginBottom: 4 }}>
            {'<Summary>'}
          </div>
          <div style={{ fontSize: basePx }}>{'<Short overview of your experience & goals>'}</div>
        </div>
        <div>
          <div style={{ fontSize: (design.fontSize.base + design.fontSize.headingsOffset) * PT_PX, fontWeight: 700, marginBottom: 4 }}>
            {'<Experience>'}
          </div>
          <div style={{ fontSize: basePx }}>{'<Role · Company · Dates>'}</div>
        </div>
        <div>
          <div style={{ fontSize: (design.fontSize.base + design.fontSize.headingsOffset) * PT_PX, fontWeight: 700, marginBottom: 4 }}>
            {'<Education>'}
          </div>
          <div style={{ fontSize: basePx }}>{'<Degree · School · Year>'}</div>
        </div>
        <div>
          <div style={{ fontSize: (design.fontSize.base + design.fontSize.headingsOffset) * PT_PX, fontWeight: 700, marginBottom: 4 }}>
            {'<Skills>'}
          </div>
          <div style={{ fontSize: basePx }}>{'<Skill 1 · Skill 2 · Skill 3>'}</div>
        </div>
      </div>
    ) : null;

  let body: ReactNode = null;

  if (!twoCol) {
    if (sideHeader) {
      const headerBlock = (
        <HeaderBlock content={content} design={design} palette={palette} summary={summaryForHeader} showPlaceholders={showPlaceholders} />
      );
      const sectionsEl = (
        <div style={{ display: 'flex', flexDirection: 'column', gap }}>
          {pageSections.map((s) => renderSection(s, false))}
          {emptyGuide}
        </div>
      );
      const cols = headerSide === 'left' ? '34% minmax(0, 1fr)' : 'minmax(0, 1fr) 34%';
      body = (
        <div style={{ display: 'grid', gridTemplateColumns: cols, columnGap: colGap, alignItems: 'start' }}>
          {headerSide === 'left' ? (
            <>
              {headerBlock}
              {sectionsEl}
            </>
          ) : (
            <>
              {sectionsEl}
              {headerBlock}
            </>
          )}
        </div>
      );
    } else {
      body = (
        <>
          {headerExists && headerForPage(content, design, palette, summaryForHeader, true, showPlaceholders)}
          <div style={{ display: 'flex', flexDirection: 'column', gap }}>
            {pageSections.map((s) => renderSection(s, false))}
            {emptyGuide}
          </div>
        </>
      );
    }
  } else {
    const left = pageSections.filter((s) => s.column === 'left');
    const right = pageSections.filter((s) => s.column !== 'left');
    const leftWidth = leftPct;
    const rightWidth = 100 - leftPct;
    const leftList = (
      <div style={{ display: 'flex', flexDirection: 'column', gap, minWidth: 0 }}>
        {left.map((s) => renderSection(s, leftWidth < 47))}
      </div>
    );
    const rightList = (
      <div style={{ display: 'flex', flexDirection: 'column', gap, minWidth: 0 }}>
        {right.map((s) => renderSection(s, rightWidth < 47))}
      </div>
    );
    const gridStyle: CSSProperties = {
      display: 'grid',
      gridTemplateColumns: `${leftPct}% minmax(0, 1fr)`,
      columnGap: colGap,
      alignItems: 'start',
    };
    const headerBlock = headerExists ? (
      <HeaderBlock content={content} design={design} palette={palette} summary={summaryForHeader} showPlaceholders={showPlaceholders} />
    ) : null;

    if (sideHeader) {
      if (headerSide === 'left') {
        body = (
          <div style={gridStyle}>
            <div style={{ minWidth: 0 }}>
              {headerBlock}
              {left.length > 0 && <div style={{ height: gap }} />}
              {leftList}
            </div>
            <div>
              {rightList}
              {emptyGuide}
            </div>
          </div>
        );
      } else {
        body = (
          <div style={gridStyle}>
            <div>
              {leftList}
              {emptyGuide}
            </div>
            <div style={{ minWidth: 0 }}>
              {headerBlock}
              {right.length > 0 && <div style={{ height: gap }} />}
              {rightList}
            </div>
          </div>
        );
      }
    } else {
      body = (
        <>
          {headerBlock && <div style={{ marginBottom: gap * 1.15 }}>{headerBlock}</div>}
          {emptyGuide ? (
            emptyGuide
          ) : (
            <div style={gridStyle}>
              {leftList}
              {rightList}
            </div>
          )}
        </>
      );
    }
  }

  const footerVisible = design.footer.name || design.footer.email || design.footer.pageNumbers;
  const footer = footerVisible ? (
    <div
      style={{
        marginTop: 14,
        paddingTop: 7,
        borderTop: design.footer.advanced.divider ? `1px solid ${hexToRgba(palette.text, 0.2)}` : undefined,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        fontSize: (design.fontSize.base - 1.2) * PT_PX,
        color: palette.subtle,
        lineHeight: 1.3,
      }}
    >
      <div style={{ display: 'flex', gap: 10, minWidth: 0 }}>
        {design.footer.name && content.personal.fullName && (
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{content.personal.fullName}</span>
        )}
        {design.footer.email && content.personal.email && (
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{content.personal.email}</span>
        )}
      </div>
      {design.footer.pageNumbers && (
        <span style={{ whiteSpace: 'nowrap', marginLeft: 'auto' }}>
          Page {pageIndex + 1} of {totalPages}
        </span>
      )}
    </div>
  ) : null;

  return (
    <div
      className="resume-paper"
      style={{
        width: size.w,
        minHeight: size.h,
        height: fixedHeight ? size.h : undefined,
        background: palette.pageBg,
        color: palette.text,
        fontFamily: bodyFamily,
        fontSize: basePx,
        lineHeight: design.spacing.lineHeight,
        padding: `${padTB}px ${padLR}px`,
        display: 'flex',
        flexDirection: 'column',
        border: palette.border ? `10px solid ${palette.border}` : undefined,
        overflow: 'hidden',
      }}
    >
      {palette.isImage && (
        <>
          {palette.image ? (
            <img
              src={palette.image}
              alt=""
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: '#18181B',
              }}
            />
          )}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(9,9,11,0.72)',
            }}
          />
        </>
      )}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
        }}
      >
        <div style={{ flex: 1 }}>{body}</div>
        {footer}
      </div>
    </div>
  );
}

function headerForPage(
  content: ResumeContent,
  design: Design,
  palette: Palette,
  summary: Section | undefined,
  withBottomMargin: boolean,
  showPlaceholders = false,
) {
  const gap = sectionGapPx(design);
  return (
    <div style={{ marginBottom: withBottomMargin ? gap * 1.15 : undefined }}>
      <HeaderBlock content={content} design={design} palette={palette} summary={summary} showPlaceholders={showPlaceholders} />
    </div>
  );
}

/* ========================================================================== */
/*                                Helpers                                     */
/* ========================================================================== */

function cssFamily(slug: string): string {
  return cssFontFamily(slug);
}

function hasPersonalContent(content: ResumeContent, design: Design, summary: Section | undefined, palette: Palette): boolean {
  void palette;
  const p = content.personal;
  const photo = !!p.photo && design.photo.show;
  const basic = Boolean(p.fullName || p.jobTitle || p.email || p.phone || p.address || photo);
  const links = content.links.some((l) => l.value.trim());
  const summaryText = !!summary && summary.entries.some((e) => e.description.trim());
  return basic || links || summaryText;
}

function photoDims(design: Design): { width: number; height: number; radius: string } {
  const base = PHOTO_SIZES[design.photo.size];
  const shape = design.photo.shape;
  if (shape === 'portrait' || shape === 'portraitRounded') {
    return {
      width: Math.round(base * 0.82),
      height: base,
      radius: shape === 'portraitRounded' ? '14px' : '2px',
    };
  }
  const radius =
    shape === 'round' ? '50%' : shape === 'squareRounded' ? '14px' : '0px';
  return { width: base, height: base, radius };
}

/* ========================================================================== */
/*                                Header                                      */
/* ========================================================================== */

function HeaderBlock({
  content,
  design,
  palette,
  summary,
  showPlaceholders = false,
}: {
  content: ResumeContent;
  design: Design;
  palette: Palette;
  summary?: Section;
  showPlaceholders?: boolean;
}) {
  const p = content.personal;
  const basePx = design.fontSize.base * PT_PX;
  const namePx = (design.fontSize.base + design.fontSize.fullNameOffset) * PT_PX;
  const nameFont = cssFamily(design.font.name === 'same' ? design.font.body : design.font.name);
  const nameColor = accentOr(design, 'name', palette.text, palette);
  const jobColor = accentOr(design, 'jobTitle', palette.text, palette);
  const iconColor = accentOr(design, 'headerIcons', palette.text, palette);
  const linkColor = design.linkStyle.blue ? '#2563EB' : palette.text;
  const linkIconColor = accentOr(design, 'linkIcons', linkColor, palette);
  const align = design.header.textAlign;

  const photoVisible = !!p.photo && design.photo.show;
  const dims = photoDims(design);
  const photoEl = photoVisible ? (
    <img
      src={p.photo}
      alt=""
      style={{
        width: dims.width,
        height: dims.height,
        borderRadius: dims.radius,
        objectFit: 'cover',
        filter: design.photo.grayscale ? 'grayscale(1)' : undefined,
        flexShrink: 0,
        display: 'block',
      }}
    />
  ) : null;

  const details: { key: string; icon: ReactNode; text: ReactNode; href?: string; isPlaceholder?: boolean }[] = [];
  if (p.email.trim()) {
    details.push({
      key: 'email',
      icon: <Mail size={12} strokeWidth={2.2} />,
      text: p.email,
      href: `mailto:${p.email}`,
    });
  } else if (showPlaceholders) {
    details.push({
      key: 'email-ph',
      icon: <Mail size={12} strokeWidth={2.2} />,
      text: '<Email>',
      isPlaceholder: true,
    });
  }
  if (p.phone.trim()) {
    details.push({
      key: 'phone',
      icon: <Phone size={12} strokeWidth={2.2} />,
      text: p.phone,
      href: `tel:${p.phone}`,
    });
  } else if (showPlaceholders) {
    details.push({
      key: 'phone-ph',
      icon: <Phone size={12} strokeWidth={2.2} />,
      text: '<Phone>',
      isPlaceholder: true,
    });
  }
  if (design.header.advanced.showLocation && p.address.trim()) {
    details.push({
      key: 'address',
      icon: <MapPin size={12} strokeWidth={2.2} />,
      text: p.address,
    });
  } else if (showPlaceholders && design.header.advanced.showLocation) {
    details.push({
      key: 'address-ph',
      icon: <MapPin size={12} strokeWidth={2.2} />,
      text: '<Location>',
      isPlaceholder: true,
    });
  }
  content.links
    .filter((l) => l.value.trim())
    .forEach((l: PersonalLink) => {
      const text = design.linkStyle.advanced.showLabel ? l.label.trim() || l.value : l.value;
      details.push({
        key: l.id,
        icon: <LinkIcon name={l.icon} className="h-3 w-3" />,
        text,
        href: normalizeUrl(l.value),
      });
    });

  const arrangement = design.header.detailsArrangement;
  const iconFrame = design.header.iconStyle;

  const renderIcon = (icon: ReactNode) => {
    if (iconFrame === 'none') {
      return <span style={{ color: iconColor, display: 'inline-flex', alignItems: 'center' }}>{icon}</span>;
    }
    const filled = iconFrame.endsWith('Filled');
    const radius =
      iconFrame.startsWith('circle') ? '50%' : iconFrame.startsWith('rounded') ? '5px' : '2px';
    const frameStyle: CSSProperties = {
      width: 18,
      height: 18,
      borderRadius: radius,
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      background: filled ? iconColor : 'transparent',
      color: filled ? '#ffffff' : iconColor,
      border: filled ? 'none' : `1.2px solid ${iconColor}`,
    };
    return <span style={frameStyle}>{icon}</span>;
  };

  const detailTextStyle = (d: (typeof details)[number]): CSSProperties => ({
    color: d.isPlaceholder ? palette.subtle : d.href && d.key.startsWith('link-') ? linkColor : palette.text,
    opacity: d.isPlaceholder ? 0.65 : undefined,
    textDecoration: d.href && d.key.startsWith('link-') && design.linkStyle.underline ? 'underline' : undefined,
    textUnderlineOffset: 2,
  });

  let detailsNode: ReactNode = null;
  if (details.length) {
    if (arrangement === 'icon') {
      detailsNode = (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '5px 14px',
            justifyContent: align === 'center' ? 'center' : 'flex-start',
            alignItems: 'center',
            fontSize: (design.fontSize.base - 0.3) * PT_PX,
            lineHeight: 1.4,
          }}
        >
          {details.map((d) => {
            const isLink = d.key.startsWith('link-');
            const content = (
              <>
                <span style={{ color: isLink ? linkIconColor : iconColor, display: 'inline-flex', alignItems: 'center' }}>
                  {design.linkStyle.icon || !isLink ? renderIcon(d.icon) : null}
                </span>
                <span style={detailTextStyle(d)}>{d.text}</span>
              </>
            );
            return d.href ? (
              <a
                key={d.key}
                href={d.href}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, textDecoration: 'none', color: 'inherit' }}
              >
                {content}
              </a>
            ) : (
              <span key={d.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                {content}
              </span>
            );
          })}
        </div>
      );
    } else {
      const sep = arrangement === 'bullet' ? '•' : '|';
      detailsNode = (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '3px 8px',
            justifyContent: align === 'center' ? 'center' : 'flex-start',
            fontSize: (design.fontSize.base - 0.3) * PT_PX,
            lineHeight: 1.4,
            color: palette.text,
          }}
        >
          {details.map((d, i) => {
            const isLink = d.key.startsWith('link-');
            const textEl = d.href ? (
              <a
                href={d.href}
                style={{
                  color: detailTextStyle(d).color,
                  textDecoration: detailTextStyle(d).textDecoration,
                  textUnderlineOffset: 2,
                }}
              >
                {d.text}
              </a>
            ) : (
              <span style={detailTextStyle(d)}>{d.text}</span>
            );
            return (
              <span key={d.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                {i > 0 && (
                  <span style={{ color: palette.subtle, fontWeight: 400 }} aria-hidden="true">
                    {sep}
                  </span>
                )}
                {isLink && design.linkStyle.icon && arrangement === 'bar' ? (
                  <span style={{ color: linkIconColor, display: 'inline-flex' }}>
                    <LinkIcon name={d.key.includes('linkedin') ? 'linkedin' : 'link'} className="h-3 w-3" />
                  </span>
                ) : null}
                {textEl}
              </span>
            );
          })}
        </div>
      );
    }
  }

  const showNamePh = showPlaceholders && !p.fullName.trim();
  const showJobPh = showPlaceholders && design.header.advanced.showJobTitle && !p.jobTitle.trim();
  const identity = (
    <div style={{ minWidth: 0, flex: 1, textAlign: align }}>
      {(p.fullName.trim() || showNamePh) && (
        <div
          style={{
            fontFamily: nameFont,
            fontSize: namePx,
            fontWeight: 700,
            lineHeight: 1.08,
            color: showNamePh ? palette.subtle : nameColor,
            opacity: showNamePh ? 0.55 : undefined,
            letterSpacing: '-0.01em',
            whiteSpace: 'pre-wrap',
          }}
        >
          {p.fullName.trim() || '<Name>'}
        </div>
      )}
      {design.header.advanced.showJobTitle && (p.jobTitle.trim() || showJobPh) && (
        <div
          style={{
            marginTop: 4,
            fontSize: (design.fontSize.base + 2) * PT_PX,
            fontWeight: 600,
            color: showJobPh ? palette.subtle : jobColor,
            opacity: showJobPh ? 0.55 : undefined,
            lineHeight: 1.3,
          }}
        >
          {p.jobTitle.trim() || '<Job Title>'}
        </div>
      )}
      {detailsNode && <div style={{ marginTop: p.fullName || p.jobTitle || showNamePh || showJobPh ? 8 : 0 }}>{detailsNode}</div>}
      {summary && summary.entries.some((e) => e.description.trim()) && (
        <SummaryInHeader summary={summary} design={design} palette={palette} />
      )}
    </div>
  );

  const stackTop = design.photo.position === 'top' && photoVisible;
  const photoLeft = design.photo.position === 'left' && photoVisible;
  const photoRight = design.photo.position === 'right' && photoVisible;

  let inner: ReactNode;
  if (stackTop) {
    inner = (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: align === 'center' ? 'center' : 'flex-start', gap: 10 }}>
        {photoEl}
        {identity}
      </div>
    );
  } else if (photoLeft || photoRight) {
    inner = (
      <div
        style={{
          display: 'flex',
          flexDirection: photoLeft ? 'row' : 'row-reverse',
          alignItems: 'center',
          gap: 16,
        }}
      >
        {photoEl}
        {identity}
      </div>
    );
  } else {
    inner = identity;
  }

  const hasHeaderBg = palette.headerBg !== 'transparent' && palette.headerBg !== 'rgba(0, 0, 0, 0)';
  return (
    <div
      style={{
        background: palette.headerBg,
        padding: hasHeaderBg ? '14px 16px' : undefined,
        borderRadius: hasHeaderBg ? 4 : undefined,
      }}
    >
      {inner}
    </div>
  );
}

function SummaryInHeader({ summary, design, palette }: { summary: Section; design: Design; palette: Palette }) {
  const basePx = design.fontSize.base * PT_PX;
  const headingPx = (design.fontSize.base + design.fontSize.headingsOffset) * PT_PX;
  const showHeading = design.sectionOptions.summary.showHeading;
  return (
    <div style={{ marginTop: 10, textAlign: 'inherit' }}>
      {showHeading && (
        <SimpleHeading
          title={summary.title}
          icon={summary.icon}
          design={design}
          palette={palette}
          sizePx={headingPx}
        />
      )}
      <div style={{ marginTop: showHeading ? 5 : 0 }}>
        {summary.entries
          .filter((e) => e.description.trim())
          .map((e) => (
            <p
              key={e.id}
              style={{
                margin: 0,
                fontSize: basePx,
                whiteSpace: 'pre-wrap',
                color: palette.text,
                textAlign: e.descriptionAlign || 'inherit',
              }}
            >
              {renderRichTextHtml(e.description)}
            </p>
          ))}
      </div>
    </div>
  );
}

/* ========================================================================== */
/*                          Section heading                                   */
/* ========================================================================== */

function headingDecorationStyle(style: Design['headings']['style'], lineColor: string): CSSProperties {
  switch (style) {
    case 'underline':
      return { borderBottom: `1.5px solid ${lineColor}`, paddingBottom: 3 };
    case 'bar':
      return { borderLeft: `4px solid ${lineColor}`, paddingLeft: 8 };
    default:
      return {};
  }
}

function SimpleHeading({
  title,
  icon,
  design,
  palette,
  sizePx,
}: {
  title: string;
  icon: string;
  design: Design;
  palette: Palette;
  sizePx: number;
}) {
  const color = accentOr(design, 'headings', palette.text, palette);
  const lineColor = headingLineColor(design, palette);
  const iconMode = design.headings.icons;
  const label = design.headings.capitalization === 'uppercase' ? title.toUpperCase() : title;
  const decoration = design.headings.style;

  const iconColor = accentOr(design, 'headings', palette.text, palette);

  const iconEl =
    iconMode === 'none' ? null : iconMode === 'filled' ? (
      <span
        style={{
          width: Math.round(sizePx * 1.55),
          height: Math.round(sizePx * 1.55),
          borderRadius: '50%',
          background: iconColor,
          color: '#ffffff',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <span style={{ display: 'inline-flex' }}>
          <SectionIcon name={icon} className="h-[0.72em] w-[0.72em]" />
        </span>
      </span>
    ) : (
      <span style={{ color: iconColor, display: 'inline-flex', flexShrink: 0 }}>
        <span style={{ display: 'inline-flex' }}>
          <SectionIcon name={icon} className="h-[0.9em] w-[0.9em]" />
        </span>
      </span>
    );

  const textEl = (
    <span
      style={{
        textTransform: design.headings.capitalization === 'uppercase' ? 'uppercase' : 'capitalize',
        letterSpacing: design.headings.capitalization === 'uppercase' ? '0.04em' : undefined,
      }}
    >
      {label}
    </span>
  );

  if (decoration === 'underline') {
    return (
      <div style={{ marginBottom: 7 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            color,
            fontSize: sizePx,
            fontWeight: 700,
            lineHeight: 1.25,
            fontFamily: 'inherit',
          }}
        >
          {iconEl}
          {textEl}
        </div>
        <div style={{ height: 1.5, background: lineColor, marginTop: 4, borderRadius: 2 }} />
      </div>
    );
  }

  return (
    <div
      style={{
        marginBottom: 7,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        color,
        fontSize: sizePx,
        fontWeight: 700,
        lineHeight: 1.25,
        ...headingDecorationStyle(decoration, lineColor),
      }}
    >
      {iconEl}
      {textEl}
      {decoration === 'shortLine' && (
        <span style={{ flexShrink: 0, width: 30, height: 2, borderRadius: 2, background: lineColor, display: 'inline-block' }} />
      )}
      {decoration === 'dots' && (
        <span style={{ display: 'inline-flex', gap: 3, alignItems: 'center' }} aria-hidden="true">
          <span style={{ width: 3.5, height: 3.5, borderRadius: '50%', background: lineColor }} />
          <span style={{ width: 3.5, height: 3.5, borderRadius: '50%', background: lineColor }} />
          <span style={{ width: 3.5, height: 3.5, borderRadius: '50%', background: lineColor }} />
        </span>
      )}
    </div>
  );
}

/* ========================================================================== */
/*                            Section block                                   */
/* ========================================================================== */

function SectionBlock({
  section,
  design,
  palette,
  isNarrow,
}: {
  section: Section;
  design: Design;
  palette: Palette;
  isNarrow: boolean;
}) {
  const basePx = design.fontSize.base * PT_PX;
  const headingPx = (design.fontSize.base + design.fontSize.headingsOffset) * PT_PX;
  let showHeading = true;
  if (section.type === 'summary' && !design.sectionOptions.summary.showHeading) showHeading = false;
  if (section.type === 'declaration' && !design.sectionOptions.declaration.showHeading) showHeading = false;

  let body: ReactNode;
  if (section.type === 'summary') {
    body = (
      <div style={{ display: 'flex', flexDirection: 'column', gap: entryGapPx(design) }}>
        {section.entries.map((e) =>
          e.description.trim() ? (
            <p
              key={e.id}
              style={{
                margin: 0,
                whiteSpace: 'pre-wrap',
                fontSize: basePx,
                color: palette.text,
                textAlign: e.descriptionAlign || 'left',
              }}
            >
              {renderRichTextHtml(e.description)}
            </p>
          ) : null,
        )}
      </div>
    );
  } else if (section.type === 'declaration') {
    body = (
      <div>
        {section.entries.map((e) => (
          <p
            key={e.id}
            style={{
              margin: 0,
              whiteSpace: 'pre-wrap',
              fontSize: basePx,
              color: palette.text,
              textAlign: e.descriptionAlign || 'left',
            }}
          >
            {renderRichTextHtml(e.description)}
          </p>
        ))}
      </div>
    );
  } else if (isListSection(section.type)) {
    body = <ListEntries section={section} design={design} palette={palette} isNarrow={isNarrow} />;
  } else {
    body = <StandardEntries section={section} design={design} palette={palette} isNarrow={isNarrow} />;
  }

  return (
    <section style={{ minWidth: 0 }}>
      {showHeading && section.title.trim() && (
        <SimpleHeading title={section.title} icon={section.icon} design={design} palette={palette} sizePx={headingPx} />
      )}
      {body}
    </section>
  );
}

/* ========================================================================== */
/*                            List sections                                   */
/* ========================================================================== */

function ListEntries({
  section,
  design,
  palette,
  isNarrow,
}: {
  section: Section;
  design: Design;
  palette: Palette;
  isNarrow: boolean;
}) {
  const opts = listOptionsFor(section, design);
  const basePx = design.fontSize.base * PT_PX;
  const items = section.entries;
  if (!items.length) return null;
  const barsColor = accentOr(design, 'bars', palette.text, palette);
  const dateColor = accentOr(design, 'dates', palette.subtle, palette);
  const rowGap = opts.rowSpacing === 'spacious' ? 9 : 4;
  const isCert = section.type === 'certificates';

  const dateLabel = (e: Entry): string => {
    if (!isCert) return '';
    const end = formatResumeDate(e.endDate, design);
    const start = formatResumeDate(e.startDate, design);
    if (start && end) return `${start} – ${end}`;
    return end || start;
  };

  const sepParts = (subtitle: string): { prefix: string; suffix: string } => {
    if (!subtitle) return { prefix: '', suffix: '' };
    if (opts.subinfo === 'dash') return { prefix: ' – ', suffix: '' };
    if (opts.subinfo === 'bracket') return { prefix: ' (', suffix: ')' };
    return { prefix: ': ', suffix: '' };
  };

  const titleWithSub = (e: Entry, titleWeight = 600) => {
    const { prefix, suffix } = sepParts(e.subtitle);
    return (
      <>
        <span style={{ fontWeight: titleWeight, color: palette.text }}>{e.title}</span>
        {e.subtitle && (
          <span style={{ fontWeight: 400, color: palette.text }}>
            {prefix}
            {e.subtitle}
            {suffix}
          </span>
        )}
      </>
    );
  };

  const bullet = (
    <span style={{ color: barsColor, flexShrink: 0, lineHeight: 1.2 }} aria-hidden="true">
      •
    </span>
  );

  if (opts.display === 'compact') {
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '3px 7px', fontSize: basePx }}>
        {items.map((e, i) => (
          <span key={e.id} style={{ display: 'inline-flex', alignItems: 'baseline', gap: 7 }}>
            {i > 0 && (
              <span style={{ color: barsColor }} aria-hidden="true">
                •
              </span>
            )}
            <span>{titleWithSub(e, 500)}</span>
            {isCert && dateLabel(e) && (
              <span style={{ color: dateColor, fontSize: basePx - 1 }}>({dateLabel(e)})</span>
            )}
          </span>
        ))}
      </div>
    );
  }

  if (opts.display === 'bubble') {
    const bg = design.colors.apply.bars ? hexToRgba(palette.accent, 0.12) : hexToRgba(palette.text, 0.07);
    const border = design.colors.apply.bars ? hexToRgba(palette.accent, 0.28) : hexToRgba(palette.text, 0.12);
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: opts.rowSpacing === 'spacious' ? 8 : 6 }}>
        {items.map((e) => (
          <span
            key={e.id}
            style={{
              display: 'inline-flex',
              alignItems: 'baseline',
              gap: 3,
              padding: '2px 10px',
              borderRadius: 999,
              background: bg,
              border: `1px solid ${border}`,
              color: palette.text,
              fontSize: basePx - 0.4,
              lineHeight: 1.55,
            }}
          >
            {titleWithSub(e, 600)}
            {isCert && dateLabel(e) && (
              <span style={{ color: dateColor, fontSize: basePx - 1.4, marginLeft: 4 }}>{dateLabel(e)}</span>
            )}
          </span>
        ))}
      </div>
    );
  }

  if (opts.display === 'grid') {
    const two = !isNarrow;
    return (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: two ? 'repeat(2, minmax(0, 1fr))' : 'minmax(0, 1fr)',
          columnGap: 16,
          rowGap: opts.rowSpacing === 'spacious' ? 9 : 5,
          fontSize: basePx,
        }}
      >
        {items.map((e) => (
          <div key={e.id} style={{ display: 'flex', gap: 7, alignItems: 'flex-start', minWidth: 0 }}>
            {opts.startBullets && <span style={{ marginTop: 0.5 }}>{bullet}</span>}
            <div style={{ minWidth: 0 }}>
              <div style={{ lineHeight: 1.4 }}>{titleWithSub(e, 600)}</div>
              {isCert && dateLabel(e) && (
                <div style={{ color: dateColor, fontSize: basePx - 1, lineHeight: 1.35 }}>{dateLabel(e)}</div>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (opts.display === 'level') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: rowGap, fontSize: basePx }}>
        {items.map((e) => {
          const level = Math.max(0, Math.min(5, e.level ?? 0));
          return (
            <div key={e.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', gap: 7, alignItems: 'baseline', minWidth: 0 }}>
                {opts.startBullets && bullet}
                <span style={{ lineHeight: 1.4 }}>{titleWithSub(e, 600)}</span>
                {isCert && dateLabel(e) && (
                  <span style={{ color: dateColor, fontSize: basePx - 1 }}>{dateLabel(e)}</span>
                )}
              </div>
              <span style={{ display: 'inline-flex', gap: 3.5, flexShrink: 0 }} aria-label={`Level ${level} of 5`}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <span
                    key={i}
                    style={{
                      width: 6.5,
                      height: 6.5,
                      borderRadius: '50%',
                      background: i < level ? barsColor : hexToRgba(palette.text, 0.16),
                    }}
                  />
                ))}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  // rows (default)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: rowGap, fontSize: basePx }}>
      {items.map((e) => (
        <div key={e.id} style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', gap: 7, alignItems: 'baseline', minWidth: 0 }}>
            {opts.startBullets && bullet}
            <span style={{ lineHeight: 1.42 }}>{titleWithSub(e, 600)}</span>
          </div>
          {isCert && dateLabel(e) && (
            <span style={{ color: dateColor, fontSize: basePx - 1, whiteSpace: 'nowrap', flexShrink: 0 }}>
              {dateLabel(e)}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

/* ========================================================================== */
/*                          Standard entries                                  */
/* ========================================================================== */

interface DisplayEntry {
  entry: Entry;
  primary: string;
  secondary: string;
  groupEmployer?: string;
  hideSecondary?: boolean;
}

function StandardEntries({
  section,
  design,
  palette,
  isNarrow,
}: {
  section: Section;
  design: Design;
  palette: Palette;
  isNarrow: boolean;
}) {
  const basePx = design.fontSize.base * PT_PX;
  const titlePx = (design.fontSize.base + design.fontSize.entryHeaderOffset) * PT_PX;
  const el = design.entryLayout;
  const adv = el.advanced;
  const titleColor = accentOr(design, 'entryTitle', palette.text, palette);
  const subColor = accentOr(design, 'entrySubtitle', palette.text, palette);
  const dateColor = accentOr(design, 'dates', palette.subtle, palette);
  const swapped =
    (section.type === 'experience' && design.sectionOptions.experience.order === 'employerTitle') ||
    (section.type === 'education' && design.sectionOptions.education.order === 'schoolDegree');
  const groupPromotions = section.type === 'experience' && design.sectionOptions.experience.groupPromotions;

  const makeDisplay = (entry: Entry, hideSecondary = false): DisplayEntry => {
    const a = (swapped ? entry.subtitle : entry.title).trim();
    const b = (swapped ? entry.title : entry.subtitle).trim();
    return { entry, primary: a, secondary: hideSecondary ? '' : b, hideSecondary };
  };

  interface Group {
    employer: string;
    entries: Entry[];
  }
  let groups: Group[] | null = null;
  if (groupPromotions) {
    groups = [];
    for (const entry of section.entries) {
      const employer = entry.subtitle.trim();
      const last = groups[groups.length - 1];
      if (last && employer && last.employer.toLowerCase() === employer.toLowerCase()) {
        last.entries.push(entry);
      } else if (employer) {
        groups.push({ employer, entries: [entry] });
      } else {
        groups.push({ employer: '', entries: [entry] });
      }
    }
  }

  const rangeText = (e: Entry): string => {
    const start = formatResumeDate(e.startDate, design);
    const end = formatResumeDate(e.endDate, design);
    if (start && end) return `${start} – ${end}`;
    if (start) return `${start} – Present`;
    return end;
  };

  const titleStyle: CSSProperties = {
    fontSize: titlePx,
    fontWeight: 700,
    color: titleColor,
    lineHeight: 1.3,
    textTransform: adv.uppercaseTitles ? 'uppercase' : undefined,
    letterSpacing: adv.uppercaseTitles ? '0.03em' : undefined,
    overflowWrap: 'anywhere',
  };
  const subStyle: CSSProperties = {
    fontSize: titlePx,
    fontWeight: 500,
    color: subColor,
    lineHeight: 1.35,
    overflowWrap: 'anywhere',
  };
  const dateStyle: CSSProperties = {
    fontSize: basePx,
    color: dateColor,
    fontWeight: 500,
    whiteSpace: 'nowrap',
    lineHeight: 1.4,
  };
  const locStyle: CSSProperties = {
    fontSize: basePx - 0.4,
    color: palette.subtle,
    lineHeight: 1.4,
  };
  const descStyle: CSSProperties = {
    fontSize: basePx,
    color: palette.text,
    whiteSpace: 'pre-wrap',
    lineHeight: design.spacing.lineHeight,
    marginTop: 4,
    overflowWrap: 'anywhere',
  };

  const renderTitleBlock = (d: DisplayEntry, centerTitle = false) => {
    const { primary, secondary } = d;
    if (!primary && !secondary) return null;
    const sameLine = el.subtitlePlacement === 'sameLine';
    if (primary && secondary && sameLine) {
      return (
        <div style={{ minWidth: 0 }}>
          <span style={titleStyle}>{primary}</span>
          <span style={{ ...subStyle, fontWeight: 500 }}>
            <span style={{ color: palette.subtle }}> — </span>
            {secondary}
          </span>
        </div>
      );
    }
    return (
      <div style={{ minWidth: 0, textAlign: centerTitle ? 'center' : undefined }}>
        {primary && <div style={titleStyle}>{primary}</div>}
        {secondary && <div style={subStyle}>{secondary}</div>}
      </div>
    );
  };

  const renderLink = (e: Entry) => {
    if (!e.url || !e.url.trim()) return null;
    const href = normalizeUrl(e.url);
    return (
      <div style={{ marginTop: 3 }}>
        <a
          href={href}
          style={{
            fontSize: basePx - 0.3,
            color: design.linkStyle.blue ? '#2563EB' : palette.text,
            textDecoration: design.linkStyle.underline ? 'underline' : 'none',
            textUnderlineOffset: 2,
            overflowWrap: 'anywhere',
          }}
        >
          {design.linkStyle.icon ? '↗ ' : ''}
          {e.url}
        </a>
      </div>
    );
  };

  const renderEntry = (d: DisplayEntry, key: string) => {
    const { entry: e } = d;
    const dates = rangeText(e);
    const loc = adv.showLocation ? e.location.trim() : '';
    const hasMeta = Boolean(dates || loc);
    const metaBlock = (align: 'left' | 'right' | 'center') =>
      hasMeta ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: align === 'right' ? 'flex-end' : align === 'center' ? 'center' : 'flex-start', flexShrink: 0 }}>
          {dates && <span style={dateStyle}>{dates}</span>}
          {loc && <span style={{ ...locStyle, textAlign: align }}>{loc}</span>}
        </div>
      ) : null;

    const hasTech = Boolean(e.techStack && e.techStack.trim());
    const hasMentor = Boolean(e.mentor && e.mentor.trim());
    const hasScore = Boolean(e.score && e.score.trim());
    const descBlock =
      adv.showDescriptions && (e.description.trim() || hasTech || hasMentor || hasScore || e.url) ? (
        <div>
          {hasScore && (
            <div style={{ ...descStyle, marginTop: 2, fontSize: (design.fontSize.base - 0.2) * PT_PX, color: palette.text, fontWeight: 500 }}>
              {e.score!.trim()}
            </div>
          )}
          {hasTech && (
            <div style={{ ...descStyle, marginTop: 3, fontSize: (design.fontSize.base - 0.3) * PT_PX, color: palette.subtle }}>
              <strong style={{ color: palette.text, fontWeight: 600 }}>Tech stack:</strong> {e.techStack!.trim()}
            </div>
          )}
          {e.description.trim() && (
            <div style={{ ...descStyle, textAlign: e.descriptionAlign || 'left' }}>
              {renderRichTextHtml(e.description)}
            </div>
          )}
          {hasMentor && (
            <div style={{ ...descStyle, marginTop: 3, fontSize: (design.fontSize.base - 0.3) * PT_PX, color: palette.subtle }}>
              <strong style={{ color: palette.text, fontWeight: 600 }}>Guide / Mentor:</strong> {e.mentor!.trim()}
            </div>
          )}
          {renderLink(e)}
        </div>
      ) : null;

    // Columns structure: title/meta left, description right
    if (el.structure === 'columns' && !isNarrow) {
      return (
        <div key={key} style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
          <div style={{ width: '36%', flexShrink: 0, minWidth: 0 }}>
            {renderTitleBlock(d)}
            {hasMeta && (
              <div style={{ marginTop: 3 }}>
                {dates && <div style={{ ...dateStyle, whiteSpace: 'normal' }}>{dates}</div>}
                {loc && <div style={locStyle}>{loc}</div>}
              </div>
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>{descBlock || <span />}</div>
        </div>
      );
    }

    const datePos = el.datePosition;
    let headerRow: ReactNode;
    if (datePos === 'left') {
      headerRow = (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          {metaBlock('left')}
          <div style={{ flex: 1, minWidth: 0 }}>{renderTitleBlock(d)}</div>
        </div>
      );
    } else if (datePos === 'split') {
      const start = formatResumeDate(e.startDate, design);
      const end = formatResumeDate(e.endDate, design) || (start ? 'Present' : '');
      headerRow = (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ flexShrink: 0, minWidth: 58 }}>
            {start && <div style={dateStyle}>{start}</div>}
            {loc && <div style={locStyle}>{loc}</div>}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>{renderTitleBlock(d)}</div>
          <div style={{ flexShrink: 0, textAlign: 'right' }}>
            {end && <div style={dateStyle}>{end}</div>}
          </div>
        </div>
      );
    } else {
      // right (default)
      headerRow = (
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>{renderTitleBlock(d)}</div>
          {metaBlock('right')}
        </div>
      );
    }

    return (
      <div key={key} style={{ minWidth: 0 }}>
        {headerRow}
        {descBlock}
      </div>
    );
  };

  const gapBetween = entryGapPx(design);

  if (groups) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: gapBetween + 2 }}>
        {groups.map((g, gi) => {
          if (g.entries.length === 1 || !g.employer) {
            return renderEntry(makeDisplay(g.entries[0]), `${gi}-0`);
          }
          const start = g.entries.map((e) => e.startDate).filter(Boolean).sort()[0] || '';
          const ends = g.entries.map((e) => e.endDate).filter(Boolean).sort();
          const end = ends[ends.length - 1] || '';
          const groupRange = (() => {
            const s = formatResumeDate(start, design);
            const en = formatResumeDate(end, design);
            if (s && en) return `${s} – ${en}`;
            if (s) return `${s} – Present`;
            return en;
          })();
          return (
            <div key={`group-${gi}`}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={titleStyle}>{g.employer}</div>
                </div>
                {groupRange && <span style={dateStyle}>{groupRange}</span>}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: gapBetween, marginTop: 6, paddingLeft: 10, borderLeft: `2px solid ${hexToRgba(palette.accent, 0.35)}` }}>
                {g.entries.map((e, idx) => {
                  const d: DisplayEntry = {
                    entry: e,
                    primary: e.title,
                    secondary: '',
                  };
                  const dates = rangeText(e);
                  const loc = adv.showLocation ? e.location.trim() : '';
                  return (
                    <div key={`${gi}-${idx}`}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                        <div style={{ minWidth: 0 }}>
                          {renderTitleBlock(d)}
                          {loc && <div style={locStyle}>{loc}</div>}
                        </div>
                        {dates && <span style={dateStyle}>{dates}</span>}
                      </div>
                      {adv.showDescriptions && e.description.trim() && (
                        <div style={{ ...descStyle, textAlign: e.descriptionAlign || 'left' }}>
                          {renderRichTextHtml(e.description)}
                        </div>
                      )}
                      {adv.showDescriptions && renderLink(e)}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: gapBetween + 2 }}>
      {section.entries.map((e, i) => renderEntry(makeDisplay(e), `${e.id}-${i}`))}
    </div>
  );
}

/* Re-export for convenience in other components */
export { resolveSectionOrder };
export type { SectionType };
