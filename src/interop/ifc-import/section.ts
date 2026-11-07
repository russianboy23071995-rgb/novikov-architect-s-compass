/**
 * The plan cut of an IFC reference (docs/IFC_REFERENZ.md, I1): where the triangles of a mesh
 * cross the horizontal plane at a height, as closed or open polylines. Pure geometry, no web-ifc.
 */

export type SectionMesh = { positions: Float32Array; indices: Uint32Array };
export type Point2 = { x: number; y: number };

/** Endpoints closer than this (metres) are joined. */
const JOIN = 1e-5;

/**
 * Segments where the triangles cross `z`. A vertex exactly on the plane counts as above, so a
 * face lying in the plane and an edge through a vertex give no doubled segments.
 */
export function sectionSegments(mesh: SectionMesh, z: number): [Point2, Point2][] {
  const { positions: p, indices } = mesh;
  const segments: [Point2, Point2][] = [];
  const cut = (a: number, b: number): Point2 => {
    const za = p[a * 3 + 2]! - z,
      zb = p[b * 3 + 2]! - z;
    const t = za / (za - zb);
    return {
      x: p[a * 3]! + t * (p[b * 3]! - p[a * 3]!),
      y: p[a * 3 + 1]! + t * (p[b * 3 + 1]! - p[a * 3 + 1]!),
    };
  };
  for (let i = 0; i + 2 < indices.length; i += 3) {
    const v = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
    const above = v.map((k) => p[k * 3 + 2]! >= z);
    const up = above.filter(Boolean).length;
    if (up === 0 || up === 3) continue;
    // The lone vertex on its side and the two edges leaving it.
    const lone = above.findIndex((a) => (up === 1 ? a : !a));
    const a = v[lone]!,
      b = v[(lone + 1) % 3]!,
      c = v[(lone + 2) % 3]!;
    const s0 = cut(a, b),
      s1 = cut(a, c);
    if (Math.hypot(s1.x - s0.x, s1.y - s0.y) > JOIN) segments.push([s0, s1]);
  }
  return segments;
}

/** Joins segments into polylines; a closed one repeats its first point at the end. */
export function joinSegments(segments: readonly [Point2, Point2][]): Point2[][] {
  const key = (p: Point2) => `${Math.round(p.x / JOIN)},${Math.round(p.y / JOIN)}`;
  const at = new Map<string, number[]>();
  segments.forEach(([a, b], i) => {
    for (const k of [key(a), key(b)]) {
      const list = at.get(k);
      if (list) list.push(i);
      else at.set(k, [i]);
    }
  });
  const used = new Uint8Array(segments.length);
  const next = (point: Point2) => {
    for (const i of at.get(key(point)) ?? []) {
      if (used[i]) continue;
      used[i] = 1;
      const [a, b] = segments[i]!;
      return key(a) === key(point) ? b : a;
    }
    return null;
  };
  const lines: Point2[][] = [];
  for (let i = 0; i < segments.length; i++) {
    if (used[i]) continue;
    used[i] = 1;
    const [a, b] = segments[i]!;
    const forward = [a, b];
    for (let p = next(b); p; p = next(p)) forward.push(p);
    if (key(forward.at(-1)!) !== key(a)) {
      const backward: Point2[] = [];
      for (let p = next(a); p; p = next(p)) backward.push(p);
      lines.push([...backward.reverse(), ...forward]);
    } else lines.push(forward);
  }
  return lines;
}
