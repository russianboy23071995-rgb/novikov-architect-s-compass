import { useCallback, useMemo, useRef, useState } from "react";
import { DXF_FILE_LIMIT, parseDxf } from "@/interop/dxf/parse";
import {
  DXF_MAX_LINES,
  DXF_WARN_LINES,
  dxfBounds,
  dxfLineCount,
  importDxfContent,
  type DxfContent,
} from "@/application/references/dxf-import";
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
};

/** A summary of the chosen DXF for the tool bar. */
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
};

/** Paths drawn while the click point is chosen; the whole drawing is added on the click. */
const PREVIEW_PATHS = 1500;

/**
 * DXF in the underlay tool (docs/DXF_IMPORT.md, D2): read, show what it holds, then a click sets
 * its upper left corner, or keeps its own coordinates.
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
  } | null>(null);
  const [options, setOptions] = useState<DxfOptions>({ unitMetres: 0.001, keepCoordinates: false });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const epoch = useRef(0);
  const latest = useRef({ project, visibility, draft, options, commit });
  latest.current = { project, visibility, draft, options, commit };
  const cancel = useCallback(() => {
    epoch.current++;
    setDraft(null);
    setBusy(false);
    setError("");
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
      });
    } catch (e) {
      if (token === epoch.current)
        setError(e instanceof Error ? e.message : "DXF-Import fehlgeschlagen.");
    } finally {
      if (token === epoch.current) setBusy(false);
    }
  };
  const active = draft?.base === project && draft.visibility === visibility ? draft : null;
  const summary = useMemo<DxfSummary | null>(() => {
    if (!active) return null;
    const b = dxfBounds(active.content);
    const lines = dxfLineCount(active.content);
    return {
      name: active.name,
      lines,
      texts: active.content.texts.length,
      layers: active.content.layers.length,
      fileUnitMetres: active.content.unitMetres,
      size: b ? { width: b.maxX - b.minX, height: b.maxY - b.minY } : null,
      skipped: active.content.skipped,
      warning:
        lines > DXF_MAX_LINES
          ? `Zu viele Linien für den Plan (höchstens ${DXF_MAX_LINES}); bitte die DXF verkleinern.`
          : lines > DXF_WARN_LINES
            ? "Viele Linien: Zoomen und Bearbeiten werden langsamer (10 000 Linien ≈ 0,7 s je Schritt)."
            : "",
    };
  }, [active]);
  const adapter = useMemo<ToolInteraction | null>(() => {
    if (!active) return null;
    const bounds = dxfBounds(active.content)!;
    // While choosing: the frame of the drawing and its first paths, so moving stays quick.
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
    const place = (point: { x: number; y: number }, content: DxfContent) => {
      const now = latest.current;
      if (
        now.project !== active.base ||
        now.visibility !== active.visibility ||
        now.draft !== active
      )
        throw new Error("Importkontext geändert.");
      const keep = options.keepCoordinates;
      return importDxfContent(
        project,
        content,
        {
          unitMetres: options.unitMetres,
          from: keep ? { x: 0, y: 0 } : { x: bounds.minX, y: bounds.maxY },
          to: keep ? { x: 0, y: 0 } : point,
        },
        {
          layerId: `layer-dxf-${active.id}`,
          layerName: `DXF: ${active.name}`,
          prefix: `dxf-${active.id}`,
        },
      );
    };
    return {
      identity: { active, options },
      origin: { x: 0, y: 0 },
      input: null,
      click: "confirm",
      snapping: { origin: null, sources: (r) => [...r], resolve: querySnap },
      preview: () => {
        throw new Error("Einheit in Werkzeugeigenschaften wählen.");
      },
      previewProject: (p) => place(p, frame),
      validate: (p) => {
        place(p, frame);
      },
      commit: (p) => {
        const next = place(p, active.content);
        const lines = dxfLineCount(active.content);
        latest.current.commit(
          next,
          `DXF übernommen: ${lines} Linien, ${active.content.texts.length} Texte auf Ebene „${next.layers.at(-1)!.name}“.`,
        );
        cancel();
      },
      cancel,
    };
  }, [active, cancel, options, project]);
  return {
    begin,
    cancel,
    options,
    setOptions,
    error,
    busy,
    active: !!active,
    summary,
    adapter,
  };
}
