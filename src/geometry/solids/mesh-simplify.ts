/**
 * Coarser mesh of a very heavy imported element (docs/GROSSE_MODELLE.md, S5): vertices in the
 * same grid cell become one (at their mean), triangles that collapse to a line or a point and
 * repeated triangles are dropped. Large surfaces keep their shape; details smaller than the cell
 * (profiles, screws, mullion edges) disappear. The cell grows until the mesh has at most
 * `target` triangles; the result says which cell was used.
 */
export const SIMPLIFY_CELLS = [0.02, 0.05, 0.1, 0.2, 0.5, 1] as const;

export type SimplifiedMesh = {
  positions: Float32Array;
  indices: Uint32Array;
  /** Grid cell in metres, or 0 when the mesh was small enough already. */
  cell: number;
};

/** One clustering pass with the given cell (metres). */
export function clusterMesh(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  cell: number,
): { positions: Float32Array; indices: Uint32Array } {
  const ids = new Map<string, number>();
  const sums: number[] = [];
  const counts: number[] = [];
  const remap = new Uint32Array(positions.length / 3);
  for (let v = 0; v < remap.length; v++) {
    const x = positions[v * 3]!,
      y = positions[v * 3 + 1]!,
      z = positions[v * 3 + 2]!;
    const key = `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
    let id = ids.get(key);
    if (id === undefined) {
      id = counts.length;
      ids.set(key, id);
      sums.push(0, 0, 0);
      counts.push(0);
    }
    sums[id * 3]! += x;
    sums[id * 3 + 1]! += y;
    sums[id * 3 + 2]! += z;
    counts[id]!++;
    remap[v] = id;
  }
  const out = new Float32Array(counts.length * 3);
  for (let i = 0; i < counts.length; i++)
    for (let a = 0; a < 3; a++) out[i * 3 + a] = sums[i * 3 + a]! / counts[i]!;
  const seen = new Set<string>();
  const kept: number[] = [];
  for (let t = 0; t + 2 < indices.length; t += 3) {
    const a = remap[indices[t]!]!,
      b = remap[indices[t + 1]!]!,
      c = remap[indices[t + 2]!]!;
    if (a === b || b === c || a === c) continue;
    // The same triangle in either winding once only; both windings are kept apart because
    // they face opposite sides of a thin surface.
    const r = a < b && a < c ? [a, b, c] : b < c ? [b, c, a] : [c, a, b];
    const key = `${r[0]},${r[1]},${r[2]}`;
    if (seen.has(key)) continue;
    seen.add(key);
    kept.push(a, b, c);
  }
  return { positions: out, indices: Uint32Array.from(kept) };
}

/** The mesh with at most `target` triangles, with the smallest cell that reaches it. */
export function simplifyMesh(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  target: number,
): SimplifiedMesh {
  if (indices.length / 3 <= target)
    return {
      positions: Float32Array.from(positions),
      indices: Uint32Array.from(indices),
      cell: 0,
    };
  let last: { positions: Float32Array; indices: Uint32Array } = {
      positions: new Float32Array(),
      indices: new Uint32Array(),
    },
    cell = 0;
  for (const c of SIMPLIFY_CELLS) {
    last = clusterMesh(positions, indices, c);
    cell = c;
    if (last.indices.length / 3 <= target) break;
  }
  return { ...last, cell };
}
