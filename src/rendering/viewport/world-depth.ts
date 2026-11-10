import type { DisplaySurfaces } from "./layer-display.ts";
import type { Vector3 } from "../../geometry/projections/orthographic.ts";
import { faceTriangles } from "../../geometry/solids/face-triangles.ts";
import { triangleDepth } from "../../geometry/projections/triangle-depth.ts";
import { buildingFacePart } from "./building-solid.ts";

/**
 * Nearest surface depth for anchor visibility, camera-independent (Phase 2, L4,
 * docs/performance/PHASE2_LEISTUNG.md). The former screen grid projected every vertex of every face
 * and filled 65,536 cells after each camera change – 50 ms for 92,000 faces in Node, about 0.2 s in
 * the browser after every turn of the 3D view. These trees of world-space boxes are built once per
 * run of faces of one storey part, reused for every camera and for unchanged storeys after a
 * commit; a query projects only the boxes along its way and tests the same triangles with the same
 * exact depth test, so the nearest depth is the same.
 */
type Face = DisplaySurfaces["faces"][number];
type Node = {
  /** Position in Tree.nodes. */
  index: number;
  min: Float64Array;
  max: Float64Array;
  left?: Node;
  right?: Node;
  triangles?: Int32Array;
};
type Tree = {
  faces: readonly Face[];
  root: Node | null;
  points: Float64Array;
  nodes: Node[];
  unindexed: readonly Face[];
};

const LEAF_SIZE = 8;
/** Per projected node: minX, maxX, minY, maxY, margin, nearest depth. */
const SLOTS = 6;
// Per storey part (or per face list without part): the faces it was built from and the tree.
const trees = new WeakMap<object, Tree>();

function finite(face: Face) {
  const vertices = face.vertices;
  if (!vertices.length) return false;
  for (let i = 0; i < vertices.length; i++) {
    const p = vertices[i]!;
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1]) || !Number.isFinite(p[2])) return false;
  }
  return true;
}

function build(faces: readonly Face[]): Tree {
  const ok = new Uint8Array(faces.length);
  let count = 0;
  faces.forEach((face, i) => {
    if (!finite(face)) return;
    ok[i] = 1;
    count += Math.max(0, face.vertices.length - 2);
  });
  const points = new Float64Array(count * 9);
  const unindexed: Face[] = [];
  let o = 0;
  for (let f = 0; f < faces.length; f++) {
    const face = faces[f]!;
    if (!ok[f]) {
      unindexed.push(face);
      continue;
    }
    for (const [a, b, c] of faceTriangles(face.vertices.length))
      for (const i of [a!, b!, c!]) {
        const p = face.vertices[i]!;
        points[o++] = p[0];
        points[o++] = p[1];
        points[o++] = p[2];
      }
  }
  const ids = new Int32Array(count);
  const centre = new Float64Array(count * 3);
  for (let t = 0; t < count; t++) {
    ids[t] = t;
    for (let k = 0; k < 3; k++)
      centre[t * 3 + k] =
        (points[t * 9 + k]! + points[t * 9 + 3 + k]! + points[t * 9 + 6 + k]!) / 3;
  }
  // Partial ordering: after this, ids[k] holds the median and smaller centres lie before it.
  const select = (from: number, to: number, k: number, axis: number) => {
    let lo = from,
      hi = to - 1;
    const key = (i: number) => centre[ids[i]! * 3 + axis]!;
    while (lo < hi) {
      const pivot = key((lo + hi) >> 1);
      let i = lo,
        j = hi;
      while (i <= j) {
        while (key(i) < pivot) i++;
        while (key(j) > pivot) j--;
        if (i <= j) {
          const swap = ids[i]!;
          ids[i] = ids[j]!;
          ids[j] = swap;
          i++;
          j--;
        }
      }
      if (k <= j) hi = j;
      else if (k >= i) lo = i;
      else return;
    }
  };
  const nodes: Node[] = [];
  const node = (from: number, to: number): Node => {
    const min = new Float64Array([Infinity, Infinity, Infinity]);
    const max = new Float64Array([-Infinity, -Infinity, -Infinity]);
    for (let i = from; i < to; i++) {
      const base = ids[i]! * 9;
      for (let v = 0; v < 9; v += 3)
        for (let k = 0; k < 3; k++) {
          const value = points[base + v + k]!;
          if (value < min[k]!) min[k] = value;
          if (value > max[k]!) max[k] = value;
        }
    }
    if (to - from <= LEAF_SIZE) {
      const leaf: Node = { index: nodes.length, min, max, triangles: ids.slice(from, to) };
      nodes.push(leaf);
      return leaf;
    }
    const ex = max[0]! - min[0]!,
      ey = max[1]! - min[1]!,
      ez = max[2]! - min[2]!;
    const axis = ex >= ey && ex >= ez ? 0 : ey >= ez ? 1 : 2;
    const mid = (from + to) >> 1;
    select(from, to, mid, axis);
    const inner: Node = { index: nodes.length, min, max };
    nodes.push(inner);
    inner.left = node(from, mid);
    inner.right = node(mid, to);
    return inner;
  };
  const root = count ? node(0, count) : null;
  return { faces, root, points, nodes, unindexed };
}

const sameFaces = (a: readonly Face[], b: readonly Face[]) =>
  a.length === b.length && a.every((face, i) => face === b[i]);

