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

test("school: every storey gets the same 25 chains; the E shows as projections from the top, the recess walls get their own chains", () => {
  const project = createHistory(schoolProject()).present;
  assert.equal(project.storeys.length, 5);
  assert.equal(
    project.storeys.reduce((sum, s) => sum + s.walls.length, 0),
    130,
  );
  const auto = previewAutoDimensions(project, {}, ids());
  assert.deepEqual(
    auto.perStorey.map((s) => s.chains),
    [25, 25, 25, 25, 25],
  );
  assert.deepEqual(auto.notes, []);
  assert.deepEqual(auto.hints, []);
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
  // From the bottom the outline is plain.
  assert.deepEqual(
    chains(0, "bottom").map((c) => c.chain),
    ["openings", "walls", "overall"],
  );
  // Left and right: the two recess walls looking that way, then the outline (Kubatur, PR-K1).
  for (const side of ["left", "right"]) {
    const all = chains(0, side);
    assert.deepEqual(
      all.map((c) => c.chain),
      [
        "openings",
        "walls",
        "overall",
        "openings",
        "walls",
        "overall",
        "openings",
        "walls",
        "overall",
      ],
      side,
    );
    // Each recess wall: 24 m from the back wall of the recess to the end of the wing, six
    // windows, two partitions and the end wall behind it.
    for (const start of [0, 3]) {
      assert.deepEqual(all[start + 2]!.values, [24000], side);
      assert.equal(all[start]!.values.filter((v) => v === 2010).length, 6, side);
      assert.deepEqual(all[start + 1]!.values.length, 6, side);
    }
    assert.deepEqual(all[8]!.values, [36365], side);
  }
  // Every one of the 75 windows of a storey is dimensioned.
  const openings = auto.result.storeys[0]!.dimensions!.filter((d) => d.auto!.chain === "openings");
  assert.equal(
    openings.reduce((sum, d) => sum + mm(dimensionValues(d)).filter((v) => v === 2010).length, 0),
    75,
  );
  // Bottom: 16 windows of 2,01 m with their piers; eight classrooms between 11,5 cm partitions.
  const bottom = chains(0, "bottom");
  assert.equal(bottom[0]!.values.filter((v) => v === 2010).length, 16);
  assert.equal(bottom[0]!.values.length, 33);
  assert.deepEqual(
    bottom[1]!.values,
    [365, 7260, 115, 7385, 115, 7385, 115, 7385, 115, 7385, 115, 7385, 115, 7385, 115, 7260, 365],
  );
  // Every chain adds up to the overall measure of its facade.
  for (const side of ["bottom", "top", "left", "right"]) {
    const all = chains(2, side);
    for (let i = 0; i < all.length; i++) {
      const total = all.slice(i).find((c) => c.chain === "overall")!.values[0]!;
      assert.ok(
        Math.abs(all[i]!.values.reduce((a, b) => a + b, 0) - total) <= 1,
        `${side} ${all[i]!.chain}`,
      );
    }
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
  // Measured about 30 ms on the development machine; the limit leaves room for slow CI.
  assert.ok(once < 1000, `${once} ms`);
  assert.ok(twice < 1000, `${twice} ms`);
  assert.deepEqual(
    second.perStorey.map((s) => s.replaced),
    [25, 25, 25, 25, 25],
  );
});
