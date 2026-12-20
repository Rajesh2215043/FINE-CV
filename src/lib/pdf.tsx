import type { ReactNode } from 'react';
import { Document, Font, Image, Link, Page, Text, View, pdf } from '@react-pdf/renderer';
import type { Design, Entry, PersonalLink, ResumeContent, Section } from '../types';
import { FONTS } from './fonts';
import { buildPages, getPalette, PHOTO_SIZES, separatorFor, type Palette } from './renderModel';
import { downloadBlob, formatResumeDate, hexToRgba, normalizeUrl, sanitizeFilename } from './utils';
import { parseRichText } from './richText';

function renderRichTextPdf(input: string): ReactNode {
  const runs = parseRichText(input);
  if (!runs.length) return null;
  return runs.map((run, i) => (
    <Text
      key={i}
      style={{
        fontWeight: run.bold ? 700 : undefined,
        fontStyle: run.italic ? 'italic' : undefined,
        textDecoration: run.underline ? 'underline' : undefined,
      }}
    >
      {run.text}
    </Text>
  ));
}

const PT_PER_MM = 72 / 25.4;

let fontsRegistered = false;
function registerFonts() {
  if (fontsRegistered) return;
  fontsRegistered = true;
  for (const f of FONTS) {
    Font.register({
      family: `Rv ${f.slug}`,
      fonts: [
        { src: `/fonts/${f.slug}-400.ttf`, fontWeight: 400 },
        { src: `/fonts/${f.slug}-700.ttf`, fontWeight: 700 },
      ],
    });
  }
}

const R = {
  row: { flexDirection: 'row' } as const,
  col: { flexDirection: 'column' } as const,
  center: { alignItems: 'center' } as const,
  flex1: { flexGrow: 1, flexShrink: 1, flexBasis: 0 } as const,
};

function accent(design: Design, key: keyof Design['colors']['apply'], fallback: string, palette: Palette) {
  return design.colors.apply[key] ? palette.accent : fallback;
}

/* -------------------------------------------------------------------------- */
/*                                   Header                                   */
/* -------------------------------------------------------------------------- */

