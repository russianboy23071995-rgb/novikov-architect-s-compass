/**
 * A flat slab read back from triangles (docs/IFC_IMPORT.md, K3): its top face (triangles lying
 * flat at the highest level) gives the outline, the heights give top and thickness. A slab
 * without a flat top (a sloped roof plane) is none. Holes are not kept: the outer outline only.
 * Pure geometry.
 */
import type { Point2 } from "./mesh-wall.ts";

export type MeshSlab = { outline: Point2[]; top: number; bottom: number; holes: number };

/** Points this close (metres) are one point. */
const SAME = 1e-4;

const signedArea = (ring: readonly Point2[]) =>
  ring.reduce((sum, p, i) => {
    const q = ring[(i + 1) % ring.length]!;
    return sum + p.x * q.y - q.x * p.y;
  }, 0) / 2;

/** Drops points on a straight line between their neighbours. */
function withoutCollinear(ring: Point2[]): Point2[] {
  let out = ring;
  for (let changed = true; changed && out.length > 3;) {
    changed = false;
    for (let i = 0; i < out.length; i++) {
      const a = out[(i + out.length - 1) % out.length]!,
        b = out[i]!,
        c = out[(i + 1) % out.length]!;
      const cross = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
      if (Math.abs(cross) < 1e-8 * Math.max(1, Math.hypot(c.x - a.x, c.y - a.y))) {
        out = [...out.slice(0, i), ...out.slice(i + 1)];
        changed = true;
        break;
      }
    }
  }
  return out;
}

export function slabFromMesh(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): MeshSlab | { reason: string } {
  let top = -Infinity,
    bottom = Infinity;
  for (let k = 2; k < positions.length; k += 3) {
    top = Math.max(top, positions[k]!);
    bottom = Math.min(bottom, positions[k]!);
  }
  if (!(top - bottom > 0.005)) return { reason: "keine Stärke" };
  // Vertices by plan position, so that faces sharing an edge share its key.
  const keyOf = (i: number) =>
    `${Math.round(positions[i * 3]! / SAME)},${Math.round(positions[i * 3 + 1]! / SAME)}`;
  const point = new Map<string, Point2>();
  const edges = new Map<string, { a: string; b: string; n: number }>();
  let flat = 0;
  for (let t = 0; t + 2 < indices.length; t += 3) {
    const v = [indices[t]!, indices[t + 1]!, indices[t + 2]!];
    if (!v.every((i) => Math.abs(positions[i * 3 + 2]! - top) < 0.001)) continue;
    const keys = v.map(keyOf);
    if (new Set(keys).size < 3) continue;
    v.forEach((i, j) => point.set(keys[j]!, { x: positions[i * 3]!, y: positions[i * 3 + 1]! }));
    const ring = keys.map((k) => point.get(k)!);
    flat += Math.abs(signedArea(ring));
    for (let j = 0; j < 3; j++) {
      const a = keys[j]!,
        b = keys[(j + 1) % 3]!;
      const id = a < b ? `${a}|${b}` : `${b}|${a}`;
      const e = edges.get(id);
      if (e) e.n++;
      else edges.set(id, { a, b, n: 1 });
    }
  }
  if (!flat) return { reason: "geneigt" };
  // Edges used by one top triangle only are the outline (and holes).
  const next = new Map<string, string[]>();
  for (const e of edges.values()) {
    if (e.n !== 1) continue;
    next.set(e.a, [...(next.get(e.a) ?? []), e.b]);
    next.set(e.b, [...(next.get(e.b) ?? []), e.a]);
  }
  const used = new Set<string>();
  const rings: Point2[][] = [];
  for (const start of next.keys()) {
    if ([...(next.get(start) ?? [])].every((n) => used.has(`${start}|${n}`))) continue;
    const ring = [start];
    let prev = start,
      at = next.get(start)!.find((n) => !used.has(`${start}|${n}`))!;
    used.add(`${start}|${at}`).add(`${at}|${start}`);
    for (let guard = 0; at !== start && guard < next.size + 1; guard++) {
      ring.push(at);
      const options = (next.get(at) ?? []).filter((n) => n !== prev && !used.has(`${at}|${n}`));
      if (!options.length) break;
      const go = options[0]!;
      used.add(`${at}|${go}`).add(`${go}|${at}`);
      prev = at;
      at = go;
    }
    if (at === start && ring.length >= 3) rings.push(ring.map((k) => point.get(k)!));
  }
  if (!rings.length) return { reason: "kein Umriss" };
  rings.sort((a, b) => Math.abs(signedArea(b)) - Math.abs(signedArea(a)));
  const outline = withoutCollinear(rings[0]!);
  if (outline.length < 3) return { reason: "kein Umriss" };
  // The top face must cover most of the outline, else it is a sloped slab with a flat edge.
  const outer = Math.abs(signedArea(outline));
  const holes = rings.slice(1).reduce((s, r) => s + Math.abs(signedArea(r)), 0);
  if (flat < 0.9 * (outer - holes)) return { reason: "geneigt" };
  return { outline, top, bottom, holes: rings.length - 1 };
}
