import test from "node:test";
import assert from "node:assert/strict";
import { joinWallEnds, wallFromMesh, type Point2 } from "./mesh-wall.ts";

// docs/IFC_IMPORT.md, K1: straight walls read back from triangles.
/** A prism over a plan polygon from z0 to z1, as positions (only the points matter). */
function prism(outline: Point2[], z0: number, z1: number): number[] {
  return outline.flatMap((p) => [p.x, p.y, z0, p.x, p.y, z1]);
}
const near = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) < eps;
const nearPoint = (p: Point2, q: Point2, eps = 1e-9) => near(p.x, q.x, eps) && near(p.y, q.y, eps);

test("mesh wall: axis, length, thickness and heights of a box, also turned", () => {
  const w = wallFromMesh(
    prism(
      [
        { x: 0, y: -0.12 },
        { x: 5, y: -0.12 },
        { x: 5, y: 0.12 },
        { x: 0, y: 0.12 },
      ],
      -0.15,
      2.85,
    ),
  );
  assert.ok(!("reason" in w));
  assert.ok(nearPoint(w.start, { x: 0, y: 0 }) && nearPoint(w.end, { x: 5, y: 0 }));
  assert.ok(near(w.thickness, 0.24) && near(w.bottom, -0.15) && near(w.top, 2.85));
  // Turned by 30°: the same wall, its axis along the turn.
  const c = Math.cos(Math.PI / 6),
    s = Math.sin(Math.PI / 6);
  const turn = (p: Point2) => ({ x: c * p.x - s * p.y, y: s * p.x + c * p.y });
  const t = wallFromMesh(
    prism(
      [
        { x: 0, y: -0.1 },
        { x: 3, y: -0.1 },
        { x: 3, y: 0.1 },
        { x: 0, y: 0.1 },
      ].map(turn),
      0,
      2.5,
    ),
  );
  assert.ok(!("reason" in t));
  assert.ok(nearPoint(t.start, turn({ x: 0, y: 0 })) && nearPoint(t.end, turn({ x: 3, y: 0 })));
  assert.ok(near(t.thickness, 0.2));
});

test("mesh wall: a north–south wall runs up; a curved or thick footprint is none", () => {
  const ns = wallFromMesh(
    prism(
      [
        { x: -0.1, y: 4 },
        { x: 0.1, y: 4 },
        { x: 0.1, y: 0 },
        { x: -0.1, y: 0 },
      ],
      0,
      3,
    ),
  );
  assert.ok(
    !("reason" in ns) && nearPoint(ns.start, { x: 0, y: 0 }) && nearPoint(ns.end, { x: 0, y: 4 }),
  );
  // A quarter ring (radius 3–3.3 m) does not fill its rectangle.
  const ring = [
    ...Array.from({ length: 10 }, (_, i) => (i / 9) * (Math.PI / 2)).map((a) => ({
      x: 3.3 * Math.cos(a),
      y: 3.3 * Math.sin(a),
    })),
    ...Array.from({ length: 10 }, (_, i) => ((9 - i) / 9) * (Math.PI / 2)).map((a) => ({
      x: 3 * Math.cos(a),
      y: 3 * Math.sin(a),
    })),
  ];
  assert.deepEqual(wallFromMesh(prism(ring, 0, 3)), { reason: "nicht gerade" });
  const slab = wallFromMesh(
    prism(
      [
        { x: 0, y: 0 },
        { x: 5, y: 0 },
        { x: 5, y: 4 },
        { x: 0, y: 4 },
      ],
      0,
      0.2,
    ),
  );
  assert.ok("reason" in slab && /Dicke/.test(slab.reason));
});

test("mesh wall: corners and T-junctions join like drawn walls", () => {
  // Two walls 0.24 m thick meeting in an L, each running to the outer corner (mitred export).
  const a = { start: { x: -0.12, y: 0 }, end: { x: 5, y: 0 }, thickness: 0.24 };
  const b = { start: { x: 0, y: -0.12 }, end: { x: 0, y: 4 }, thickness: 0.24 };
  // An inner wall ending at the face of a, 0.12 m short of a's axis.
  const t = { start: { x: 2.5, y: 0.12 }, end: { x: 2.5, y: 4 }, thickness: 0.115 };
  // A parallel wall far away stays as it is.
  const far = { start: { x: 0, y: 8 }, end: { x: 5, y: 8 }, thickness: 0.24 };
  const [ja, jb, jt, jf] = joinWallEnds([a, b, t, far]);
  assert.ok(nearPoint(ja!.start, { x: 0, y: 0 }) && nearPoint(jb!.start, { x: 0, y: 0 }));
  assert.ok(nearPoint(jt!.start, { x: 2.5, y: 0 }));
  assert.deepEqual(jf, far);
  // The input is left as it was.
  assert.deepEqual(a.start, { x: -0.12, y: 0 });
});