function PdfHeader({
  content,
  design,
  palette,
  summary,
}: {
  content: ResumeContent;
  design: Design;
  palette: Palette;
  summary?: Section;
}) {
  const p = content.personal;
  const base = design.fontSize.base;
  const nameSize = base + design.fontSize.fullNameOffset;
  const bodyFont = `Rv ${design.font.body}`;
  const nameFont = `Rv ${design.font.name === 'same' ? design.font.body : design.font.name}`;
  const align = design.header.textAlign;
  const nameColor = accent(design, 'name', palette.text, palette);
  const jobColor = accent(design, 'jobTitle', palette.text, palette);
  const linkColor = design.linkStyle.blue ? '#2563EB' : palette.text;

  const photoVisible = !!p.photo && design.photo.show;
  const dims = PHOTO_SIZES[design.photo.size] * 0.75;
  const portrait = design.photo.shape === 'portrait' || design.photo.shape === 'portraitRounded';
  const photoW = portrait ? dims * 0.82 : dims;
  const photoH = dims;
  const radius =
    design.photo.shape === 'round' ? dims / 2 : design.photo.shape === 'square' ? 0 : design.photo.shape === 'portrait' ? 2 : 9;

  const photo = photoVisible ? (
    <Image
      src={p.photo as string}
      style={{
        width: photoW,
        height: photoH,
        borderRadius: radius,
        objectFit: 'cover',
        marginRight: design.photo.position === 'left' ? 12 : 0,
        marginLeft: design.photo.position === 'right' ? 12 : 0,
        marginBottom: design.photo.position === 'top' ? 8 : 0,
      }}
    />
  ) : null;

  const details: { key: string; text: string; href?: string }[] = [];
  if (p.email.trim()) details.push({ key: 'email', text: p.email, href: `mailto:${p.email}` });
  if (p.phone.trim()) details.push({ key: 'phone', text: p.phone, href: `tel:${p.phone}` });
  if (design.header.advanced.showLocation && p.address.trim()) details.push({ key: 'address', text: p.address });
  content.links
    .filter((l: PersonalLink) => l.value.trim())
    .forEach((l) =>
      details.push({
        key: `link-${l.id}`,
        text: design.linkStyle.advanced.showLabel ? l.label.trim() || l.value : l.value,
        href: normalizeUrl(l.value),
      }),
    );

  const sep = design.header.detailsArrangement === 'bar' ? '  |  ' : '  •  ';
  const detailNodes = details.map((d, i) => {
    const isLink = d.key.startsWith('link-');
    const color = isLink ? linkColor : palette.text;
    const decoration = isLink && design.linkStyle.underline ? 'underline' : 'none';
    return (
      <Text key={d.key} style={{ color, fontSize: Math.max(7, base - 0.5), fontFamily: bodyFont }}>
        {i > 0 ? <Text style={{ color: palette.subtle }}>{sep}</Text> : null}
        {d.href ? (
          <Link src={d.href} style={{ color, textDecoration: decoration }}>
            {d.text}
          </Link>
        ) : (
          d.text
        )}
      </Text>
    );
  });

  const identity = (
    <View style={{ flexGrow: 1, flexShrink: 1, alignItems: align === 'center' ? 'center' : 'flex-start' }}>
      {p.fullName.trim() ? (
        <Text
          style={{
            fontFamily: nameFont,
            fontSize: nameSize,
            fontWeight: 700,
            color: nameColor,
            textAlign: align,
            lineHeight: 1.1,
          }}
        >
          {p.fullName}
        </Text>
      ) : null}
      {design.header.advanced.showJobTitle && p.jobTitle.trim() ? (
        <Text
          style={{
            marginTop: 3,
            fontFamily: bodyFont,
            fontSize: base + 1.5,
            fontWeight: 700,
            color: jobColor,
            textAlign: align,
          }}
        >
          {p.jobTitle}
        </Text>
      ) : null}
      {detailNodes.length > 0 ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: align === 'center' ? 'center' : 'flex-start',
            marginTop: 4,
          }}
        >
          {detailNodes}
        </View>
      ) : null}
      {summary && summary.entries.some((e) => e.description.trim()) ? (
        <View style={{ marginTop: 8, alignSelf: 'stretch' }}>
          {design.sectionOptions.summary.showHeading ? (
            <PdfHeading title={summary.title} design={design} palette={palette} />
          ) : null}
          {summary.entries
            .filter((e) => e.description.trim())
            .map((e) => (
              <Text
                key={e.id}
                style={{
                  fontFamily: bodyFont,
                  fontSize: base,
                  color: palette.text,
                  lineHeight: design.spacing.lineHeight,
                  textAlign: e.descriptionAlign || align,
                }}
              >
                {renderRichTextPdf(e.description)}
              </Text>
            ))}
        </View>
      ) : null}
    </View>
  );

  if (photoVisible && design.photo.position === 'top') {
    return (
      <View style={{ alignItems: align === 'center' ? 'center' : 'flex-start', marginBottom: 10 }}>
        {photo}
        {identity}
      </View>
    );
  }
  if (photoVisible) {
    return (
      <View style={{ flexDirection: design.photo.position === 'left' ? 'row' : 'row-reverse', alignItems: 'center', marginBottom: 10 }}>
        {photo}
        {identity}
      </View>
    );
  }
  return (
    <View
      style={{
        marginBottom: 10,
        padding: palette.headerBg !== 'transparent' ? 9 : 0,
        backgroundColor: palette.headerBg !== 'transparent' ? palette.headerBg : undefined,
        borderRadius: palette.headerBg !== 'transparent' ? 3 : 0,
      }}
    >
      {identity}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 Heading                                    */
/* -------------------------------------------------------------------------- */

function PdfHeading({ title, design, palette }: { title: string; design: Design; palette: Palette }) {
  const color = accent(design, 'headings', palette.text, palette);
  const line = design.colors.apply.headingLine ? palette.accent : hexToRgba(palette.text, 0.28);
  const size = design.fontSize.base + design.fontSize.headingsOffset;
  const text = design.headings.capitalization === 'uppercase' ? title.toUpperCase() : title;
  const style = design.headings.style;
  const textStyle = {
    fontFamily: `Rv ${design.font.body}`,
    fontSize: size,
    fontWeight: 700 as const,
    color,
    letterSpacing: design.headings.capitalization === 'uppercase' ? 0.5 : 0,
  };
  if (style === 'underline') {
    return (
      <View style={{ marginBottom: 5 }}>
        <Text style={textStyle}>{text}</Text>
        <View style={{ height: 1, backgroundColor: line, marginTop: 2.5 }} />
      </View>
    );
  }
  if (style === 'bar') {
    return (
      <View style={{ marginBottom: 5, borderLeftWidth: 2.6, borderLeftColor: line, paddingLeft: 5 }}>
        <Text style={textStyle}>{text}</Text>
      </View>
    );
  }
  if (style === 'shortLine') {
    return (
      <View style={{ marginBottom: 5, flexDirection: 'row', alignItems: 'center' }}>
        <Text style={textStyle}>{text}</Text>
        <View style={{ width: 22, height: 1.4, backgroundColor: line, marginLeft: 6 }} />
      </View>
    );
  }
  if (style === 'dots') {
    return (
      <View style={{ marginBottom: 5, flexDirection: 'row', alignItems: 'center' }}>
        <Text style={textStyle}>{text}</Text>
        <Text style={{ color: line, fontSize: size * 0.8, marginLeft: 4 }}> •••</Text>
      </View>
    );
  }
  return (
    <View style={{ marginBottom: 5 }}>
      <Text style={textStyle}>{text}</Text>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Section bodies                                */
/* -------------------------------------------------------------------------- */

function rangeText(e: Entry, design: Design): string {
  const start = formatResumeDate(e.startDate, design);
  const end = formatResumeDate(e.endDate, design);
  if (start && end) return `${start} – ${end}`;
  if (start) return `${start} – Present`;
  return end;
}

function PdfList({
  section,
  design,
  palette,
  narrow,
}: {
  section: Section;
  design: Design;
  palette: Palette;
  narrow: boolean;
}) {
  const opts =
    section.type === 'certificates'
      ? design.sectionOptions.certificates
      : section.type === 'languages'
        ? design.sectionOptions.languages
        : section.type === 'interests'
          ? design.sectionOptions.interests
          : design.sectionOptions.skills;
  const base = design.fontSize.base;
  const bodyFont = `Rv ${design.font.body}`;
  const bars = accent(design, 'bars', palette.text, palette);
  const dateColor = accent(design, 'dates', palette.subtle, palette);
  const isCert = section.type === 'certificates';
  const listDate = (e: Entry) => {
    if (!isCert) return '';
    const s = formatResumeDate(e.startDate, design);
    const en = formatResumeDate(e.endDate, design);
    return s && en ? `${s} – ${en}` : en || s;
  };
  const gap = opts.rowSpacing === 'spacious' ? 5 : 2;

  const titleText = (e: Entry) => {
    const sep =
      opts.subinfo === 'dash' ? ' – ' : opts.subinfo === 'bracket' ? ' (' : ': ';
    const suffix = opts.subinfo === 'bracket' ? ')' : '';
    return (
      <>
        <Text style={{ fontWeight: 700 }}>{e.title}</Text>
        {e.subtitle ? `${sep}${e.subtitle}${suffix}` : ''}
      </>
    );
  };

  if (opts.display === 'compact') {
    return (
      <Text style={{ fontFamily: bodyFont, fontSize: base, color: palette.text, lineHeight: design.spacing.lineHeight }}>
        {section.entries.map((e, i) => (
          <Text key={e.id}>
            {i > 0 ? <Text style={{ color: bars }}>  •  </Text> : null}
            {titleText(e)}
            {isCert && listDate(e) ? <Text style={{ color: dateColor, fontSize: base - 1 }}> ({listDate(e)})</Text> : null}
          </Text>
        ))}
      </Text>
    );
  }

  if (opts.display === 'bubble') {
    const bg = design.colors.apply.bars ? hexToRgba(palette.accent, 0.12) : hexToRgba(palette.text, 0.07);
    return (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {section.entries.map((e) => (
          <View
            key={e.id}
            style={{
              backgroundColor: bg,
              borderRadius: 20,
              paddingVertical: 2,
              paddingHorizontal: 7,
              marginRight: 4,
              marginBottom: 4,
            }}
          >
            <Text style={{ fontFamily: bodyFont, fontSize: base - 0.3, color: palette.text }}>
              {titleText(e)}
            </Text>
          </View>
        ))}
      </View>
    );
  }

  if (opts.display === 'grid') {
    const width = narrow ? '100%' : '50%';
    return (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {section.entries.map((e) => (
          <View key={e.id} style={{ width, paddingRight: 8, marginBottom: gap + 1, flexDirection: 'row' }}>
            {opts.startBullets ? <Text style={{ color: bars, marginRight: 4, fontSize: base }}>•</Text> : null}
            <View style={{ flexShrink: 1 }}>
              <Text style={{ fontFamily: bodyFont, fontSize: base, color: palette.text }}>{titleText(e)}</Text>
              {isCert && listDate(e) ? (
                <Text style={{ fontFamily: bodyFont, fontSize: base - 1, color: dateColor }}>{listDate(e)}</Text>
              ) : null}
            </View>
          </View>
        ))}
      </View>
    );
  }

  if (opts.display === 'level') {
    return (
      <View>
        {section.entries.map((e) => {
          const level = Math.max(0, Math.min(5, e.level ?? 0));
          return (
            <View key={e.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: gap + 1 }}>
              <View style={{ flexDirection: 'row', flexShrink: 1 }}>
                {opts.startBullets ? <Text style={{ color: bars, marginRight: 4, fontFamily: bodyFont, fontSize: base }}>•</Text> : null}
                <Text style={{ fontFamily: bodyFont, fontSize: base, color: palette.text }}>{titleText(e)}</Text>
              </View>
              <Text style={{ fontFamily: bodyFont, fontSize: base + 0.5, color: bars, letterSpacing: 1 }}>
                {'●'.repeat(level)}
                <Text style={{ color: hexToRgba(palette.text, 0.18) }}>{'●'.repeat(5 - level)}</Text>
              </Text>
            </View>
          );
        })}
      </View>
    );
  }

  // rows
  return (
    <View>
      {section.entries.map((e) => (
        <View key={e.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: gap + 1 }}>
          <View style={{ flexDirection: 'row', flexShrink: 1, paddingRight: 8 }}>
            {opts.startBullets ? <Text style={{ color: bars, marginRight: 4, fontFamily: bodyFont, fontSize: base }}>•</Text> : null}
            <Text style={{ fontFamily: bodyFont, fontSize: base, color: palette.text, lineHeight: design.spacing.lineHeight }}>{titleText(e)}</Text>
          </View>
          {isCert && listDate(e) ? (
            <Text style={{ fontFamily: bodyFont, fontSize: base - 1, color: dateColor, flexShrink: 0 }}>{listDate(e)}</Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}

function PdfStandard({
  section,
  design,
  palette,
  narrow,
}: {
  section: Section;
  design: Design;
  palette: Palette;
  narrow: boolean;
}) {
  const base = design.fontSize.base;
  const titleSize = base + design.fontSize.entryHeaderOffset;
  const bodyFont = `Rv ${design.font.body}`;
  const el = design.entryLayout;
  const adv = el.advanced;
  const titleColor = accent(design, 'entryTitle', palette.text, palette);
  const subColor = accent(design, 'entrySubtitle', palette.text, palette);
  const dateColor = accent(design, 'dates', palette.subtle, palette);
  const linkColor = design.linkStyle.blue ? '#2563EB' : palette.text;
  const swapped =
    (section.type === 'experience' && design.sectionOptions.experience.order === 'employerTitle') ||
    (section.type === 'education' && design.sectionOptions.education.order === 'schoolDegree');
  const entryGap = 5 + design.spacing.elementSpacing * 1.8;

  const titleStyle = {
    fontFamily: bodyFont,
    fontSize: titleSize,
    fontWeight: 700 as const,
    color: titleColor,
    textTransform: (adv.uppercaseTitles ? 'uppercase' : 'none') as 'uppercase' | 'none',
  };
  const subStyle = {
    fontFamily: bodyFont,
    fontSize: titleSize,
    fontWeight: 400 as const,
    color: subColor,
  };
  const dateStyle = {
    fontFamily: bodyFont,
    fontSize: base,
    color: dateColor,
    fontWeight: 400 as const,
  };
  const descStyle = {
    fontFamily: bodyFont,
    fontSize: base,
    color: palette.text,
    lineHeight: design.spacing.lineHeight,
    marginTop: 2,
  };

  return (
    <View>
      {section.entries.map((e) => {
        const primary = (swapped ? e.subtitle : e.title).trim();
        const secondary = (swapped ? e.title : e.subtitle).trim();
        const dates = rangeText(e, design);
        const loc = adv.showLocation ? e.location.trim() : '';
        const meta = [dates, loc].filter(Boolean).join(' · ');

        const titleBlock =
          el.subtitlePlacement === 'sameLine' && primary && secondary ? (
            <Text style={{ fontFamily: bodyFont, fontSize: titleSize, color: titleColor }}>
              <Text style={{ fontWeight: 700, color: titleColor }}>{primary}</Text>
              <Text style={{ fontWeight: 400, color: subColor }}>{` — ${secondary}`}</Text>
            </Text>
          ) : (
            <View>
              {primary ? <Text style={titleStyle}>{primary}</Text> : null}
              {secondary ? <Text style={subStyle}>{secondary}</Text> : null}
            </View>
          );

        const hasTech = Boolean(e.techStack && e.techStack.trim());
        const hasMentor = Boolean(e.mentor && e.mentor.trim());
        const hasScore = Boolean(e.score && e.score.trim());
        const descBlock =
          adv.showDescriptions && (e.description.trim() || hasTech || hasMentor || hasScore || e.url) ? (
            <View>
              {hasScore ? (
                <Text style={{ ...descStyle, fontSize: base - 0.2, color: palette.text }}>
                  {e.score!.trim()}
                </Text>
              ) : null}
              {hasTech ? (
                <Text style={{ ...descStyle, fontSize: base - 0.3, color: palette.subtle }}>
                  <Text style={{ fontWeight: 700, color: palette.text }}>Tech stack: </Text>
                  {e.techStack!.trim()}
                </Text>
              ) : null}
              {e.description.trim() ? (
                <Text style={{ ...descStyle, textAlign: e.descriptionAlign || 'left' }}>
                  {renderRichTextPdf(e.description)}
                </Text>
              ) : null}
              {hasMentor ? (
                <Text style={{ ...descStyle, fontSize: base - 0.3, color: palette.subtle }}>
                  <Text style={{ fontWeight: 700, color: palette.text }}>Guide / Mentor: </Text>
                  {e.mentor!.trim()}
                </Text>
              ) : null}
              {e.url && e.url.trim() ? (
                <Link
                  src={normalizeUrl(e.url)}
                  style={{
                    fontFamily: bodyFont,
                    fontSize: base - 0.3,
                    color: linkColor,
                    marginTop: 2,
                    textDecoration: design.linkStyle.underline ? 'underline' : 'none',
                  }}
                >
                  {e.url}
                </Link>
              ) : null}
            </View>
          ) : null;

        if (el.structure === 'columns' && !narrow) {
          return (
            <View key={e.id} style={{ flexDirection: 'row', marginBottom: entryGap }}>
              <View style={{ width: '36%', paddingRight: 10 }}>
                {titleBlock}
                {meta ? <Text style={{ ...dateStyle, marginTop: 2, fontSize: base - 0.5 }}>{meta}</Text> : null}
              </View>
              <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0 }}>{descBlock}</View>
            </View>
          );
        }

        const headerRow =
          el.datePosition === 'left' ? (
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              {meta ? <Text style={{ ...dateStyle, marginRight: 10, maxWidth: '32%' }}>{meta}</Text> : null}
              <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0 }}>{titleBlock}</View>
            </View>
          ) : el.datePosition === 'split' ? (
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <Text style={{ ...dateStyle, width: '22%' }}>{formatResumeDate(e.startDate, design)}</Text>
              <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0 }}>{titleBlock}</View>
              <Text style={{ ...dateStyle, textAlign: 'right', maxWidth: '25%' }}>
                {formatResumeDate(e.endDate, design) || (e.startDate ? 'Present' : '')}
              </Text>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, paddingRight: 10 }}>{titleBlock}</View>
              {meta ? <Text style={{ ...dateStyle, textAlign: 'right', maxWidth: '40%' }}>{meta}</Text> : null}
            </View>
          );

        return (
          <View key={e.id} style={{ marginBottom: entryGap }}>
            {headerRow}
            {descBlock}
          </View>
        );
      })}
    </View>
  );
}