// The trees of one face list, so a new camera on the same list costs nothing here.
const listTrees = new WeakMap<object, Tree[]>();
/** Trees for a face list: one per consecutive run of one storey part, reused while unchanged. */
function treesOf(faces: readonly Face[]): Tree[] {
  const known = listTrees.get(faces);
  if (known) return known;
  const result = deriveTrees(faces);
  listTrees.set(faces, result);
  return result;
}
function deriveTrees(faces: readonly Face[]): Tree[] {
  const result: Tree[] = [];
  for (let i = 0; i < faces.length;) {
    const part = buildingFacePart(faces[i]!);
    let j = i + 1;
    while (j < faces.length && buildingFacePart(faces[j]!) === part) j++;
    const run = faces.slice(i, j);
    const key: object = part ?? faces;
    const known = trees.get(key);
    if (known && sameFaces(known.faces, run)) result.push(known);
    else {
      const tree = build(run);
      // A part is remembered only for its complete face list: a filtered list (a moving wall left
      // out) must not replace the tree that unchanged views keep using.
      const whole = part && sameFaces((part as { faces: readonly Face[] }).faces, run);
      if (whole) trees.set(key, tree);
      result.push(tree);
    }
    i = j;
  }
  return result;
}

/** Nearest NDC depth at (x, y) for one camera; null where no surface covers the point. */
export function prepareWorldDepth(
  solid: Pick<DisplaySurfaces, "faces">,
  project: (point: Vector3) => Vector3,
) {
  const parts = treesOf(solid.faces).map((tree) => ({
    tree,
    // Projected screen box per node (minX, maxX, minY, maxY, margin), NaN until first needed.
    boxes: new Float64Array(tree.nodes.length * SLOTS).fill(NaN),
    // Projected corners per triangle, filled on first test.
    projected: new Array<Vector3[] | undefined>(tree.points.length / 9),
  }));
  const box = (part: (typeof parts)[number], n: Node): Float64Array => {
    const o = n.index * SLOTS;
    if (Number.isNaN(part.boxes[o]!)) {
      let minX = Infinity,
        minY = Infinity,
        maxX = -Infinity,
        maxY = -Infinity,
        minZ = Infinity;
      for (let mask = 0; mask < 8; mask++) {
        const p = project([
          mask & 1 ? n.max[0]! : n.min[0]!,
          mask & 2 ? n.max[1]! : n.min[1]!,
          mask & 4 ? n.max[2]! : n.min[2]!,
        ]);
        if (p[0] < minX) minX = p[0];
        if (p[0] > maxX) maxX = p[0];
        if (p[1] < minY) minY = p[1];
        if (p[1] > maxY) maxY = p[1];
        if (p[2] < minZ) minZ = p[2];
      }
      part.boxes[o] = minX;
      part.boxes[o + 1] = maxX;
      part.boxes[o + 2] = minY;
      part.boxes[o + 3] = maxY;
      // Conservative margin: at least the former padded boxes' 1e-7, plus rounding.
      part.boxes[o + 4] = 1e-7 * Math.max(1, -minX, maxX, -minY, maxY);
      // Nearest depth inside the box: a box behind the nearest hit so far cannot be nearer.
      part.boxes[o + 5] = minZ;
    }
    return part.boxes;
  };
  const covers = (part: (typeof parts)[number], n: Node, x: number, y: number) => {
    const b = box(part, n),
      o = n.index * SLOTS,
      m = b[o + 4]!;
    return x >= b[o]! - m && x <= b[o + 1]! + m && y >= b[o + 2]! - m && y <= b[o + 3]! + m;
  };
  return (x: number, y: number): number | null => {
    if (![x, y].every(Number.isFinite) || Math.abs(x) > 1 || Math.abs(y) > 1) return null;
    let nearest = Infinity;
    for (const part of parts) {
      const { tree, projected } = part;
      const stack: Node[] = tree.root ? [tree.root] : [];
      while (stack.length) {
        const n = stack.pop()!;
        if (!covers(part, n, x, y)) continue;
        // Front to back: skip what lies wholly behind the nearest surface found (with margin).
        const near = part.boxes[n.index * SLOTS + 5]!;
        if (near - Math.abs(near) * 1e-9 - 1e-12 > nearest) continue;
        if (n.triangles) {
          for (const tri of n.triangles) {
            let p = projected[tri];
            if (!p) {
              const o = tri * 9,
                q = tree.points;
              p = projected[tri] = [
                project([q[o]!, q[o + 1]!, q[o + 2]!]),
                project([q[o + 3]!, q[o + 4]!, q[o + 5]!]),
                project([q[o + 6]!, q[o + 7]!, q[o + 8]!]),
              ];
            }
            const depth = triangleDepth(p[0]!, p[1]!, p[2]!, x, y);
            if (depth !== null && depth < nearest) nearest = depth;
          }
        } else {
          // The nearer child is visited first (pushed last).
          box(part, n.left!);
          box(part, n.right!);
          const left = part.boxes[n.left!.index * SLOTS + 5]!,
            right = part.boxes[n.right!.index * SLOTS + 5]!;
          if (left <= right) stack.push(n.right!, n.left!);
          else stack.push(n.left!, n.right!);
        }
      }
      // Faces with non-finite corners are tested exactly, as before.
      for (const face of tree.unindexed) {
        const points = face.vertices.map(project);
        for (const [a, b, c] of faceTriangles(points.length)) {
          const depth = triangleDepth(points[a!]!, points[b!]!, points[c!]!, x, y);
          if (depth !== null && depth < nearest) nearest = depth;
        }
      }
    }
    return Number.isFinite(nearest) ? nearest : null;
  };
}
