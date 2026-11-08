import { ifcMeshArrays } from "../../domain/elements/ifc-reference/model.ts";
import {
  freeElementPlanPoint,
  type FreeElement,
} from "../../domain/elements/free-element/model.ts";

type Vec3 = [number, number, number];
/** A face of a free element's body; `freeElement` keeps it out of every wall-only path. */
export type FreeElementFace = {
  wallId: string;
  vertices: Vec3[];
  normal: Vec3;
  freeElement: true;
  color: Vec3;
};

/** Faces in local coordinates per mesh, placed per element (docs/FREIES_BAUTEIL.md). */
const built = new WeakMap<FreeElement, { elevation: number; faces: FreeElementFace[] }>();

/** The body of a free element as 3D faces, one per triangle, coloured by its part. */
export function freeElementBody(
  element: FreeElement,
  elevation: number,
): { faces: FreeElementFace[]; volume: number } {
  const cached = built.get(element);
  if (cached?.elevation === elevation) return { faces: cached.faces, volume: 0 };
  const { positions, indices } = ifcMeshArrays(element.mesh);
  const z0 = elevation + element.baseOffset;
  const faces: FreeElementFace[] = [];
  for (const part of element.mesh.parts) {
    const color: Vec3 = [
      parseInt(part.color.slice(1, 3), 16) / 255,
      parseInt(part.color.slice(3, 5), 16) / 255,
      parseInt(part.color.slice(5, 7), 16) / 255,
    ];
    for (let t = part.start; t + 2 < part.start + part.count; t += 3) {
      const vertices = [indices[t]!, indices[t + 1]!, indices[t + 2]!].map((i) => {
        const p = freeElementPlanPoint(element, positions[i * 3]!, positions[i * 3 + 1]!);
        return [p.x, p.y, z0 + positions[i * 3 + 2]!] as Vec3;
      });
      const [a, b, c] = vertices as [Vec3, Vec3, Vec3];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n: Vec3 = [
        u[1]! * v[2]! - u[2]! * v[1]!,
        u[2]! * v[0]! - u[0]! * v[2]!,
        u[0]! * v[1]! - u[1]! * v[0]!,
      ];
      const length = Math.hypot(...n);
      if (length < 1e-12) continue;
      faces.push({
        wallId: element.id,
        vertices,
        normal: [n[0] / length, n[1] / length, n[2] / length],
        freeElement: true,
        color,
      });
    }
  }
  built.set(element, { elevation, faces });
  return { faces, volume: 0 };
}
