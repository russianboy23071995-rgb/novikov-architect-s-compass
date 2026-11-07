import { useCallback, useMemo, useRef, useState } from "react";
import type { IfcContent } from "@/interop/ifc-import/read";
import { ifcMeshOf, importIfcReference, type IfcRead } from "@/application/references/ifc-import";
import { IFC_REFERENCE_MAX_TRIANGLES } from "@/domain/elements/ifc-reference/model";
import type { Project } from "@/domain/project/schema";
import type { LayerVisibilityPolicy } from "@/application/layers/visibility";
import type { ToolInteraction } from "@/application/tools/interaction";
import { querySnap } from "@/constraints/snapping/engine";

export type IfcOptions = {
  /** IFC classes left out, e.g. "IfcFurnishingElement". */
  hiddenTypes: string[];
  /** Keep the file's own coordinates: its zero on the model's zero. */
  keepCoordinates: boolean;
};

/** What the chosen IFC holds, for the tool bar (docs/IFC_REFERENZ.md, I3). */
export type IfcSummary = {
  name: string;
  schema: string;
  storeys: string[];
  /** Elements and triangles per IFC class. */
  types: { type: string; elements: number; triangles: number }[];
  /** Triangles of the chosen classes. */
  triangles: number;
  /** Extent in metres. */
  size: { width: number; depth: number; height: number };
  /** Distance of the file's zero from the drawing (km), when far. */
  farKm: number | null;
  warning: string;
};

type Bounds = { min: [number, number, number]; max: [number, number, number] };
function contentBounds(content: IfcContent): Bounds {
  const b: Bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (const part of content.parts)
    for (let k = 0; k < part.positions.length; k += 3)
      for (let a = 0; a < 3; a++) {
        const v = part.positions[k + a]!;
        if (v < b.min[a]!) b.min[a] = v;
        if (v > b.max[a]!) b.max[a] = v;
      }
  return b;
}

/** The extent as a box: drawn while the click point is chosen, cut in the plan as a frame. */
function boxRead(content: IfcContent, b: Bounds): IfcRead {
  const [x0, y0, z0] = b.min,
    [x1, y1, z1] = b.max;
  // prettier-ignore
  const positions = new Float32Array([
    x0, y0, z0, x1, y0, z0, x1, y1, z0, x0, y1, z0,
    x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1,
  ]);
  // prettier-ignore
  const indices = new Uint32Array([
    0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4,
    1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7,
  ]);
  return {
    ...content,
    parts: [
      {
        guid: "frame",
        type: "Rahmen",
        storey: null,
        color: "#2563eb",
        opacity: 0.3,
        positions,
        indices,
      },
    ],
  };
}

/**
 * IFC in the underlay tool (docs/IFC_REFERENZ.md, I3): read, show what it holds, then a click
 * sets its upper left corner in the plan, or keeps its own coordinates. Heights stay as in the
 * file.
 */
