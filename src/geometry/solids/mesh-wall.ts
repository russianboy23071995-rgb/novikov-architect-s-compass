/**
 * A straight wall read back from triangles (docs/IFC_IMPORT.md, K1): the smallest rectangle
 * around the wall's plan footprint gives axis, length and thickness, the heights give foot and
 * top. Openings do not matter, only the outline. A footprint that does not fill its rectangle
 * (a curved or polygonal wall) is no straight wall. Pure geometry.
 */

export type Point2 = { x: number; y: number };
export type MeshWall = {
  start: Point2;
  end: Point2;
  thickness: number;
  bottom: number;
  top: number;
};

/** Least share of its rectangle a straight wall's footprint fills (mitred ends lose a little). */
export const STRAIGHT_FILL = 0.85;
/** Thickness range taken as a wall (metres). */
export const WALL_THICKNESS = { min: 0.02, max: 2 } as const;

const cross = (o: Point2, a: Point2, b: Point2) =>
  (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

/** Convex hull, counterclockwise, without collinear points (monotone chain). */
export function convexHull(points: readonly Point2[]): Point2[] {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  if (sorted.length < 3) return sorted;
  const lower: Point2[] = [],
    upper: Point2[] = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower.at(-2)!, lower.at(-1)!, p) <= 1e-12) lower.pop();
    lower.push(p);
  }
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i]!;
    while (upper.length >= 2 && cross(upper.at(-2)!, upper.at(-1)!, p) <= 1e-12) upper.pop();
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

const area = (polygon: readonly Point2[]) =>
  Math.abs(
    polygon.reduce((sum, p, i) => {
      const q = polygon[(i + 1) % polygon.length]!;
      return sum + p.x * q.y - q.x * p.y;
    }, 0),
  ) / 2;

/** Smallest rectangle around a convex polygon: one side lies on a hull edge. */
export function minimumRectangle(hull: readonly Point2[]) {
  let best: { u: Point2; v: Point2; min: Point2; max: Point2; area: number } | null = null;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i]!,
      b = hull[(i + 1) % hull.length]!;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length < 1e-9) continue;
    const u = { x: (b.x - a.x) / length, y: (b.y - a.y) / length },
      v = { x: -u.y, y: u.x };
    const min = { x: Infinity, y: Infinity },
      max = { x: -Infinity, y: -Infinity };
    for (const p of hull) {
      const s = p.x * u.x + p.y * u.y,
        t = p.x * v.x + p.y * v.y;
      min.x = Math.min(min.x, s);
      max.x = Math.max(max.x, s);
      min.y = Math.min(min.y, t);
      max.y = Math.max(max.y, t);
    }
    const size = (max.x - min.x) * (max.y - min.y);
    if (!best || size < best.area - 1e-12) best = { u, v, min, max, area: size };
  }
  return best;
}

/**
 * The straight wall of a mesh (positions x, y, z in metres), or the reason it is none.
 * Directions are normalised so that the axis runs along +x, or +y for a wall along y.
 */
export function wallFromMesh(positions: ArrayLike<number>): MeshWall | { reason: string } {
  const points: Point2[] = [];
  let bottom = Infinity,
    top = -Infinity;
  for (let k = 0; k + 2 < positions.length; k += 3) {
    points.push({ x: positions[k]!, y: positions[k + 1]! });
    bottom = Math.min(bottom, positions[k + 2]!);
    top = Math.max(top, positions[k + 2]!);
  }
  const hull = convexHull(points);
  const rect = hull.length >= 3 ? minimumRectangle(hull) : null;
  if (!rect || !(top - bottom > 0.01)) return { reason: "keine Fläche" };
  let u = rect.u;
  let length = rect.max.x - rect.min.x,
    thickness = rect.max.y - rect.min.y;
  if (thickness > length) {
    [length, thickness] = [thickness, length];
    u = rect.v;
  }
  if (thickness < WALL_THICKNESS.min || thickness > WALL_THICKNESS.max)
    return { reason: `Dicke ${thickness.toFixed(2)} m` };
  if (area(hull) < STRAIGHT_FILL * length * thickness) return { reason: "nicht gerade" };
  // Rectangle centre back in plan coordinates (u, v are orthonormal).
  const rc = {
    x: ((rect.min.x + rect.max.x) / 2) * rect.u.x + ((rect.min.y + rect.max.y) / 2) * rect.v.x,
    y: ((rect.min.x + rect.max.x) / 2) * rect.u.y + ((rect.min.y + rect.max.y) / 2) * rect.v.y,
  };
  // A stable direction: along +x, or along +y when the wall runs (almost) north–south.
  if (u.x < -1e-9 || (Math.abs(u.x) <= 1e-9 && u.y < 0)) u = { x: -u.x, y: -u.y };
  return {
    start: { x: rc.x - (u.x * length) / 2, y: rc.y - (u.y * length) / 2 },
    end: { x: rc.x + (u.x * length) / 2, y: rc.y + (u.y * length) / 2 },
    thickness,
    bottom,
    top,
  };
}

/**
 * Joins wall ends as drawn walls join (K1): where two axes meet near both ends, both ends move
 * to the crossing (corner); where an end lies near the middle of another wall, it moves onto
 * that axis (T-junction). `reach` is how far an end may move, per wall (e.g. the larger
 * thickness of the pair). Walls are returned as new objects.
 */
export function joinWallEnds<W extends { start: Point2; end: Point2; thickness: number }>(
  walls: readonly W[],
): W[] {
  const out = walls.map((w) => ({ ...w, start: { ...w.start }, end: { ...w.end } }));
  const meet = (a: W, b: W) => {
    const d1 = { x: a.end.x - a.start.x, y: a.end.y - a.start.y },
      d2 = { x: b.end.x - b.start.x, y: b.end.y - b.start.y };
    const den = d1.x * d2.y - d1.y * d2.x;
    const l1 = Math.hypot(d1.x, d1.y),
      l2 = Math.hypot(d2.x, d2.y);
    // Parallel or nearly (under about 5°): no crossing.
    if (Math.abs(den) < Math.sin((5 * Math.PI) / 180) * l1 * l2) return null;
    const t = ((b.start.x - a.start.x) * d2.y - (b.start.y - a.start.y) * d2.x) / den;
    const s = ((b.start.x - a.start.x) * d1.y - (b.start.y - a.start.y) * d1.x) / den;
    return { p: { x: a.start.x + t * d1.x, y: a.start.y + t * d1.y }, t, s, l1, l2 };
  };
  const ends = ["start", "end"] as const;
  for (let i = 0; i < out.length; i++)
    for (const endA of ends)
      for (let j = 0; j < out.length; j++) {
        if (i === j) continue;
        const a = out[i]!,
          b = out[j]!;
        const m = meet(a, b);
        if (!m) continue;
        const reach = Math.max(a.thickness, b.thickness);
        const e = a[endA];
        if (Math.hypot(m.p.x - e.x, m.p.y - e.y) > reach) continue;
        // Where on b the crossing lies, in metres from its ends.
        const fromStart = m.s * m.l2,
          fromEnd = (1 - m.s) * m.l2;
        if (Math.abs(fromStart) <= reach || Math.abs(fromEnd) <= reach) {
          // Corner: both ends to the crossing.
          const endB = Math.abs(fromStart) <= Math.abs(fromEnd) ? "start" : "end";
          a[endA] = { ...m.p };
          b[endB] = { ...m.p };
        } else if (fromStart > 0 && fromEnd > 0) a[endA] = { ...m.p };
      }
  return out as W[];
}
