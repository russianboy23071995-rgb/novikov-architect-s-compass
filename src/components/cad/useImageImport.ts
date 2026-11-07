import { useCallback, useMemo, useRef, useState } from "react";
import { importFittedImage } from "@/interop/images/import";
import { imageDpi } from "@/interop/images/dpi";
import { openPdfFile, type PdfSession } from "@/interop/images/pdf-browser";
import { PDF_IMPORT_DPI, PDF_THUMBNAIL_PAGES } from "@/interop/images/pdf";
import { useDxfImport } from "./useDxfImport";
import { useIfcImport } from "./useIfcImport";

/** The chosen PDF page (docs/PDF_UNTERLAGE.md): page, page count, paper size, render dpi. */
export type PdfChoice = {
  page: number;
  pages: number;
  widthMm: number;
  heightMm: number;
  dpi: number;
};
import {
  underlayMetresPerPixel,
  UNDERLAY_DEFAULTS,
  type UnderlayDefaults,
} from "@/application/references/underlay-size";
import type { ImageAsset } from "@/domain/elements/reference/model";
import type { Project } from "@/domain/project/schema";
import type { LayerVisibilityPolicy } from "@/application/layers/visibility";
import { previewCreateReference } from "@/application/references/actions";
import type { ToolInteraction } from "@/application/tools/interaction";
import { querySnap } from "@/constraints/snapping/engine";

