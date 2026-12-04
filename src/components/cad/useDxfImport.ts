import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DXF_FILE_LIMIT, parseDxf } from "@/interop/dxf/parse";
import { openPdfFile, type PdfSession } from "@/interop/images/pdf-browser";
import { PDF_IMPORT_DPI, paperMm, paperName } from "@/interop/images/pdf";
import { pdfPointMetres } from "@/interop/pdf-vectors/extract";
import {
  DXF_MAX_LINES,
  DXF_WARN_LINES,
  dxfBounds,
  dxfLineCount,
  importDxfContent,
  type DxfContent,
} from "@/application/references/dxf-import";
import { previewCreateReference } from "@/application/references/actions";
import type { ImageAsset } from "@/domain/elements/reference/model";
import type { Project } from "@/domain/project/schema";
import type { LayerVisibilityPolicy } from "@/application/layers/visibility";
import type { ToolInteraction } from "@/application/tools/interaction";
import { querySnap } from "@/constraints/snapping/engine";

/** Units to choose when the file does not state one, or to correct it (docs/DXF_IMPORT.md, D2). */
export const DXF_UNITS = [
  { metres: 0.001, label: "mm" },
  { metres: 0.01, label: "cm" },
  { metres: 0.1, label: "dm" },
  { metres: 1, label: "m" },
  { metres: 0.0254, label: "Zoll" },
  { metres: 0.3048, label: "Fuß" },
] as const;

export type DxfOptions = {
  /** Metres per drawing unit. */
  unitMetres: number;
  /** Keep the drawing's own coordinates: its origin on the model origin. */
  keepCoordinates: boolean;
  /** PDF (docs/PDF_VEKTORIMPORT.md, PV2): scale of the plan, 1:`pdfScale`. */
  pdfScale: number;
  /** PDF: the page also as an underlay below its lines, to compare. */
  withUnderlay: boolean;
};

/** A summary of the chosen DXF or PDF page for the tool bar. */
export type DxfSummary = {
  name: string;
  lines: number;
  texts: number;
  layers: number;
  /** Unit the file states, null when it does not. */
  fileUnitMetres: number | null;
  /** Extent in drawing units. */
  size: { width: number; height: number } | null;
  skipped: Record<string, number>;
  /** Too many lines, or so many that the plan becomes slow. */
  warning: string;
  /** A PDF page: page, page count, paper, outlines of filled areas among the lines. */
  pdf: { page: number; pages: number; paper: string; filledOutlines: number } | null;
};

/** Paths drawn while the click point is chosen; the whole drawing is added on the click. */
const PREVIEW_PATHS = 1500;

type PdfDraft = {
  page: number;
  pages: number;
  widthPt: number;
  heightPt: number;
  filledOutlines: number;
};

/**
 * DXF and PDF lines in the underlay tool (docs/DXF_IMPORT.md, D2; docs/PDF_VEKTORIMPORT.md, PV2):
 * read, show what it holds, then a click sets its upper left corner (a PDF: the corner of the
 * page), or a DXF keeps its own coordinates.
 */
