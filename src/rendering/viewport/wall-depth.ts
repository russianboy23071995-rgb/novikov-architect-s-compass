import type { DisplaySurfaces } from "./layer-display.ts";
import { faceTriangles } from "../../geometry/solids/face-triangles.ts";
import type { Vector3 } from "../../geometry/projections/orthographic.ts";
import { triangleDepth } from "../../geometry/projections/triangle-depth.ts";

/** Shared nearest wall surface for picking and anchor visibility. Smaller NDC z is nearer. */
export function nearestWallSurface(
  solid: Pick<DisplaySurfaces, "faces">,
  project: (point: Vector3) => Vector3,
  x: number,
  y: number,
): {
  wallId: string;
  depth: number;
  slab?: true;
  roof?: true;
  column?: true;
  stair?: true;
  railing?: true;
  roofWindow?: true;
  object?: true;
  terrain?: true;
  freeElement?: true;
  opening?: "window" | "door";
} | null {
  if (![x, y].every(Number.isFinite) || Math.abs(x) > 1 || Math.abs(y) > 1) return null;
  let nearest: {
    wallId: string;
    depth: number;
    slab?: true;
    roof?: true;
    column?: true;
    stair?: true;
    railing?: true;
    roofWindow?: true;
    object?: true;
    terrain?: true;
    freeElement?: true;
    opening?: "window" | "door";
  } | null = null;
  for (const face of solid.faces) {
    const points = face.vertices.map(project);
    for (const [a, b, c] of faceTriangles(points.length)) {
      const depth = triangleDepth(points[a!]!, points[b!]!, points[c!]!, x, y);
      if (depth !== null && (!nearest || depth < nearest.depth))
        nearest = {
          wallId: face.wallId,
          depth,
          ...(face.slab ? { slab: true as const } : {}),
          ...(face.roof ? { roof: true as const } : {}),
          ...(face.column ? { column: true as const } : {}),
          ...(face.stair ? { stair: true as const } : {}),
          ...(face.railing ? { railing: true as const } : {}),
          ...(face.roofWindow ? { roofWindow: true as const } : {}),
          ...(face.object ? { object: true as const } : {}),
          ...(face.terrain ? { terrain: true as const } : {}),
          ...(face.freeElement ? { freeElement: true as const } : {}),
          ...(face.opening ? { opening: face.opening } : {}),
        };
    }
  }
  return nearest;
}

/** Disposable depth query for one geometry/projection context. Exact narrow phase is unchanged. */
/** Cells per side of the screen grid (NDC −1…1). */
const SCREEN_CELLS = 256;
/**
 * Faces by screen cell (docs/GROSSE_MODELLE.md, F5): each face is listed, in face order, in the
 * cells its padded box touches. Built in two linear passes (count, fill) for every camera,
 * where the former median-split tree sorted all faces at every level: 1.4 s for the 400,000
 * faces of a large imported model, after every turn of the 3D view.
 */
function screenCells(boxes: Float64Array) {
  const n = SCREEN_CELLS;
  const cell = (v: number) => Math.min(n - 1, Math.max(0, Math.floor(((v + 1) / 2) * n)));
  const faces = boxes.length / 4;
  const range = (f: number) => {
    const o = f * 4;
    const [minX, maxX, minY, maxY] = [boxes[o]!, boxes[o + 1]!, boxes[o + 2]!, boxes[o + 3]!];
    // Not indexed, or wholly outside the screen: no query inside the screen can hit it.
    if (Number.isNaN(minX) || maxX < -1 || minX > 1 || maxY < -1 || minY > 1) return null;
    return [cell(minX), cell(maxX), cell(minY), cell(maxY)] as const;
  };
  const counts = new Int32Array(n * n + 1);
  for (let f = 0; f < faces; f++) {
    const r = range(f);
    if (!r) continue;
    for (let cy = r[2]; cy <= r[3]; cy++)
      for (let cx = r[0]; cx <= r[1]; cx++) counts[cy * n + cx + 1]!++;
  }
  for (let i = 1; i <= n * n; i++) counts[i]! += counts[i - 1]!;
  const items = new Int32Array(counts[n * n]!);
  const next = counts.slice(0, n * n);
  for (let f = 0; f < faces; f++) {
    const r = range(f);
    if (!r) continue;
    for (let cy = r[2]; cy <= r[3]; cy++)
      for (let cx = r[0]; cx <= r[1]; cx++) items[next[cy * n + cx]!++] = f;
  }
  return {
    at(x: number, y: number) {
      const c = cell(y) * n + cell(x);
      return items.subarray(counts[c]!, counts[c + 1]!);
    },
  };
}

