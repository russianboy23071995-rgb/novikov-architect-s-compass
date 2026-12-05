import test from "node:test";
import assert from "node:assert/strict";
import { flushEdgeSnap } from "./flush-snap.ts";
import type { SnapReference } from "../../constraints/snapping/engine.ts";

// docs/KANTE_SHIFT_FANG.md: the right edge of a hatch (x = 4, normal +x) with Shift.
const anchor = { x: 4, y: 1 };
const normal = { x: 1, y: 0 };
const ref = (x: number, y: number, entityId = "wall-1"): SnapReference => ({
  entityId,
  feature: "corner",
  point: { x, y },
});

test("a corner off the axis carries the edge to its x; the edge does not turn", () => {
  const c = flushEdgeSnap(anchor, normal, { x: 6.02, y: 3.01 }, [ref(6, 3)], [], 0.1);
  assert.equal(c?.kind, "flush");
  assert.deepEqual(c?.worldPoint, { x: 6, y: 1 });
  assert.deepEqual(c?.guideOrigin, { x: 6, y: 3 });
  assert.equal(c?.sourceEntityId, null);
  // Too far from the pointer: nothing.
  assert.equal(flushEdgeSnap(anchor, normal, { x: 6.3, y: 3 }, [ref(6, 3)], [], 0.1), null);
});

test("a parallel line near the pointer: the edge lies on it; an oblique line is ignored", () => {
  const wall = { start: { x: 7.25, y: 5 }, end: { x: 7.25, y: 9 }, source: ref(7.25, 5) };
  const c = flushEdgeSnap(anchor, normal, { x: 7.2, y: 6 }, [], [wall], 0.1);
  assert.deepEqual(c?.worldPoint, { x: 7.25, y: 1 });
  const oblique = { start: { x: 7, y: 5 }, end: { x: 8, y: 9 }, source: ref(7, 5) };
  assert.equal(flushEdgeSnap(anchor, normal, { x: 7.25, y: 6 }, [], [oblique], 0.1), null);
});

test("a point near the pointer wins over a line; an oblique edge moves along its normal", () => {
  const wall = { start: { x: 6.05, y: 0 }, end: { x: 6.05, y: 9 }, source: ref(6.05, 0) };
  const c = flushEdgeSnap(anchor, normal, { x: 6.04, y: 3 }, [ref(6, 3.02)], [wall], 0.1);
  assert.deepEqual(c?.worldPoint, { x: 6, y: 1 });
  const n = { x: 1, y: 1 };
  const d = flushEdgeSnap({ x: 0, y: 0 }, n, { x: 2, y: 0 }, [ref(2, 0)], [], 0.1);
  assert.ok(Math.abs(d!.worldPoint.x - 1) < 1e-12 && Math.abs(d!.worldPoint.y - 1) < 1e-12);
});