export function useDxfImport(
  project: Project,
  visibility: LayerVisibilityPolicy,
  commit: (p: Project, message: string) => void,
) {
  const [draft, setDraft] = useState<{
    base: Project;
    visibility: LayerVisibilityPolicy;
    content: DxfContent;
    name: string;
    id: string;
    pdf: PdfDraft | null;
  } | null>(null);
  const [options, setOptions] = useState<DxfOptions>({
    unitMetres: 0.001,
    keepCoordinates: false,
    pdfScale: 100,
    withUnderlay: false,
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // A PDF page without lines (a scan): the file, so it can go in as an underlay instead.
  const [scanFile, setScanFile] = useState<File | null>(null);
  // The page as a picture, only when it goes in as an underlay too.
  const [underlay, setUnderlay] = useState<{ key: string; asset: ImageAsset } | null>(null);
  const pdfSession = useRef<PdfSession | null>(null);
  const epoch = useRef(0);
  const latest = useRef({ project, visibility, draft, options, commit });
  latest.current = { project, visibility, draft, options, commit };
  const cancel = useCallback(() => {
    epoch.current++;
    void pdfSession.current?.close();
    pdfSession.current = null;
    setDraft(null);
    setUnderlay(null);
    setBusy(false);
    setError("");
    setScanFile(null);
  }, []);
  const begin = async (file: File) => {
    cancel();
    const token = epoch.current;
    const base = project,
      policy = visibility;
    setBusy(true);
    try {
      if (file.size > DXF_FILE_LIMIT) throw new Error("DXF zu groß (maximal 64 MiB).");
      const content = parseDxf(await file.text());
      if (token !== epoch.current) return;
      if (!content.paths.length && !content.texts.length)
        throw new Error("Die DXF enthält im Modellbereich nichts Übernehmbares.");
      setOptions((o) => ({ ...o, unitMetres: content.unitMetres ?? 0.001 }));
      setDraft({
        base,
        visibility: policy,
        content,
        name: file.name,
        id: crypto.randomUUID(),
        pdf: null,
      });
    } catch (e) {
      if (token === epoch.current)
        setError(e instanceof Error ? e.message : "DXF-Import fehlgeschlagen.");
    } finally {
      if (token === epoch.current) setBusy(false);
    }
  };
  /** Reads one page of the open PDF into the draft; a page without lines is a scan. */
  const readPage = async (file: File, page: number, token: number, id: string) => {
    const session = pdfSession.current!;
    const v = await session.vectors(page);
    if (token !== epoch.current) return;
    // A page without lines stays chosen, so another page can be picked; it may be a scan.
    const empty = !v.paths.length && !v.texts.length;
    setScanFile(empty ? file : null);
    if (empty)
      setError(
        `Seite ${page} enthält keine Linien, nur ein Bild (Scan) oder nichts. Andere Seite wählen oder als Bildunterlage einfügen.`,
      );
    setDraft({
      base: latest.current.draft?.base ?? project,
      visibility: latest.current.draft?.visibility ?? visibility,
      content: v,
      name: file.name,
      id,
      pdf: {
        page,
        pages: session.pages,
        widthPt: v.widthPt,
        heightPt: v.heightPt,
        filledOutlines: v.filledOutlines,
      },
    });
  };
  const pdfFile = useRef<File | null>(null);
  /** A PDF taken apart into lines and texts (PV2). */
  const beginPdf = async (file: File) => {
    cancel();
    const token = epoch.current;
    const base = project,
      policy = visibility;
    setBusy(true);
    try {
      const session = await openPdfFile(file);
      if (token !== epoch.current) {
        void session.close();
        return;
      }
      pdfSession.current = session;
      pdfFile.current = file;
      const v = await session.vectors(1);
      if (token !== epoch.current) return;
      if (!v.paths.length && !v.texts.length && session.pages === 1) {
        setScanFile(file);
        throw new Error(
          "Diese PDF enthält keine Linien, nur ein Bild (Scan). Sie lässt sich als Bildunterlage einfügen.",
        );
      }
      setDraft({
        base,
        visibility: policy,
        content: v,
        name: file.name,
        id: crypto.randomUUID(),
        pdf: {
          page: 1,
          pages: session.pages,
          widthPt: v.widthPt,
          heightPt: v.heightPt,
          filledOutlines: v.filledOutlines,
        },
      });
      if (!v.paths.length && !v.texts.length) {
        setScanFile(file);
        setError(
          "Seite 1 enthält keine Linien, nur ein Bild (Scan) oder nichts. Andere Seite wählen oder als Bildunterlage einfügen.",
        );
      }
    } catch (e) {
      if (token === epoch.current)
        setError(e instanceof Error ? e.message : "PDF-Import fehlgeschlagen.");
    } finally {
      if (token === epoch.current) setBusy(false);
    }
  };
  /** Another page of the open PDF; the import keeps its id. */
  const choosePdfPage = async (page: number) => {
    const current = latest.current.draft;
    const file = pdfFile.current;
    if (!current?.pdf || !file || !pdfSession.current) return;
    const token = epoch.current;
    setBusy(true);
    setError("");
    setUnderlay(null);
    try {
      await readPage(file, page, token, current.id);
    } catch (e) {
      if (token === epoch.current)
        setError(e instanceof Error ? e.message : "PDF-Seite nicht gelesen.");
    } finally {
      if (token === epoch.current) setBusy(false);
    }
  };
  const active = draft?.base === project && draft.visibility === visibility ? draft : null;
  const pdf = active?.pdf ?? null;
  const unitMetres = pdf ? pdfPointMetres(options.pdfScale) : options.unitMetres;
  // The page as a picture once it should go in as an underlay too.
  const underlayKey = active && pdf && options.withUnderlay ? `${active.id}:${pdf.page}` : null;
  const underlayPage = pdf?.page;
  useEffect(() => {
    if (!underlayKey || !underlayPage) return;
    let current = true;
    const token = epoch.current;
    void pdfSession.current
      ?.render(underlayPage, PDF_IMPORT_DPI, `asset-${crypto.randomUUID()}`)
      .then((r) => {
        if (current && token === epoch.current) setUnderlay({ key: underlayKey, asset: r.asset });
      })
      .catch((e: unknown) => {
        if (current && token === epoch.current)
          setError(e instanceof Error ? e.message : "PDF-Seite nicht gerastert.");
      });
    return () => {
      current = false;
    };
  }, [underlayKey, underlayPage]);
  const summary = useMemo<DxfSummary | null>(() => {
    if (!active) return null;
    const b = dxfBounds(active.content);
    const lines = dxfLineCount(active.content);
    const page = active.pdf;
    const paper = page ? paperMm(page.widthPt, page.heightPt) : null;
    return {
      name: active.name,
      lines,
      texts: active.content.texts.length,
      layers: active.content.layers.length,
      fileUnitMetres: active.content.unitMetres,
      size: page
        ? { width: page.widthPt, height: page.heightPt }
        : b
          ? { width: b.maxX - b.minX, height: b.maxY - b.minY }
          : null,
      skipped: active.content.skipped,
      warning:
        lines > DXF_MAX_LINES
          ? `Zu viele Linien für den Plan (höchstens ${DXF_MAX_LINES}); bitte ${page ? "eine kleinere Seite wählen" : "die DXF verkleinern"}.`
          : lines > DXF_WARN_LINES
            ? "Viele Linien: Bearbeiten wird langsamer (100 000 Linien ≈ 0,5 s je Änderung)."
            : "",
      pdf:
        page && paper
          ? {
              page: page.page,
              pages: page.pages,
              paper: `${Math.round(paper.widthMm)} × ${Math.round(paper.heightMm)} mm${
                paperName(paper.widthMm, paper.heightMm)
                  ? ` (${paperName(paper.widthMm, paper.heightMm)})`
                  : ""
              }`,
              filledOutlines: page.filledOutlines,
            }
          : null,
    };
  }, [active]);
  const adapter = useMemo<ToolInteraction | null>(() => {
    if (!active) return null;
    const page = active.pdf;
    const bounds = page
      ? { minX: 0, minY: -page.heightPt, maxX: page.widthPt, maxY: 0 }
      : dxfBounds(active.content);
    if (!bounds) return null;
    // While choosing: the frame of the drawing (a PDF: of the page) and its first paths.
    const frame: DxfContent = {
      ...active.content,
      texts: [],
      paths: [
        {
          layer: "",
          points: [
            { x: bounds.minX, y: bounds.minY },
            { x: bounds.maxX, y: bounds.minY },
            { x: bounds.maxX, y: bounds.maxY },
            { x: bounds.minX, y: bounds.maxY },
          ],
          closed: true,
          color: "#2563eb",
          penWidth: 0.25,
          dashed: true,
        },
        ...active.content.paths.slice(0, PREVIEW_PATHS),
      ],
    };
    const layerId = `layer-${page ? "pdf" : "dxf"}-${active.id}`;
    const place = (point: { x: number; y: number }, content: DxfContent, final = false) => {
      const now = latest.current;
      if (
        now.project !== active.base ||
        now.visibility !== active.visibility ||
        now.draft !== active
      )
        throw new Error("Importkontext geändert.");
      const keep = !page && options.keepCoordinates;
      const next = importDxfContent(
        project,
        content,
        {
          unitMetres,
          from: keep ? { x: 0, y: 0 } : { x: bounds.minX, y: bounds.maxY },
          to: keep ? { x: 0, y: 0 } : point,
        },
        {
          layerId,
          layerName: page ? `PDF: ${active.name} S. ${page.page}` : `DXF: ${active.name}`,
          prefix: `${page ? "pdf" : "dxf"}-${active.id}`,
        },
      );
      if (!final || !page || !options.withUnderlay) return next;
      // The page below its lines, on the same layer: hiding the layer hides both.
      if (underlay?.key !== underlayKey) throw new Error("PDF-Seite wird noch gerastert…");
      const asset = underlay!.asset;
      return previewCreateReference(next, next, {
        projectId: next.id,
        asset,
        reference: {
          id: `reference-${active.id}-${page.page}`,
          kind: "image-reference",
          assetId: asset.id,
          layerId,
          origin: point,
          rotation: 0,
          metresPerPixel: (page.widthPt * unitMetres) / asset.pixelWidth,
          opacity: 0.5,
          locked: true,
        },
      });
    };
    return {
      identity: { active, options, underlay },
      origin: { x: 0, y: 0 },
      input: null,
      click: "confirm",
      snapping: { origin: null, sources: (r) => [...r], resolve: querySnap },
      preview: () => {
        throw new Error(
          page
            ? "Maßstab in Werkzeugeigenschaften wählen."
            : "Einheit in Werkzeugeigenschaften wählen.",
        );
      },
      previewProject: (p) => place(p, frame),
      validate: (p) => {
        place(p, frame);
      },
      commit: (p) => {
        const next = place(p, active.content, true);
        const lines = dxfLineCount(active.content);
        const layer = next.layers.find((l) => l.id === layerId)!.name;
        latest.current.commit(
          next,
          `${page ? "PDF" : "DXF"} übernommen: ${lines} Linien, ${active.content.texts.length} Texte auf Ebene „${layer}“.`,
        );
        cancel();
      },
      cancel,
    };
  }, [active, cancel, options, project, underlay, underlayKey, unitMetres]);
  return {
    begin,
    beginPdf,
    choosePdfPage,
    cancel,
    options,
    setOptions,
    error,
    busy,
    active: !!active,
    summary,
    adapter,
    scanFile,
    /** The size in metres of a PDF page at the chosen scale, for the tool bar. */
    unitMetres,
  };
}
