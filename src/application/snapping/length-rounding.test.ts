import test from "node:test";
import assert from "node:assert/strict";
import { lengthRoundable, roundLengthFrom, roundSnapLength } from "./length-rounding.ts";
import {
  dimensionUnitsFor,
  formatLength,
  formatLengthWithUnit,
} from "../measurement/length-format.ts";
import type { SnapCandidate } from "../../constraints/snapping/engine.ts";

// docs/ZAHLEN_RUNDUNG.md, ZR1 and ZR2.
const candidate = (
  kind: SnapCandidate["kind"],
  extra: Partial<SnapCandidate> = {},
): SnapCandidate => ({
  kind,
  worldPoint: { x: 0, y: 0 },
  distanceOnScreen: 0,
  sourceEntityId: null,
  sourceFeature: kind,
  priority: 0,
  ...extra,
});

test("5 mm: 3,8837 m along the x axis become 3,885 m, the direction stays", () => {
  const p = roundLengthFrom({ x: 1, y: 2 }, { x: 4.8837, y: 2 }, 0.005);
  assert.deepEqual(p, { x: 4.885, y: 2 });
  const q = roundLengthFrom({ x: 0, y: 0 }, { x: 3, y: 4.0007 }, 0.005);
  assert.ok(Math.abs(Math.hypot(q.x, q.y) - 5) < 1e-12);
  assert.ok(Math.abs(q.y / q.x - 4.0007 / 3) < 1e-12);
  assert.deepEqual(roundLengthFrom({ x: 0, y: 0 }, { x: 0, y: -2.3412 }, 0.01), { x: 0, y: -2.34 });
  // Shorter than half a step: the point stays, never collapses onto the origin.
  assert.deepEqual(roundLengthFrom({ x: 0, y: 0 }, { x: 0.001, y: 0 }, 0.005), { x: 0.001, y: 0 });
});

test("a corner, end, middle, intersection or grid point stays exact", () => {
  const origin = { x: 0, y: 0 };
  for (const kind of [
    "endpoint",
    "midpoint",
    "intersection",
    "segment-intersection",
    "grid",
  ] as const)
    assert.equal(lengthRoundable(candidate(kind), origin), false, kind);
  assert.equal(lengthRoundable(null, origin), true);
  assert.equal(lengthRoundable(candidate("horizontal", { guideOrigin: origin }), origin), true);
  assert.equal(lengthRoundable(candidate("angle", { guideOrigin: origin }), origin), true);
  // Aligned with another point: rounding along the origin direction would leave that line.
  assert.equal(
    lengthRoundable(candidate("vertical", { guideOrigin: { x: 5, y: 3 } }), origin),
    false,
  );
  const exact = { point: { x: 3.8837, y: 0 }, candidate: candidate("endpoint") };
  assert.equal(roundSnapLength(exact, origin, 0.005), exact);
  const free = roundSnapLength({ point: { x: 3.8837, y: 0 }, candidate: null }, origin, 0.005);
  assert.deepEqual(free.point, { x: 3.885, y: 0 });
  const guided = roundSnapLength(
    { point: { x: 3.8837, y: 0 }, candidate: candidate("horizontal", { guideOrigin: origin }) },
    origin,
    0.005,
  );
  assert.deepEqual(guided.candidate?.worldPoint, { x: 3.885, y: 0 });
  assert.equal(roundSnapLength(exact, origin, 0), exact);
  assert.equal(roundSnapLength(exact, null, 0.005), exact);
});

test("lengths as 3,885 m, 3,88⁵ m or 388,5 cm", () => {
  assert.equal(formatLengthWithUnit(3.885), "3,885 m");
  assert.equal(formatLengthWithUnit(3.885, "architecture"), "3,88⁵ m");
  assert.equal(formatLength(3.88, "architecture"), "3,88");
  assert.equal(formatLength(0.885, "architecture"), "0,88⁵");
  assert.equal(formatLength(12, "architecture"), "12,00");
  assert.equal(formatLengthWithUnit(3.885, "cm"), "388,5 cm");
  assert.equal(formatLength(3.88, "cm"), "388");
  assert.equal(formatLength(1234.5), "1.234,500");
  assert.equal(formatLength(-0.125, "architecture"), "-0,12⁵");
  assert.equal(dimensionUnitsFor("architecture"), "m-cm");
  assert.equal(dimensionUnitsFor("cm"), "cm");
  assert.equal(dimensionUnitsFor("m3"), "m");
});
