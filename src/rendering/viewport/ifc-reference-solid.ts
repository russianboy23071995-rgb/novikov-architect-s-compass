import { ifcMeshArrays, type IfcReference } from "../../domain/elements/ifc-reference/model.ts";
import type { Vector3 } from "../../geometry/projections/orthographic.ts";
import { SOLID_VERTEX_FLOATS } from "./solid-buffer.ts";

/**
 * IFC references in the 3D view (docs/IFC_REFERENZ.md, I2): their triangles in the solid
 * renderer's vertex format, lit like the model's own faces, see-through by the reference's
 * opacity. Built once per reference and drawing origin.
 */

/** IFC_CUT_COLOR (#7c3aed) as RGB. */
const IFC_TINT = [0x7c / 255, 0x3a / 255, 0xed / 255] as const;

const built = new WeakMap<IfcReference, { origin: string; data: Float32Array }>();

function referenceVertices(reference: IfcReference, origin: Vector3): Float32Array {
  const key = origin.join();
  const cached = built.get(reference);
  if (cached?.origin === key) return cached.data;
  const { positions, indices } = ifcMeshArrays(reference.mesh);
  const data = new Float32Array(indices.length * SOLID_VERTEX_FLOATS);
  const ox = reference.placement.x - origin[0],
    oy = reference.placement.y - origin[1],
    oz = reference.placement.z - origin[2];
  let o = 0;
  for (const part of reference.mesh.parts) {
    // Half the file's colour, half the reference violet of the plan cut: white elements (IFC
    // without colours) still read on the white background, and the reference apart from the model.
    const tint = (from: number, violet: number) =>
      0.5 * (parseInt(part.color.slice(from, from + 2), 16) / 255) + 0.5 * violet;
    const r = tint(1, IFC_TINT[0]),
      g = tint(3, IFC_TINT[1]),
      b = tint(5, IFC_TINT[2]);
    const opacity = Math.max(0.05, part.opacity * reference.opacity);
    for (let t = part.start; t < part.start + part.count; t += 3) {
      const a = indices[t]! * 3,
        bb = indices[t + 1]! * 3,
        c = indices[t + 2]! * 3;
      // Flat light from the face normal, as solid-buffer lights the model.
      const ux = positions[bb]! - positions[a]!,
        uy = positions[bb + 1]! - positions[a + 1]!,
        uz = positions[bb + 2]! - positions[a + 2]!;
      const vx = positions[c]! - positions[a]!,
        vy = positions[c + 1]! - positions[a + 1]!,
        vz = positions[c + 2]! - positions[a + 2]!;
      const nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx;
      const length = Math.hypot(nx, ny, nz) || 1;
      const light = 0.5 + 0.5 * Math.max(0, (nx * 0.3 - ny * 0.4 + nz * 0.866) / length);
      for (const k of [a, bb, c]) {
        data[o++] = positions[k]! + ox;
        data[o++] = positions[k + 1]! + oy;
        data[o++] = positions[k + 2]! + oz;
        data[o++] = r * light;
        data[o++] = g * light;
        data[o++] = b * light;
        data[o++] = 0;
        data[o++] = opacity;
      }
    }
  }
  built.set(reference, { origin: key, data });
  return data;
}

/** The visible references' vertices in one array; null when none shows. */
export function ifcReferenceVertices(
  references: readonly IfcReference[],
  visible: (reference: IfcReference) => boolean,
  origin: Vector3,
): Float32Array | null {
  const shown = references.filter(visible);
  if (!shown.length) return null;
  const parts = shown.map((r) => referenceVertices(r, origin));
  if (parts.length === 1) return parts[0]!;
  // The same parts give the same array, so the renderer uploads nothing again.
  if (
    lastJoined &&
    lastJoined.parts.length === parts.length &&
    lastJoined.parts.every((p, i) => p === parts[i])
  )
    return lastJoined.data;
  const data = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    data.set(p, o);
    o += p.length;
  }
  lastJoined = { parts, data };
  return data;
}
let lastJoined: { parts: Float32Array[]; data: Float32Array } | null = null;

type Bounds = { min: [number, number, number]; max: [number, number, number] };
const meshBounds = new WeakMap<object, Bounds>();

/** Extent of the visible references in model coordinates, for the camera; null when none. */
export function ifcReferenceBounds(
  references: readonly IfcReference[],
  visible: (reference: IfcReference) => boolean,
): Bounds | null {
  let bounds: Bounds | null = null;
  for (const reference of references.filter(visible)) {
    let own = meshBounds.get(reference.mesh);
    if (!own) {
      const { positions } = ifcMeshArrays(reference.mesh);
      own = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
      for (let k = 0; k < positions.length; k += 3)
        for (let a = 0; a < 3; a++) {
          own.min[a] = Math.min(own.min[a]!, positions[k + a]!);
          own.max[a] = Math.max(own.max[a]!, positions[k + a]!);
        }
      meshBounds.set(reference.mesh, own);
    }
    const p = [reference.placement.x, reference.placement.y, reference.placement.z];
    const min = own.min.map((v, a) => v + p[a]!) as Bounds["min"],
      max = own.max.map((v, a) => v + p[a]!) as Bounds["max"];
    bounds = bounds
      ? {
          min: bounds.min.map((v, a) => Math.min(v, min[a]!)) as Bounds["min"],
          max: bounds.max.map((v, a) => Math.max(v, max[a]!)) as Bounds["max"],
        }
      : { min, max };
  }
  return bounds;
}

/** Model bounds widened by the references, so the camera frames both. */
export function withReferenceBounds<T extends { min: Vector3; max: Vector3 }>(
  solid: T,
  references: Bounds | null,
): { min: Vector3; max: Vector3 } {
  if (!references) return solid;
  return {
    min: solid.min.map((v, a) => Math.min(v, references.min[a]!)) as unknown as Vector3,
    max: solid.max.map((v, a) => Math.max(v, references.max[a]!)) as unknown as Vector3,
  };
}
