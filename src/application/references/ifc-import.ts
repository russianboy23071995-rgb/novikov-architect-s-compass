import { validateLike } from "../../domain/project/owned-snapshot.ts";
import { isStandardLayerId } from "../../domain/layers/model.ts";
import type { Project } from "../../domain/project/schema.ts";
import {
  bytesToBase64,
  createIfcMeshHandle,
  IFC_REFERENCE_MAX_TRIANGLES,
  ifcMeshArrays,
  MIN_IFC_OPACITY,
  type IfcMesh,
  type IfcReference,
} from "../../domain/elements/ifc-reference/model.ts";
import { uniqueLayerName } from "./dxf-import.ts";

/**
 * IFC references in the model (docs/IFC_REFERENZ.md, I2): add, change and remove. The parts
 * come from the reader in src/interop/ifc-import/ (types kept here so the application does
 * not depend on web-ifc).
 */
export type IfcReadPart = {
  guid: string;
  type: string;
  storey: number | null;
  color: string;
  opacity: number;
  positions: Float32Array;
  indices: Uint32Array;
};
export type IfcRead = {
  schema: string;
  storeys: { name: string; elevation: number }[];
  parts: IfcReadPart[];
  origin: { x: number; y: number; z: number };
};

/** Opacity of a new reference: the model shows through. */
export const IFC_DEFAULT_OPACITY = 0.5;

/** One mesh of the parts whose class is in `types` (all when absent). */
export function ifcMeshOf(content: IfcRead, types?: ReadonlySet<string>): IfcMesh {
  const parts = content.parts.filter((p) => !types || types.has(p.type));
  if (!parts.length) throw new Error("Keine Bauteile gewählt.");
  let vertices = 0,
    indexCount = 0;
  for (const p of parts) {
    vertices += p.positions.length / 3;
    indexCount += p.indices.length;
  }
  if (indexCount / 3 > IFC_REFERENCE_MAX_TRIANGLES)
    throw new Error(
      `Zu viele Dreiecke: ${(indexCount / 3).toLocaleString("de-DE")} (höchstens ${IFC_REFERENCE_MAX_TRIANGLES.toLocaleString("de-DE")}).`,
    );
  const positions = new Float32Array(vertices * 3);
  const indices = new Uint32Array(indexCount);
  let v = 0,
    i = 0;
  const stored = parts.map((p) => {
    positions.set(p.positions, v * 3);
    const start = i;
    for (const k of p.indices) indices[i++] = k + v;
    v += p.positions.length / 3;
    return {
      guid: p.guid.slice(0, 64),
      type: p.type.slice(0, 64),
      storey: p.storey,
      color: p.color,
      opacity: p.opacity,
      start,
      count: p.indices.length,
    };
  });
  return createIfcMeshHandle({
    positions: bytesToBase64(new Uint8Array(positions.buffer)),
    indices: bytesToBase64(new Uint8Array(indices.buffer)),
    parts: stored,
  });
}

/** Extent of a mesh around its own zero (metres). */
export function ifcMeshBounds(mesh: IfcMesh) {
  const { positions } = ifcMeshArrays(mesh);
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity];
  for (let k = 0; k < positions.length; k += 3)
    for (let a = 0; a < 3; a++) {
      const value = positions[k + a]!;
      if (value < min[a]!) min[a] = value;
      if (value > max[a]!) max[a] = value;
    }
  return {
    min: { x: min[0]!, y: min[1]!, z: min[2]! },
    max: { x: max[0]!, y: max[1]!, z: max[2]! },
  };
}

/**
 * Adds an IFC reference on a new layer "IFC: name" (I2). `placement` is the model point of the
 * mesh's zero. Like any new layer it is hidden in the drawing documents.
 */
export function importIfcReference(
  project: Project,
  reference: Omit<IfcReference, "kind" | "layerId" | "opacity"> & { opacity?: number },
  ids: { layerId: string; layerName: string },
): Project {
  if (isStandardLayerId(ids.layerId) || project.layers.some((l) => l.id === ids.layerId))
    throw new Error("Ebenen-ID ist vergeben.");
  const name = uniqueLayerName(project, ids.layerName);
  return validateLike(project, {
    ...project,
    layers: [...project.layers, { id: ids.layerId, name }],
    ...(project.drawingDocuments
      ? {
          drawingDocuments: project.drawingDocuments.map((d) => ({
            ...d,
            hiddenLayerIds: [...d.hiddenLayerIds, ids.layerId],
          })),
        }
      : {}),
    ifcReferences: [
      ...(project.ifcReferences ?? []),
      {
        ...reference,
        kind: "ifc-reference",
        layerId: ids.layerId,
        opacity: reference.opacity ?? IFC_DEFAULT_OPACITY,
      },
    ],
  });
}

/** Changes how a reference shows or where it lies. */
export function updateIfcReference(
  project: Project,
  id: string,
  patch: Partial<Pick<IfcReference, "opacity" | "placement" | "name">>,
): Project {
  const list = project.ifcReferences ?? [];
  if (!list.some((r) => r.id === id)) throw new Error("Unbekannte IFC-Referenz.");
  if (patch.opacity !== undefined)
    patch = { ...patch, opacity: Math.min(1, Math.max(MIN_IFC_OPACITY, patch.opacity)) };
  return validateLike(project, {
    ...project,
    ifcReferences: list.map((r) => (r.id === id ? { ...r, ...patch } : r)),
  });
}

/** Removes a reference; its layer stays, as after any import. */
export function removeIfcReference(project: Project, id: string): Project {
  const list = project.ifcReferences ?? [];
  if (!list.some((r) => r.id === id)) throw new Error("Unbekannte IFC-Referenz.");
  const rest = list.filter((r) => r.id !== id);
  const { ifcReferences: _, ...without } = project;
  return validateLike(project, rest.length ? { ...project, ifcReferences: rest } : without);
}
