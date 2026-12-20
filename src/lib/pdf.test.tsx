// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest';
import { Font } from '@react-pdf/renderer';
import { blankDefaults, createBlankContent } from './defaults';
import { buildResumePdfBlob } from './pdf';

// @react-pdf resolves `/fonts/...` as a filesystem path in Node. Rewrite the
// registered sources to the same bundled files so the real renderer can run.
const realRegister = Font.register.bind(Font);

interface FontLoad {
  family: string;
  fonts: Array<{ src: string; fontWeight?: number }>;
}

beforeAll(() => {
  Font.register = ((font: FontLoad) => {
    const local = (src: string) =>
      typeof src === 'string' && src.startsWith('/fonts/') ? `${process.cwd()}/public${src}` : src;
    return realRegister({
      ...font,
      fonts: font.fonts.map((f) => ({ ...f, src: local(f.src) })),
    } as Parameters<typeof Font.register>[0]);
  }) as typeof Font.register;
});

// A valid 1x1 transparent PNG.
const PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

function readBlob(blob: Blob): Promise<ArrayBuffer> {
  return blob.arrayBuffer();
}

async function countPaintedImages(blob: Blob): Promise<number> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const data = new Uint8Array(await readBlob(blob));
  const doc = await pdfjs.getDocument({ data, isEvalSupported: false, disableFontFace: true }).promise;
  const page = await doc.getPage(1);
  const ops = await page.getOperatorList();
  await doc.destroy();
  return ops.fnArray.filter(
    (fn) => fn === pdfjs.OPS.paintImageXObject || fn === pdfjs.OPS.paintInlineImageXObject,
  ).length;
}

describe('PDF image backgrounds', () => {
  it('paints the uploaded image background in image palette mode', async () => {
    const design = blankDefaults();
    design.colors.mode = 'image';
    design.colors.image = PNG_DATA_URL;

    const blob = await buildResumePdfBlob(createBlankContent(), design);

    expect(await countPaintedImages(blob)).toBeGreaterThan(0);
  });

  it('paints no background image in solid color mode', async () => {
    const design = blankDefaults();
    design.colors.mode = 'single';

    const blob = await buildResumePdfBlob(createBlankContent(), design);

    expect(await countPaintedImages(blob)).toBe(0);
  });
});
