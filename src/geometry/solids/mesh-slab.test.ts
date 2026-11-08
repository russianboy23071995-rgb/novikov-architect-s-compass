import test from "node:test";
import assert from "node:assert/strict";
import { slabFromMesh } from "./mesh-slab.ts";

// docs/IFC_IMPORT.md, K3: flat slabs read back from triangles.
/** Top triangles at z = 0 over the given triangles in plan, plus one point at the underside. */
function slab(triangles: [number, number][][], bottom = -0.2) {
  const positions: number[] = [],
    indices: number[] = [];
  for (const t of triangles)
    for (const [x, y] of t) {
      indices.push(positions.length / 3);
      positions.push(x, y, 0);
    }
  positions.push(0, 0, bottom);
  return { positions, indices };
}

test("mesh slab: outline of a rectangle and an L, top and underside", () => {
  const r = slab([
    [
      [0, 0],
      [4, 0],
      [4, 3],
    ],
    [
      [0, 0],
      [4, 3],
      [0, 3],
    ],
  ]);
  const s = slabFromMesh(r.positions, r.indices);
  assert.ok(!("reason" in s));
  assert.equal(s.outline.length, 4);
  assert.deepEqual([s.top, s.bottom, s.holes], [0, -0.2, 0]);
  // L: 4 × 4 without the upper right 2 × 2, as four triangles; the inner corner is kept and the
  // point on the long edge (4, 2) only once.
  const l = slab([
    [
      [0, 0],
      [4, 0],
      [4, 2],
    ],
    [
      [0, 0],
      [4, 2],
      [2, 2],
    ],
    [
      [0, 0],
      [2, 2],
      [2, 4],
    ],
    [
      [0, 0],
      [2, 4],
      [0, 4],
    ],
  ]);
  const ls = slabFromMesh(l.positions, l.indices);
  assert.ok(!("reason" in ls));
  assert.equal(ls.outline.length, 6);
});

test("mesh slab: a hole is counted, a sloped plane is none", () => {
  // A 3 × 3 square with a 1 × 1 hole in the middle, as a ring of eight triangles.
  const o = [
    [0, 0],
    [3, 0],
    [3, 3],
    [0, 3],
  ] as [number, number][];
  const i = [
    [1, 1],
    [2, 1],
    [2, 2],
    [1, 2],
  ] as [number, number][];
  const ring: [number, number][][] = [];
  for (let k = 0; k < 4; k++) {
    const a = o[k]!,
      b = o[(k + 1) % 4]!,
      c = i[(k + 1) % 4]!,
      d = i[k]!;
    ring.push([a, b, c], [a, c, d]);
  }
  const h = slab(ring);
  const hs = slabFromMesh(h.positions, h.indices);
  assert.ok(!("reason" in hs));
  assert.equal(hs.outline.length, 4);
  assert.equal(hs.holes, 1);
  // A plane rising from 0 to 1 m: no flat top.
  const sloped = slabFromMesh([0, 0, 0, 4, 0, 1, 4, 3, 1, 0, 3, 0], [0, 1, 2, 0, 2, 3]);
  assert.ok("reason" in sloped);
});
