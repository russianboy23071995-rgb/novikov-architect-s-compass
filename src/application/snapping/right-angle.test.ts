import test from "node:test";
import assert from "node:assert/strict";
import { catchRightAngle, catchSnapRightAngle, quarterDeviation } from "./right-angle.ts";

// W1 / ZR4: almost right angles caught while drawing.
const origin = { x: 2, y: 1 };
const at = (deg: number, length = 5) => ({
  x: origin.x + Math.cos((deg * Math.PI) / 180) * length,
  y: origin.y + Math.sin((deg * Math.PI) / 180) * length,
});
const angleOf = (p: { x: number; y: number }) =>
  (Math.atan2(p.y - origin.y, p.x - origin.x) * 180) / Math.PI;

test("right angle: 89.99° to the axis becomes exactly 90°, the length stays", () => {
  const caught = catchRightAngle(origin, at(89.99), [], 0.1);
  assert.equal(caught.x, origin.x);
  assert.ok(Math.abs(caught.y - origin.y - 5) < 1e-12);
  const flat = catchRightAngle(origin, at(-0.05), [], 0.1);
  assert.equal(flat.y, origin.y);
  assert.ok(Math.abs(flat.x - origin.x - 5) < 1e-12);
});

test("right angle: relative to the previous wall, also when it slants", () => {
  const previous = { x: Math.cos((30 * Math.PI) / 180), y: Math.sin((30 * Math.PI) / 180) };
  const caught = catchRightAngle(origin, at(119.93), [previous], 0.1);
  assert.ok(Math.abs(angleOf(caught) - 120) < 1e-9);
  assert.ok(Math.abs(Math.hypot(caught.x - origin.x, caught.y - origin.y) - 5) < 1e-12);
});

test("right angle: a slanting wall on purpose and an exact wall stay", () => {
  const slant = at(87);
  assert.equal(catchRightAngle(origin, slant, [], 0.1), slant);
  assert.deepEqual(catchRightAngle(origin, at(89.8), [], 0.1), at(89.8));
  assert.notDeepEqual(catchRightAngle(origin, at(89.8), [], 0.5), at(89.8));
  const exact = { x: origin.x, y: origin.y + 3 };
  assert.equal(catchRightAngle(origin, exact, [], 0.1), exact);
  assert.deepEqual(catchRightAngle(origin, at(89.99), [], 0), at(89.99));
});

test("right angle: only free points; a caught feature stays exact", () => {
  const free = { point: at(90.02), candidate: null };
  assert.equal(catchSnapRightAngle(free, origin, [], 0.1).point.x, origin.x);
  const caught = {
    point: at(90.02),
    candidate: { kind: "endpoint", worldPoint: at(90.02) } as never,
  };
  assert.equal(catchSnapRightAngle(caught, origin, [], 0.1), caught);
  assert.equal(catchSnapRightAngle(free, null, [], 0.1), free);
});

test("right angle: deviation from the nearest quarter", () => {
  assert.ok(Math.abs(quarterDeviation(Math.PI / 2 + 0.01) - 0.01) < 1e-12);
  assert.ok(Math.abs(quarterDeviation(-Math.PI - 0.02) + 0.02) < 1e-12);
});
