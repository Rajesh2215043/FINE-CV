import type { ReactNode } from 'react';

export type TextAlignMode = 'left' | 'center' | 'right' | 'justify';

export interface RichRun {
  text: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
}

/**
 * Lightweight, safe inline parser for:
 *   **bold**
 *   *italic*
 *   <u>underline</u>
 * Supports nesting and leaves unmatched markers as plain text.
 */
export function parseRichText(input: string): RichRun[] {
  if (!input) return [];
  const runs: RichRun[] = [];
  const tokenRe = /(\*\*|<u>|<\/u>|\*)/g;
  const parts = input.split(tokenRe);

  let bold = false;
  let italic = false;
  let underline = false;

  const pushText = (text: string) => {
    if (!text) return;
    const prev = runs[runs.length - 1];
    if (prev && prev.bold === bold && prev.italic === italic && prev.underline === underline) {
      prev.text += text;
    } else {
      runs.push({ text, bold, italic, underline });
    }
  };

  for (const part of parts) {
    if (part === '**') {
      bold = !bold;
    } else if (part === '*') {
      italic = !italic;
    } else if (part === '<u>') {
      underline = true;
    } else if (part === '</u>') {
      underline = false;
    } else {
      pushText(part);
    }
  }

  return runs;
}

/** Render formatted description text for HTML/React preview. */
export function renderRichTextHtml(input: string): ReactNode {
  const runs = parseRichText(input);
  if (!runs.length) return null;
  return runs.map((run, i) => {
    let node: ReactNode = run.text;
    if (run.bold) node = <strong style={{ fontWeight: 700 }}>{node}</strong>;
    if (run.italic) node = <em style={{ fontStyle: 'italic' }}>{node}</em>;
    if (run.underline) node = <u style={{ textDecoration: 'underline', textUnderlineOffset: 2 }}>{node}</u>;
    return <span key={i}>{node}</span>;
  });
}

/**
 * Wrap or unwrap the current textarea selection with a formatting marker.
 * Returns the updated text and new selection range.
 */
export function toggleMarkerSelection(
  value: string,
  start: number,
  end: number,
  openTag: string,
  closeTag: string,
  placeholder: string,
): { nextValue: string; nextStart: number; nextEnd: number } {
  const selected = value.slice(start, end);

  // If the selection itself is already wrapped, unwrap it.
  if (
    selected.startsWith(openTag) &&
    selected.endsWith(closeTag) &&
    selected.length >= openTag.length + closeTag.length
  ) {
    const inner = selected.slice(openTag.length, selected.length - closeTag.length);
    return {
      nextValue: value.slice(0, start) + inner + value.slice(end),
      nextStart: start,
      nextEnd: start + inner.length,
    };
  }

  // If the characters immediately around the selection are the markers, unwrap them.
  const before = value.slice(Math.max(0, start - openTag.length), start);
  const after = value.slice(end, end + closeTag.length);
  if (before === openTag && after === closeTag) {
    return {
      nextValue: value.slice(0, start - openTag.length) + selected + value.slice(end + closeTag.length),
      nextStart: start - openTag.length,
      nextEnd: end - openTag.length,
    };
  }

  // Otherwise wrap the selection (or insert placeholder text if collapsed).
  const inner = selected || placeholder;
  const wrapped = `${openTag}${inner}${closeTag}`;
  return {
    nextValue: value.slice(0, start) + wrapped + value.slice(end),
    nextStart: start + openTag.length,
    nextEnd: start + openTag.length + inner.length,
  };
}

/**
 * Toggle bullet prefixes ("• ") on every line touched by the current selection.
 */
export function toggleBulletSelection(
  value: string,
  start: number,
  end: number,
): { nextValue: string; nextStart: number; nextEnd: number } {
  const lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  let lineEnd = value.indexOf('\n', end);
  if (lineEnd === -1) lineEnd = value.length;

  const block = value.slice(lineStart, lineEnd);
  const lines = block.split('\n');
  const bulletRe = /^\s*[•*-]\s+/;
  const allBulleted = lines.every((l) => !l.trim() || bulletRe.test(l));

  const nextLines = lines.map((line) => {
    if (!line.trim()) return line;
    if (allBulleted) return line.replace(bulletRe, '');
    return bulletRe.test(line) ? line : `• ${line}`;
  });

  const nextBlock = nextLines.join('\n');
  return {
    nextValue: value.slice(0, lineStart) + nextBlock + value.slice(lineEnd),
    nextStart: lineStart,
    nextEnd: lineStart + nextBlock.length,
  };
}