export function useImageImport(
  project: Project,
  visibility: LayerVisibilityPolicy,
  /** `id` selects the placed underlay; a DXF import selects nothing and says what it added. */
  commit: (p: Project, id: string | null, message?: string) => void,
) {
  // DXF goes the same way through the tool (docs/DXF_IMPORT.md, D2).
  const dxf = useDxfImport(project, visibility, (p, message) => commit(p, null, message));
  const cancelDxf = dxf.cancel;
  // And IFC as a reference (docs/IFC_REFERENZ.md, I3).
  const ifc = useIfcImport(project, visibility, (p, message) => commit(p, null, message));
  const cancelIfc = ifc.cancel;
  const [draft, setDraft] = useState<{
    base: Project;
    visibility: LayerVisibilityPolicy;
    asset: ImageAsset;
    id: string;
    /** The resolution the file states, if any. */
    fileDpi: number | null;
    /** Pixels of the source file and the stored scale (B5). */
    source: { width: number; height: number };
    scale: number;
    /** A PDF page (docs/PDF_UNTERLAGE.md): page, page count and paper size. */
    pdf: PdfChoice | null;
  } | null>(null);
  // An open PDF stays open while its page is placed: another page or dpi renders from it (P2).
  const pdfSession = useRef<PdfSession | null>(null);
  const [thumbnails, setThumbnails] = useState<(string | undefined)[]>([]);
  const renderEpoch = useRef(0);
  const [defaults, setDefaults] = useState<UnderlayDefaults>(UNDERLAY_DEFAULTS);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const epoch = useRef(0);
  const latest = useRef({ project, visibility, draft, defaults, commit });
  latest.current = { project, visibility, draft, defaults, commit };
  // Stable: refs and state setters only, so the adapter below does not change with it.
  const cancel = useCallback(() => {
    epoch.current++;
    void pdfSession.current?.close();
    pdfSession.current = null;
    setThumbnails([]);
    setDraft(null);
    setBusy(false);
    setError("");
    cancelDxf();
    cancelIfc();
  }, [cancelDxf, cancelIfc]);
  const begin = async (file: File) => {
    cancel();
    if (/\.dxf$/i.test(file.name)) {
      await dxf.begin(file);
      return;
    }
    if (/\.ifc$/i.test(file.name)) {
      await ifc.begin(file);
      return;
    }
    const token = epoch.current;
    const base = project,
      policy = visibility;
    setBusy(true);
    try {
      const head = new Uint8Array(await file.slice(0, 256 * 1024).arrayBuffer());
      const assetId = `asset-${crypto.randomUUID()}`;
      const isPdfFile = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
      let fileDpi: number | null = null;
      let fitted: { asset: ImageAsset; source: { width: number; height: number }; scale: number };
      let pdf: PdfChoice | null = null;
      if (isPdfFile) {
        const session = await openPdfFile(file);
        if (token !== epoch.current) {
          void session.close();
          return;
        }
        pdfSession.current = session;
        const page = await session.render(1, PDF_IMPORT_DPI, assetId);
        const { pixelWidth: width, pixelHeight: height } = page.asset;
        fitted = { asset: page.asset, source: { width, height }, scale: 1 };
        pdf = { page: page.page, pages: page.pages, ...page.paper, dpi: PDF_IMPORT_DPI };
      } else {
        fileDpi = imageDpi(head);
        fitted = await importFittedImage(file, assetId);
      }
      const { asset, source, scale } = fitted;
      if (
        token !== epoch.current ||
        latest.current.project !== base ||
        latest.current.visibility !== policy
      )
        return;
      // A scan that states its resolution: the scale field takes it (B1).
      if (fileDpi) setDefaults((d) => ({ ...d, dpi: String(fileDpi).replace(".", ",") }));
      // A PDF knows its paper size: the scale alone sizes it.
      if (pdf) setDefaults((d) => ({ ...d, size: "scale" }));
      setDraft({
        base,
        visibility: policy,
        asset,
        id: `reference-${crypto.randomUUID()}`,
        fileDpi,
        source,
        scale,
        pdf,
      });
      if (pdf && pdf.pages > 1) void loadThumbnails(token);
    } catch (e) {
      if (token === epoch.current)
        setError(e instanceof Error ? e.message : "Bildimport fehlgeschlagen.");
    } finally {
      if (token === epoch.current) setBusy(false);
    }
  };
  // Previews one after another, so the first page shows quickly (P2).
  const loadThumbnails = async (token: number) => {
    const session = pdfSession.current;
    if (!session) return;
    const count = Math.min(session.pages, PDF_THUMBNAIL_PAGES);
    for (let page = 1; page <= count; page++) {
      try {
        const url = await session.thumbnail(page);
        if (token !== epoch.current) return;
        setThumbnails((t) => {
          const next = [...t];
          next[page - 1] = url;
          return next;
        });
      } catch {
        if (token !== epoch.current) return;
      }
    }
  };
  /** Another page or resolution of the open PDF (P2); the placement keeps its id. */
  const choosePdf = async (change: { page?: number; dpi?: number }) => {
    const current = latest.current.draft;
    const session = pdfSession.current;
    if (!current?.pdf || !session) return;
    const page = change.page ?? current.pdf.page;
    const dpi = change.dpi ?? current.pdf.dpi;
    const token = epoch.current;
    const run = ++renderEpoch.current;
    setBusy(true);
    setError("");
    try {
      const r = await session.render(page, dpi, `asset-${crypto.randomUUID()}`);
      if (token !== epoch.current || run !== renderEpoch.current) return;
      const { pixelWidth: width, pixelHeight: height } = r.asset;
      setDraft((d) =>
        d && d.id === current.id
          ? {
              ...d,
              asset: r.asset,
              source: { width, height },
              scale: 1,
              pdf: { page: r.page, pages: r.pages, ...r.paper, dpi },
            }
          : d,
      );
    } catch (e) {
      if (token === epoch.current && run === renderEpoch.current)
        setError(e instanceof Error ? e.message : "PDF-Seite nicht gerendert.");
    } finally {
      if (token === epoch.current && run === renderEpoch.current) setBusy(false);
    }
  };
  const active = draft?.base === project && draft.visibility === visibility ? draft : null;
  const adapter = useMemo<ToolInteraction | null>(() => {
    if (!active) return null;
    const preview = (point: { x: number; y: number }) => {
      const now = latest.current;
      if (
        now.project !== active.base ||
        now.visibility !== active.visibility ||
        now.draft !== active ||
        now.defaults !== defaults
      )
        throw new Error("Importkontext geändert.");
      const metresPerPixel = underlayMetresPerPixel(
        defaults,
        active.asset.pixelWidth,
        active.scale,
        active.pdf?.widthMm,
      );
      const layerId = project.defaultLayerIds.line;
      if (visibility.context.hiddenLayerIds.includes(layerId))
        throw new Error("Ebene 2D-Zeichnungen zuerst einblenden.");
      return previewCreateReference(project, now.project, {
        projectId: project.id,
        asset: active.asset,
        reference: {
          id: active.id,
          kind: "image-reference",
          assetId: active.asset.id,
          layerId,
          origin: point,
          rotation: 0,
          metresPerPixel,
          // Half transparent by default, so the drawing on top stays readable (B2).
          ...(defaults.opacity < 100 ? { opacity: defaults.opacity / 100 } : {}),
          ...(defaults.grayscale ? { grayscale: true } : {}),
        },
      });
    };
    return {
      identity: { active, defaults },
      origin: { x: 0, y: 0 },
      input: null,
      click: "confirm",
      snapping: { origin: null, sources: (r) => [...r], resolve: querySnap },
      preview: () => {
        throw new Error("Größe in Werkzeugeigenschaften eingeben.");
      },
      previewProject: preview,
      validate: (p) => {
        preview(p);
      },
      commit: (p) => {
        const next = preview(p);
        latest.current.commit(next, active.id);
        cancel();
      },
      cancel,
    };
  }, [active, cancel, defaults, project, visibility]);
  return {
    begin,
    cancel,
    defaults,
    setDefaults,
    error: error || dxf.error || ifc.error,
    busy: busy || dxf.busy || ifc.busy,
    active: !!active || dxf.active || ifc.active,
    dxf: { summary: dxf.summary, options: dxf.options, setOptions: dxf.setOptions },
    ifc: { summary: ifc.summary, options: ifc.options, setOptions: ifc.setOptions },
    fileDpi: active?.fileDpi ?? null,
    pixels: active
      ? {
          width: active.asset.pixelWidth,
          height: active.asset.pixelHeight,
          scale: active.scale,
          source: active.source,
        }
      : null,
    pdf: active?.pdf ?? null,
    thumbnails: active?.pdf ? thumbnails : [],
    choosePdf,
    adapter: adapter ?? dxf.adapter ?? ifc.adapter,
  };
}