function PdfSection({
  section,
  design,
  palette,
  narrow,
}: {
  section: Section;
  design: Design;
  palette: Palette;
  narrow: boolean;
}) {
  let showHeading = true;
  if (section.type === 'summary' && !design.sectionOptions.summary.showHeading) showHeading = false;
  if (section.type === 'declaration' && !design.sectionOptions.declaration.showHeading) showHeading = false;
  const base = design.fontSize.base;
  const bodyFont = `Rv ${design.font.body}`;
  const gap = 8 + design.spacing.elementSpacing * 2.2;

  let body: ReactNode;
  if (section.type === 'summary' || section.type === 'declaration') {
    body = (
      <View>
        {section.entries.map((e) =>
          e.description.trim() ? (
            <Text
              key={e.id}
              style={{
                fontFamily: bodyFont,
                fontSize: base,
                color: palette.text,
                lineHeight: design.spacing.lineHeight,
                marginBottom: 2,
                textAlign: e.descriptionAlign || 'left',
              }}
            >
              {renderRichTextPdf(e.description)}
            </Text>
          ) : null,
        )}
      </View>
    );
  } else if (['skills', 'languages', 'certificates', 'interests'].includes(section.type)) {
    body = <PdfList section={section} design={design} palette={palette} narrow={narrow} />;
  } else {
    body = <PdfStandard section={section} design={design} palette={palette} narrow={narrow} />;
  }

  return (
    <View style={{ marginBottom: gap }}>
      {showHeading && section.title.trim() ? <PdfHeading title={section.title} design={design} palette={palette} /> : null}
      {body}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Page                                     */
/* -------------------------------------------------------------------------- */

function PdfPageContent({
  content,
  design,
  tokens,
  pageIndex,
  palette,
}: {
  content: ResumeContent;
  design: Design;
  tokens: string[];
  pageIndex: number;
  palette: Palette;
}) {
  const secMap = new Map(content.sections.map((s) => [s.id, s]));
  const summary = content.sections.find((s) => s.type === 'summary' && s.visible);
  const summaryInHeader = design.sectionOptions.summary.inHeader && !!summary;
  const sections = tokens
    .filter((t) => t !== 'personal' && !t.startsWith('pagebreak:'))
    .map((id) => secMap.get(id))
    .filter((s): s is Section => Boolean(s) && s!.visible && !(s!.type === 'summary' && summaryInHeader));
  const base = design.fontSize.base;
  const gap = 8 + design.spacing.elementSpacing * 2.2;
  const p = content.personal;
  const links = content.links.some((l) => l.value.trim());
  const headerExists =
    pageIndex === 0 &&
    Boolean(p.fullName || p.jobTitle || p.email || p.phone || p.address || (p.photo && design.photo.show) || links || (summaryInHeader && summary?.entries.some((e) => e.description.trim())));

  const header = headerExists ? (
    <PdfHeader content={content} design={design} palette={palette} summary={summaryInHeader ? summary : undefined} />
  ) : null;

  const twoCol = design.columns !== 'one';
  const headerTop = design.headerPosition === 'top' || design.columns === 'mix';
  const headerSide = !headerTop && headerExists ? (design.headerPosition === 'right' ? 'right' : 'left') : null;
  const leftPct = Math.min(78, Math.max(22, design.columnWidthLeft));
  const colGap = 18;

  if (!twoCol) {
    if (headerSide) {
      const body = (
        <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0 }}>
          {sections.map((s) => (
            <PdfSection key={s.id} section={s} design={design} palette={palette} narrow={false} />
          ))}
        </View>
      );
      return (
        <View style={{ flexDirection: 'row' }}>
          {headerSide === 'left' ? (
            <>
              <View style={{ width: '34%', paddingRight: colGap }}>{header}</View>
              {body}
            </>
          ) : (
            <>
              {body}
              <View style={{ width: '34%', paddingLeft: colGap }}>{header}</View>
            </>
          )}
        </View>
      );
    }
    return (
      <View>
        {header}
        {sections.map((s) => (
          <PdfSection key={s.id} section={s} design={design} palette={palette} narrow={false} />
        ))}
      </View>
    );
  }

  const left = sections.filter((s) => s.column === 'left');
  const right = sections.filter((s) => s.column !== 'left');
  const leftNarrow = leftPct < 47;
  const rightNarrow = 100 - leftPct < 47;

  const leftCol = (
    <View style={{ width: `${leftPct}%`, paddingRight: colGap / 2 }}>
      {headerSide === 'left' ? header : null}
      {left.map((s) => (
        <PdfSection key={s.id} section={s} design={design} palette={palette} narrow={leftNarrow} />
      ))}
    </View>
  );
  const rightCol = (
    <View style={{ width: `${100 - leftPct}%`, paddingLeft: colGap / 2 }}>
      {headerSide === 'right' ? header : null}
      {right.map((s) => (
        <PdfSection key={s.id} section={s} design={design} palette={palette} narrow={rightNarrow} />
      ))}
    </View>
  );

  return (
    <View>
      {!headerSide ? header : null}
      <View style={{ flexDirection: 'row' }}>
        {leftCol}
        {rightCol}
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                PDF Document                                */
/* -------------------------------------------------------------------------- */

export function PdfResume({ content, design }: { content: ResumeContent; design: Design }) {
  registerFonts();
  const palette = getPalette(design);
  const pages = buildPages(content, design);
  const base = design.fontSize.base;
  const bodyFont = `Rv ${design.font.body}`;
  const padLR = design.spacing.marginLR * PT_PER_MM;
  const padTB = design.spacing.marginTB * PT_PER_MM;
  const footerVisible = design.footer.name || design.footer.email || design.footer.pageNumbers;
  const pageSize: 'A4' | [number, number] = design.pageFormat === 'A4' ? 'A4' : [612, 792];

  return (
    <Document title={content.personal.fullName || 'Resume'} author={content.personal.fullName || ''} creator="FlowCV Clone">
      {pages.map((group, i) => (
        <Page
          key={i}
          size={pageSize}
          wrap
          style={{
            paddingTop: padTB,
            paddingBottom: padTB + (footerVisible ? 14 : 0),
            paddingLeft: padLR + (palette.border ? 6 : 0),
            paddingRight: padLR + (palette.border ? 6 : 0),
            backgroundColor: palette.pageBg,
            color: palette.text,
            fontFamily: bodyFont,
            fontSize: base,
            lineHeight: design.spacing.lineHeight,
          }}
        >
          {palette.isImage ? (
            <View
              fixed
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: '#18181B',
              }}
            >
              {palette.image ? (
                <Image
                  src={palette.image}
                  style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, objectFit: 'cover' }}
                />
              ) : null}
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: 'rgba(9,9,11,0.72)',
                }}
              />
            </View>
          ) : null}
          {palette.border ? (
            <View
              fixed
              style={{
                position: 'absolute',
                top: 10,
                left: 10,
                right: 10,
                bottom: 10,
                borderWidth: 8,
                borderColor: palette.border,
              }}
            />
          ) : null}
          <PdfPageContent content={content} design={design} tokens={group.tokens} pageIndex={i} palette={palette} />
          {footerVisible ? (
            <View
              fixed
              style={{
                position: 'absolute',
                bottom: Math.max(14, padTB * 0.45),
                left: padLR,
                right: padLR,
                paddingTop: 4,
                borderTopWidth: design.footer.advanced.divider ? 0.75 : 0,
                borderTopColor: hexToRgba(palette.text, 0.22),
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontFamily: bodyFont,
                fontSize: Math.max(6.5, base - 1.6),
                color: palette.subtle,
              }}
            >
              <View style={{ flexDirection: 'row' }}>
                {design.footer.name && content.personal.fullName ? <Text>{content.personal.fullName}</Text> : null}
                {design.footer.name && content.personal.fullName && design.footer.email && content.personal.email ? (
                  <Text>{'   '}</Text>
                ) : null}
                {design.footer.email && content.personal.email ? <Text>{content.personal.email}</Text> : null}
              </View>
              {design.footer.pageNumbers ? (
                <Text render={({ pageNumber, totalPages }: { pageNumber: number; totalPages: number }) => `Page ${pageNumber} of ${totalPages}`} />
              ) : null}
            </View>
          ) : null}
        </Page>
      ))}
    </Document>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Public API                                  */
/* -------------------------------------------------------------------------- */

export async function buildResumePdfBlob(content: ResumeContent, design: Design): Promise<Blob> {
  registerFonts();
  return pdf(<PdfResume content={content} design={design} />).toBlob();
}

export async function downloadResumePdf(content: ResumeContent, design: Design, title: string): Promise<void> {
  const blob = await buildResumePdfBlob(content, design);
  downloadBlob(blob, `${sanitizeFilename(title || 'Resume')}.pdf`);
}

export { separatorFor };
