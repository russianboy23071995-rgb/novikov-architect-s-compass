import type { ImageAsset } from "../../domain/elements/reference/model.ts";
import { IMAGE_IMPORT_FILE_LIMIT, storedScale, storeRaster } from "./import.ts";

/**
 * PDF as an underlay (docs/PDF_UNTERLAGE.md): a page is rendered with pdf.js and stored as an
 * ordinary image underlay. Its paper size gives the scale, so a plan at 1:100 lands at its true
 * size without a dpi.
 */

/** Resolution a page is rendered at, before the stored limits (16 million pixels). */
export const PDF_IMPORT_DPI = 200;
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

export type ImportedPdfPage = {
  asset: ImageAsset;
  /** 1-based page number and page count. */
  page: number;
  pages: number;
  /** Paper size of the page as shown, rotation applied. */
  paper: { widthMm: number; heightMm: number };
};

/**
 * Renders one page of a PDF into a stored underlay raster. pdf.js loads only here, with its
 * worker, so the app does not carry it until a PDF is chosen.
 */
export async function importPdfPage(
  file: File,
  id: string,
  { page = 1, dpi = PDF_IMPORT_DPI }: { page?: number; dpi?: number } = {},
): Promise<ImportedPdfPage> {
  if (file.size > IMAGE_IMPORT_FILE_LIMIT) throw new Error("PDF zu groß (maximal 64 MiB).");
  const data = new Uint8Array(await file.arrayBuffer());
  if (!isPdf(data)) throw new Error("Keine PDF-Datei.");
  const pdfjs = await import("pdfjs-dist");
  const { default: workerSrc } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
  const task = pdfjs.getDocument({ data, enableXfa: false });
  try {
    const document_ = await task.promise.catch(() => {
      throw new Error("PDF lässt sich nicht lesen (beschädigt oder verschlüsselt).");
    });
    const pages = document_.numPages;
    if (!Number.isInteger(page) || page < 1 || page > pages)
      throw new Error(`Seite ${page} gibt es nicht (1–${pages}).`);
    const pdfPage = await document_.getPage(page);
    const base = pdfPage.getViewport({ scale: 1 });
    const viewport = pdfPage.getViewport({ scale: pdfRenderScale(base.width, base.height, dpi) });
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    await pdfPage.render({ canvas, viewport, background: "white" }).promise;
    const asset = storeRaster(canvas, id);
    canvas.width = canvas.height = 0;
    return { asset, page, pages, paper: paperMm(base.width, base.height) };
  } finally {
    await task.destroy();
  }
}