export function useIfcImport(
  project: Project,
  visibility: LayerVisibilityPolicy,
  commit: (p: Project, message: string) => void,
) {
  const [draft, setDraft] = useState<{
    base: Project;
    visibility: LayerVisibilityPolicy;
    content: IfcContent;
    bounds: Bounds;
    name: string;
    id: string;
  } | null>(null);
  const [options, setOptions] = useState<IfcOptions>({ hiddenTypes: [], keepCoordinates: false });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const epoch = useRef(0);
  const latest = useRef({ project, visibility, draft, commit });
  latest.current = { project, visibility, draft, commit };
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
      const { readIfcFile } = await import("@/interop/ifc-import/browser");
      const content = await readIfcFile(file);
      if (token !== epoch.current) return;
      if (!content.parts.length) throw new Error("Die IFC enthält keine Bauteile mit Geometrie.");
      setOptions((o) => ({ ...o, hiddenTypes: [] }));
      setDraft({
        base,
        visibility: policy,
        content,
        bounds: contentBounds(content),
        name: file.name,
        id: crypto.randomUUID(),
      });
    } catch (e) {
      if (token === epoch.current)
        setError(e instanceof Error ? e.message : "IFC-Import fehlgeschlagen.");
    } finally {
      if (token === epoch.current) setBusy(false);
    }
  };
  const active = draft?.base === project && draft.visibility === visibility ? draft : null;
  const summary = useMemo<IfcSummary | null>(() => {
    if (!active) return null;
    const { content, bounds } = active;
    const byType = new Map<string, { elements: Set<string>; triangles: number }>();
    for (const part of content.parts) {
      let entry = byType.get(part.type);
      if (!entry) byType.set(part.type, (entry = { elements: new Set(), triangles: 0 }));
      entry.elements.add(part.guid);
      entry.triangles += part.indices.length / 3;
    }
    const types = [...byType]
      .map(([type, e]) => ({ type, elements: e.elements.size, triangles: e.triangles }))
      .sort((a, b) => b.elements - a.elements || a.type.localeCompare(b.type));
    const triangles = types
      .filter((t) => !options.hiddenTypes.includes(t.type))
      .reduce((n, t) => n + t.triangles, 0);
    const far = Math.hypot(content.origin.x, content.origin.y) / 1000;
    return {
      name: active.name,
      schema: content.schema,
      storeys: content.storeys.map((s) => s.name),
      types,
      triangles,
      size: {
        width: bounds.max[0] - bounds.min[0],
        depth: bounds.max[1] - bounds.min[1],
        height: bounds.max[2] - bounds.min[2],
      },
      farKm: far >= 1 ? far : null,
      warning:
        triangles > IFC_REFERENCE_MAX_TRIANGLES
          ? `Zu viele Dreiecke für eine Referenz (höchstens ${IFC_REFERENCE_MAX_TRIANGLES.toLocaleString("de-DE")}); Bauteilarten abwählen.`
          : triangles === 0
            ? "Keine Bauteilart gewählt."
            : "",
    };
  }, [active, options.hiddenTypes]);
  const adapter = useMemo<ToolInteraction | null>(() => {
    if (!active) return null;
    const { content, bounds } = active;
    const frame = ifcMeshOf(boxRead(content, bounds));
    const place = (point: { x: number; y: number }, mesh: ReturnType<typeof ifcMeshOf>) => {
      const now = latest.current;
      if (
        now.project !== active.base ||
        now.visibility !== active.visibility ||
        now.draft !== active
      )
        throw new Error("Importkontext geändert.");
      const keep = options.keepCoordinates;
      return importIfcReference(
        project,
        {
          id: `ifc-${active.id}`,
          name: active.name.slice(0, 200),
          schema: content.schema.slice(0, 32),
          origin: content.origin,
          // The click sets the upper left corner; heights stay as in the file.
          placement: keep
            ? content.origin
            : { x: point.x - bounds.min[0], y: point.y - bounds.max[1], z: content.origin.z },
          storeys: content.storeys.slice(0, 1000),
          mesh,
        },
        { layerId: `layer-ifc-${active.id}`, layerName: `IFC: ${active.name}` },
      );
    };
    const chosen = () => {
      const hidden = new Set(options.hiddenTypes);
      return new Set(content.parts.map((p) => p.type).filter((t) => !hidden.has(t)));
    };
    return {
      identity: { active, options },
      origin: { x: 0, y: 0 },
      input: null,
      click: "confirm",
      snapping: { origin: null, sources: (r) => [...r], resolve: querySnap },
      preview: () => {
        throw new Error("Bauteilarten in Werkzeugeigenschaften wählen.");
      },
      previewProject: (p) => place(p, frame),
      validate: (p) => {
        place(p, frame);
      },
      commit: (p) => {
        const types = chosen();
        const mesh = ifcMeshOf(content, types);
        const next = place(p, mesh);
        const elements = new Set(
          content.parts.filter((part) => types.has(part.type)).map((part) => part.guid),
        ).size;
        latest.current.commit(
          next,
          `IFC übernommen: ${elements} ${elements === 1 ? "Bauteil" : "Bauteile"}, ${(mesh.parts.reduce((n, part) => n + part.count, 0) / 3).toLocaleString("de-DE")} Dreiecke auf Ebene „${next.layers.at(-1)!.name}“.`,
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
