import test from "node:test";
import assert from "node:assert/strict";
import { schoolPlanFixture } from "../../../../benchmarks/school-plan-fixture.ts";
import { storeyOpenings, wallOpenings } from "./openings.ts";

// Phase 2, L1 (docs/performance/PHASE2_LEISTUNG.md): the per-wall list equals filtering the storey
// list, and a changed storey never reuses an older list.
test("wall openings: same entries as filtering, recomputed when the storey changes", () => {
  const storey = schoolPlanFixture().storeys[0]!;
  assert.ok((storey.doors ?? []).length > 0, "fixture has doors");
  const all = storeyOpenings(storey);
  assert.equal(storeyOpenings(storey), all, "one list per storey snapshot");
  for (const wall of storey.walls)
    assert.deepEqual(
      wallOpenings(storey, wall.id),
      all.filter((o) => o.wallId === wall.id),
    );
  assert.deepEqual(wallOpenings(storey, "missing"), []);
  // Same storey object, replaced door array (as a non-owned edit would do): new list.
  const changed = { ...storey, doors: storey.doors!.slice(1) };
  assert.equal(storeyOpenings(changed).length, all.length - 1);
  const mutable = { ...storey };
  const first = storeyOpenings(mutable);
  mutable.windows = mutable.windows.slice(1);
  assert.notEqual(storeyOpenings(mutable), first);
  assert.equal(storeyOpenings(mutable).length, all.length - 1);
});
