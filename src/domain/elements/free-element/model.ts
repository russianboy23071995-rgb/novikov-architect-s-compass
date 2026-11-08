import { z } from "zod";
import { ifcMeshArrays, ifcMeshSchema, type IfcMesh } from "../ifc-reference/model.ts";
import { joinSegments, sectionSegments } from "../../../geometry/solids/mesh-section.ts";

/**
 * Freies Bauteil (schema 70, docs/FREIES_BAUTEIL.md, L22 K4): a fixed 3D body from an imported
 * IFC element that has no own kind here (a stair, parts, furniture, a curved wall). It lies on a
 * layer, is selected, moved, turned and deleted like any element; its shape is not edited.
 * The triangles are a shared frozen mesh handle (as IFC references keep theirs), in local
 * coordinates: x, y around `position`, turned by `rotation` degrees counterclockwise, z from
 * the element's foot, which lies `baseOffset` above the storey's floor.
 */
const finite = z.number().finite();
export const freeElementSchema = z
  .object({
    id: z.string().trim().min(1),
    layerId: z.string().trim().min(1),
    /** Name from the file, e.g. "Treppe-003". */
    name: z.string().max(200),
    /** IFC class it came from, e.g. "IfcStair". */
    ifcType: z.string().max(64),
    position: z.object({ x: finite, y: finite }).strict(),
    rotation: finite,
    baseOffset: finite,
    mesh: ifcMeshSchema,
  })
  .strict();
export type FreeElement = z.infer<typeof freeElementSchema>;

type Point = { x: number; y: number };

/** Plan point of a local mesh point. */
export function freeElementPlanPoint(element: FreeElement, x: number, y: number): Point {
  const a = (element.rotation * Math.PI) / 180;
  const c = Math.cos(a),
    s = Math.sin(a);
  return { x: element.position.x + c * x - s * y, y: element.position.y + s * x + c * y };
}

const cross = (o: Point, a: Point, b: Point) =>
  (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

/** Convex hull of the local plan points, cached per mesh (counterclockwise). */
const localHulls = new WeakMap<IfcMesh, Point[]>();
function localHull(mesh: IfcMesh): Point[] {
  const cached = localHulls.get(mesh);
  if (cached) return cached;
  const { positions } = ifcMeshArrays(mesh);
  const seen = new Set<string>();
  const points: Point[] = [];
  for (let k = 0; k < positions.length; k += 3) {
    const key = `${Math.round(positions[k]! * 1e4)},${Math.round(positions[k + 1]! * 1e4)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    points.push({ x: positions[k]!, y: positions[k + 1]! });
  }
  points.sort((a, b) => a.x - b.x || a.y - b.y);
  const half = (list: Point[]) => {
    const out: Point[] = [];
    for (const p of list) {
      while (out.length >= 2 && cross(out.at(-2)!, out.at(-1)!, p) <= 0) out.pop();
      out.push(p);
    }
    return out;
  };
  const lower = half(points),
    upper = half([...points].reverse());
  const hull = points.length < 3 ? points : [...lower.slice(0, -1), ...upper.slice(0, -1)];
  localHulls.set(mesh, hull);
  return hull;
}

/** Plan outline (convex hull) of the element, for selection and the plan view. */
export function freeElementOutline(element: FreeElement): Point[] {
  return localHull(element.mesh).map((p) => freeElementPlanPoint(element, p.x, p.y));
}

/** Height of the body (metres): lowest and highest local z. */
const heights = new WeakMap<IfcMesh, { min: number; max: number }>();
export function freeElementHeights(mesh: IfcMesh) {
  const cached = heights.get(mesh);
  if (cached) return cached;
  const { positions } = ifcMeshArrays(mesh);
  let min = Infinity,
    max = -Infinity;
  for (let k = 2; k < positions.length; k += 3) {
    min = Math.min(min, positions[k]!);
    max = Math.max(max, positions[k]!);
  }
  const h = { min, max };
  heights.set(mesh, h);
  return h;
}

/**
 * Local cut lines of the mesh at a height above the element's foot, cached per mesh and
 * height; turned and placed by the caller.
 */
const cuts = new WeakMap<IfcMesh, Map<number, Point[][]>>();
export function freeElementLocalCut(mesh: IfcMesh, z: number): Point[][] {
  let byHeight = cuts.get(mesh);
  if (!byHeight) cuts.set(mesh, (byHeight = new Map()));
  const cached = byHeight.get(z);
  if (cached) return cached;
  const { positions, indices } = ifcMeshArrays(mesh);
  const lines: Point[][] = [];
  for (const part of mesh.parts)
    lines.push(
      ...joinSegments(
        sectionSegments(
          { positions, indices: indices.subarray(part.start, part.start + part.count) },
          z,
        ),
      ),
    );
  if (byHeight.size > 8) byHeight.clear();
  byHeight.set(z, lines);
  return lines;
}
