import test from "node:test";
import assert from "node:assert/strict";
import { schoolProject } from "./auto-dimension-fixture.ts";
import { previewAutoDimensions } from "../src/application/dimensions/auto.ts";
import { createHistory } from "../src/application/history/project-history.ts";
import { dimensionValues } from "../src/domain/elements/dimension/model.ts";

// docs/AUTO_BEMASSUNG.md, PR-M3: the test school – E shape, 60 × 36 m, five storeys.

const ids = () => {
  let n = 0;
  return (kind: string) => `${kind}-${++n}`;
};
const mm = (values: number[]) => values.map((v) => Math.round(v * 1000));

test("school: every storey gets the same 13 chains; the E shows as projections from the top only", () => {
  const project = createHistory(schoolProject()).present;
  assert.equal(project.storeys.length, 5);
  assert.equal(
    project.storeys.reduce((sum, s) => sum + s.walls.length, 0),
    130,
  );
  const auto = previewAutoDimensions(project, {}, ids());
  assert.deepEqual(
    auto.perStorey.map((s) => s.chains),
    [13, 13, 13, 13, 13],
  );
  assert.deepEqual(auto.notes, []);
  const chains = (storey: number, side: string) =>
    auto.result.storeys[storey]!.dimensions!.filter((d) => d.auto!.side === side).map((d) => ({
      chain: d.auto!.chain,
      values: mm(dimensionValues(d)),
    }));
  // Seen from the top the three wings stand 24 m in front of the main bar.
  const top = chains(0, "top");
  assert.deepEqual(
    top.map((c) => c.chain),
    ["projections", "openings", "walls", "overall"],
  );
  assert.deepEqual(top[0]!.values, [12365, 11635, 12365, 11635, 12365]);
  assert.deepEqual(top.at(-1)!.values, [60365]);
  // From the other sides the outline is plain.
  for (const side of ["bottom", "left", "right"])
    assert.deepEqual(
      chains(0, side).map((c) => c.chain),
      ["openings", "walls", "overall"],
      side,
    );
  // Bottom: 16 windows of 2,01 m with their piers; eight classrooms between 11,5 cm partitions.
  const bottom = chains(0, "bottom");
  assert.equal(bottom[0]!.values.filter((v) => v === 2010).length, 16);
  assert.equal(bottom[0]!.values.length, 33);
  assert.deepEqual(
    bottom[1]!.values,
    [365, 7260, 115, 7385, 115, 7385, 115, 7385, 115, 7385, 115, 7385, 115, 7385, 115, 7260, 365],
  );
  // Every chain adds up to the overall measure of its side.
  for (const side of ["bottom", "top", "left", "right"]) {
    const all = chains(2, side);
    const total = all.at(-1)!.values[0]!;
    for (const c of all)
      assert.ok(Math.abs(c.values.reduce((a, b) => a + b, 0) - total) <= 1, `${side} ${c.chain}`);
  }
  // All storeys alike.
  assert.deepEqual(chains(4, "top"), top);
});

test("school: the whole building is dimensioned well within a second, again just as fast", () => {
  const project = createHistory(schoolProject()).present;
  const newId = ids();
  previewAutoDimensions(project, {}, newId);
  const start = performance.now();
  const first = previewAutoDimensions(project, {}, newId);
  const once = performance.now() - start;
  const again = performance.now();
  const second = previewAutoDimensions(first.result, {}, newId);
  const twice = performance.now() - again;
  // Measured about 25 ms on the development machine; the limit leaves room for slow CI.
  assert.ok(once < 1000, `${once} ms`);
  assert.ok(twice < 1000, `${twice} ms`);
  assert.deepEqual(
    second.perStorey.map((s) => s.replaced),
    [13, 13, 13, 13, 13],
  );
});