export function prepareNearestWallSurface(
  solid: Pick<DisplaySurfaces, "faces">,
  project: (point: Vector3) => Vector3,
) {
  // The projected corners only; the kind flags are read from the face itself when hit.
  const source = solid.faces;
  const faces = source.map((face) => ({
    // Read only: no copy of the projected corner.
    points: face.vertices.map((point) => project(point)),
  }));
  const fallback: number[] = [];
  // Padded screen bounds per face; NaN marks a face that is not indexed.
  const boxes = new Float64Array(faces.length * 4).fill(NaN);
  faces.forEach((face, order) => {
    if (!face.points.length || !face.points.every((p) => p.every(Number.isFinite))) {
      fallback.push(order);
      return;
    }
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const p of face.points) {
      minX = Math.min(minX, p[0]);
      maxX = Math.max(maxX, p[0]);
      minY = Math.min(minY, p[1]);
      maxY = Math.max(maxY, p[1]);
    }
    const magnitude = Math.max(1, Math.abs(minX), Math.abs(maxX), Math.abs(minY), Math.abs(maxY));
    // Conservative margin includes the existing barycentric boundary tolerance.
    // Extreme projections use the exact scan rather than risk numeric bounds loss.
    if (magnitude > 1e6) {
      fallback.push(order);
      return;
    }
    const pad = magnitude * 1e-7;
    boxes.set([minX - pad, maxX + pad, minY - pad, maxY + pad], order * 4);
  });
  const cells = screenCells(boxes);
  return (x: number, y: number): ReturnType<typeof nearestWallSurface> => {
    if (![x, y].every(Number.isFinite) || Math.abs(x) > 1 || Math.abs(y) > 1) return null;
    let nearest: ReturnType<typeof nearestWallSurface> = null;
    // The faces of the point's cell whose padded box holds the point, plus the unindexed ones,
    // in face order: the same faces, in the same order, as the former box tree gave.
    const candidates: number[] = [];
    for (const i of cells.at(x, y)) {
      const o = i * 4;
      if (boxes[o]! <= x && boxes[o + 1]! >= x && boxes[o + 2]! <= y && boxes[o + 3]! >= y)
        candidates.push(i);
    }
    if (fallback.length) {
      candidates.push(...fallback);
      candidates.sort((a, b) => a - b);
    }
    for (const i of candidates) {
      const { points } = faces[i]!;
      const face = source[i]!;
      for (const [a, b, c] of faceTriangles(points.length)) {
        const depth = triangleDepth(points[a!]!, points[b!]!, points[c!]!, x, y);
        if (depth !== null && (!nearest || depth < nearest.depth))
          nearest = {
            wallId: face.wallId,
            depth,
            ...(face.slab ? { slab: true as const } : {}),
            ...(face.roof ? { roof: true as const } : {}),
            ...(face.column ? { column: true as const } : {}),
            ...(face.stair ? { stair: true as const } : {}),
            ...(face.railing ? { railing: true as const } : {}),
            ...(face.roofWindow ? { roofWindow: true as const } : {}),
            ...(face.object ? { object: true as const } : {}),
            ...(face.terrain ? { terrain: true as const } : {}),
            ...(face.freeElement ? { freeElement: true as const } : {}),
            ...(face.opening ? { opening: face.opening } : {}),
          };
      }
    }
    return nearest;
  };
}
