import test from "node:test";
import assert from "node:assert/strict";
import { clusterMesh, simplifyMesh } from "./mesh-simplify.ts";

// docs/GROSSE_MODELLE.md, S5: a heavy imported mesh made coarser by vertex clustering.
/** A 2 × 1 m pane in the x-z plane split into n × n quads, as triangles. */
function pane(n: number) {
  const positions: number[] = [],
    indices: number[] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) positions.push((2 * i) / n, 0, j / n);
  const at = (i: number, j: number) => i * (n + 1) + j;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      indices.push(
        at(i, j),
        at(i + 1, j),
        at(i + 1, j + 1),
        at(i, j),
        at(i + 1, j + 1),
        at(i, j + 1),
      );
  return { positions: new Float32Array(positions), indices: new Uint32Array(indices) };
}
const extent = (positions: Float32Array) => {
  let minX = Infinity,
    maxX = -Infinity,
    minZ = Infinity,
    maxZ = -Infinity;
  for (let k = 0; k < positions.length; k += 3) {
    minX = Math.min(minX, positions[k]!);
    maxX = Math.max(maxX, positions[k]!);
    minZ = Math.min(minZ, positions[k + 2]!);
    maxZ = Math.max(maxZ, positions[k + 2]!);
  }
  return [maxX - minX, maxZ - minZ] as const;
};

test("mesh simplify: clustering keeps the surface and drops collapsed triangles", () => {
  const fine = pane(100); // 20,000 triangles, 2 cm grid
  const coarse = clusterMesh(fine.positions, fine.indices, 0.1);
  assert.ok(coarse.indices.length / 3 < 1000, `${coarse.indices.length / 3}`);
  assert.ok(coarse.indices.length > 0);
  const [w, h] = extent(coarse.positions);
  assert.ok(w > 1.8 && h > 0.8, `${w} ${h}`);
  // No triangle has two equal corners.
  for (let t = 0; t < coarse.indices.length; t += 3) {
    const [a, b, c] = [coarse.indices[t], coarse.indices[t + 1], coarse.indices[t + 2]];
    assert.ok(a !== b && b !== c && a !== c);
  }
});

test("mesh simplify: the smallest cell reaching the target; small meshes unchanged", () => {
  const fine = pane(100);
  const result = simplifyMesh(fine.positions, fine.indices, 2000);
  assert.ok(result.indices.length / 3 <= 2000);
  assert.ok(result.cell > 0);
  const small = simplifyMesh(fine.positions, fine.indices, 50_000);
  assert.equal(small.cell, 0);
  assert.equal(small.indices.length, fine.indices.length);
});
