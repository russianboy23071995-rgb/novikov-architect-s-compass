import type { ImageAsset } from "../../domain/elements/reference/model.ts";
import { IMAGE_IMPORT_FILE_LIMIT, storeRaster } from "./import.ts";
import {
  isPdf,
  pdfPageInfo,
  rasterizePdfPage,
  thumbnailScale,
  type PdfDocumentLike,
} from "./pdf.ts";
import { readPdfPageVectors, type PdfPageVectors } from "../pdf-vectors/extract.ts";

/**
 * The browser side of the PDF underlay (docs/PDF_UNTERLAGE.md). pdf.js, its worker, the
 * standard fonts and the image decoders load only once a PDF is chosen; all of them come from
 * the installed package, nothing from the network.
 */

// Files of the package, bundled as assets and loaded on demand (P2).
const fonts = import.meta.glob("/node_modules/pdfjs-dist/standard_fonts/*.{pfb,ttf}", {
  query: "?url",
  import: "default",
}) as Record<string, () => Promise<string>>;
const decoders = import.meta.glob("/node_modules/pdfjs-dist/wasm/{openjpeg,jbig2}.wasm", {
  query: "?url",
  import: "default",
}) as Record<string, () => Promise<string>>;

/** pdf.js asks this for fonts and decoders instead of fetching from a folder URL. */
class BundledData {
  async fetch({ kind, filename }: { kind: string; filename: string }): Promise<Uint8Array> {
    const table =
      kind === "standardFontDataUrl"
        ? { files: fonts, folder: "standard_fonts" }
        : kind === "wasmUrl"
          ? { files: decoders, folder: "wasm" }
          : null;
    const load = table?.files[`/node_modules/pdfjs-dist/${table.folder}/${filename}`];
    if (!load) throw new Error(`PDF-Hilfsdatei fehlt: ${filename}`);
    const response = await fetch(await load());
    if (!response.ok) throw new Error(`PDF-Hilfsdatei nicht geladen: ${filename}`);
    return new Uint8Array(await response.arrayBuffer());
  }
}

export type ImportedPdfPage = {
  asset: ImageAsset;
  /** 1-based page number and page count. */
  page: number;
  pages: number;
  /** Paper size of the page as shown, rotation applied. */
  paper: { widthMm: number; heightMm: number };
};

/** An open PDF: render pages and previews until it is closed. */
export type PdfSession = {
  pages: number;
  render(page: number, dpi: number, id: string): Promise<ImportedPdfPage>;
  thumbnail(page: number): Promise<string>;
  /** Lines and texts of a page (docs/PDF_VEKTORIMPORT.md, PV1). */
  vectors(page: number): Promise<PdfPageVectors>;
  close(): Promise<void>;
};

export async function openPdfFile(file: File): Promise<PdfSession> {
  if (file.size > IMAGE_IMPORT_FILE_LIMIT) throw new Error("PDF zu groß (maximal 64 MiB).");
  const data = new Uint8Array(await file.arrayBuffer());
  if (!isPdf(data)) throw new Error("Keine PDF-Datei.");
  const pdfjs = await import("pdfjs-dist");
  const { default: workerSrc } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
  const task = pdfjs.getDocument({
    data,
    enableXfa: false,
    // Fonts and decoders through BundledData; the same fonts on every machine.
    useWorkerFetch: false,
    useSystemFonts: false,
    BinaryDataFactory: BundledData,
  });
  let document_: PdfDocumentLike;
  try {
    document_ = (await task.promise) as unknown as PdfDocumentLike;
  } catch {
    await task.destroy();
    throw new Error("PDF lässt sich nicht lesen (beschädigt oder verschlüsselt).");
  }
  const canvas = (width: number, height: number) => {
    const c = document.createElement("canvas");
    c.width = width;
    c.height = height;
    return c;
  };
  return {
    pages: document_.numPages,
    async render(page, dpi, id) {
      const r = await rasterizePdfPage(document_, page, dpi, canvas);
      try {
        return { asset: storeRaster(r.canvas, id), page, pages: r.pages, paper: r.paper };
      } finally {
        r.canvas.width = r.canvas.height = 0;
      }
    },
    async thumbnail(page) {
      const { pdfPage, base } = await pdfPageInfo(document_, page);
      const viewport = pdfPage.getViewport({ scale: thumbnailScale(base.width, base.height) });
      const c = canvas(
        Math.max(1, Math.ceil(viewport.width)),
        Math.max(1, Math.ceil(viewport.height)),
      );
      try {
        await pdfPage.render({
          canvas: c as never,
          viewport: viewport as never,
          background: "white",
        }).promise;
        return c.toDataURL("image/jpeg", 0.8);
      } finally {
        pdfPage.cleanup();
        c.width = c.height = 0;
      }
    },
    vectors: (page) => readPdfPageVectors(document_, page, pdfjs.OPS),
    close: () => task.destroy(),
  };
}
