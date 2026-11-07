import { storedScale } from "./import.ts";

/**
 * PDF as an underlay (docs/PDF_UNTERLAGE.md): a page is rendered with pdf.js and stored as an
 * ordinary image underlay. Its paper size gives the scale, so a plan at 1:100 lands at its true
 * size without a dpi.
 */

/** Resolution a page is rendered at, before the stored limits (16 million pixels). */
export const PDF_IMPORT_DPI = 200;
/** Resolutions to choose from (P2): 150 for a quick look, 300 for fine lines. */
export const PDF_DPI_CHOICES = [150, 200, 300] as const;
/** Pages that get a preview; a longer file is chosen by number. */
export const PDF_THUMBNAIL_PAGES = 24;
const MM_PER_POINT = 25.4 / 72;

/** A PDF starts with "%PDF-", the specification allows up to 1024 bytes before it. */
export function isPdf(bytes: Uint8Array): boolean {
  const head = bytes.subarray(0, 1024 + 5);
  for (let i = 0; i + 5 <= head.length; i++)
    if (
      head[i] === 0x25 &&
      head[i + 1] === 0x50 &&
      head[i + 2] === 0x44 &&
      head[i + 3] === 0x46 &&
      head[i + 4] === 0x2d
    )
      return true;
  return false;
}

/** Points of the page per pixel of the raster: `dpi`, scaled down to the stored limits. */
export function pdfRenderScale(widthPt: number, heightPt: number, dpi = PDF_IMPORT_DPI): number {
  const nominal = dpi / 72;
  return nominal * storedScale(widthPt * nominal, heightPt * nominal);
}

/** Paper size in millimetres from points. */
export function paperMm(widthPt: number, heightPt: number) {
  return { widthMm: widthPt * MM_PER_POINT, heightMm: heightPt * MM_PER_POINT };
}

const ISO_A = [
  ["A0", 841, 1189],
  ["A1", 594, 841],
  ["A2", 420, 594],
  ["A3", 297, 420],
  ["A4", 210, 297],
] as const;

/** "A3 quer" for an ISO A sheet within 2 mm, otherwise empty. */
export function paperName(widthMm: number, heightMm: number): string {
  for (const [name, short, long] of ISO_A) {
    if (Math.abs(widthMm - short) <= 2 && Math.abs(heightMm - long) <= 2) return `${name} hoch`;
    if (Math.abs(widthMm - long) <= 2 && Math.abs(heightMm - short) <= 2) return `${name} quer`;
  }
  return "";
}

/** The parts of a pdf.js document this import uses; the browser and the tests pass their own. */
export type PdfDocumentLike = { numPages: number; getPage(page: number): Promise<PdfPageLike> };
type PdfViewportLike = { width: number; height: number };
export type PdfPageLike = {
  getViewport(options: { scale: number }): PdfViewportLike;
  render(options: { canvas: never; viewport: never; background: string }): {
    promise: Promise<unknown>;
  };
  cleanup(): unknown;
};

/** Paper of a page and the page count, without rendering. */
export async function pdfPageInfo(document_: PdfDocumentLike, page: number) {
  const pages = document_.numPages;
  if (!Number.isInteger(page) || page < 1 || page > pages)
    throw new Error(`Seite ${page} gibt es nicht (1–${pages}).`);
  const pdfPage = await document_.getPage(page);
  const base = pdfPage.getViewport({ scale: 1 });
  return { pdfPage, pages, base, paper: paperMm(base.width, base.height) };
}

/**
 * Renders a page on white at `dpi`, within the stored limits, rotation of the page applied.
 * `scale` is the points-to-pixels factor, so a test can find a millimetre on the raster.
 */
export async function rasterizePdfPage<C extends { width: number; height: number }>(
  document_: PdfDocumentLike,
  page: number,
  dpi: number,
  createCanvas: (width: number, height: number) => C,
) {
  const { pdfPage, pages, base, paper } = await pdfPageInfo(document_, page);
  const scale = pdfRenderScale(base.width, base.height, dpi);
  const viewport = pdfPage.getViewport({ scale });
  const canvas = createCanvas(
    Math.max(1, Math.floor(viewport.width)),
    Math.max(1, Math.floor(viewport.height)),
  );
  try {
    await pdfPage.render({
      canvas: canvas as never,
      viewport: viewport as never,
      background: "white",
    }).promise;
  } finally {
    pdfPage.cleanup();
  }
  return { canvas, page, pages, paper, scale };
}

/** Points-to-pixels factor of a preview at most `box` pixels on its longer side. */
export function thumbnailScale(widthPt: number, heightPt: number, box = 96): number {
  return box / Math.max(widthPt, heightPt);
}
