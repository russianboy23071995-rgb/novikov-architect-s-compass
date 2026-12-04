import test from "node:test";
import assert from "node:assert/strict";
import { roomAreaSheet, roomFrame, roomSimpleSheet, type AreaPart } from "./area-sheet.ts";
import { overlapPieces, ringArea } from "../../geometry/polygons/overlap.ts";
import type { Point2 } from "../../geometry/primitives/point.ts";

// Parts with where they lie (docs/WOFLV_SCHNITTSTELLE.md, WS1).
const ring = (...points: [number, number][]) => points.map(([x, y]) => ({ x, y }));
const turn = (points: Point2[], degrees: number, dx = 0, dy = 0) => {
  const r = (degrees * Math.PI) / 180;
  return points.map((p) => ({
    x: p.x * Math.cos(r) - p.y * Math.sin(r) + dx,
    y: p.x * Math.sin(r) + p.y * Math.cos(r) + dy,
  }));
};
const signed = (points: readonly Point2[]) =>
  points.reduce((sum, p, i) => {
    const q = points[(i + 1) % points.length]!;
    return sum + p.x * q.y - q.x * p.y;
  }, 0) / 2;

const shapes: Record<string, Point2[]> = {
  rectangle: ring([0, 0], [4, 0], [4, 5], [0, 5]),
  L: ring([0, 0], [5, 0], [5, 2], [2, 2], [2, 4], [0, 4]),
  U: ring([0, 0], [6, 0], [6, 4], [4, 4], [4, 2], [2, 2], [2, 4], [0, 4]),
  "sloping wall": ring([0, 0], [4, 0], [4, 3], [0, 2]),
  "two sloping walls": ring([0, 0], [4, 1], [4, 4], [0, 3.5]),
  triangle: ring([0, 0], [4, 0], [0, 3]),
  "cellar with a bay": ring([0, 0], [4.6, 0], [4.6, 3.88], [1.49, 3.88], [1.49, 5.93], [0, 5.93]),
  "turned building": turn(ring([0, 0], [5, 0], [5, 2], [2, 2], [2, 4], [0, 4]), 30, 12.3, -4.5),
};

/** The parts lie in the outline, cover it without gap or overlap, each as big as its line. */
function assertTiles(name: string, outline: Point2[], parts: AreaPart[]) {
  const whole = ringArea(outline);
  const polygons = parts.map((p) => p.polygon!);
  const covered = polygons.reduce((sum, polygon) => sum + ringArea(polygon), 0);
  assert.ok(Math.abs(covered - whole) < 1e-6, `${name}: ${covered} ≠ ${whole}`);
  polygons.forEach((polygon, i) => {
    assert.ok(signed(polygon) > 0, `${name}: part ${i + 1} counterclockwise`);
    const inside = overlapPieces(outline, polygon).reduce((s, piece) => s + ringArea(piece), 0);
    assert.ok(Math.abs(inside - ringArea(polygon)) < 1e-6, `${name}: part ${i + 1} inside`);
    assert.ok(
      Math.abs(ringArea(polygon) - parts[i]!.area) < 1e-3,
      `${name}: part ${i + 1} as big as its line`,
    );
    for (const other of polygons.slice(i + 1)) {
      const shared = overlapPieces(polygon, other).reduce((s, piece) => s + ringArea(piece), 0);
      assert.ok(shared < 1e-9, `${name}: parts overlap`);
    }
  });
}

test("each line has its shape, number and corners, and the corners cover the room", () => {
  for (const [name, points] of Object.entries(shapes)) {
    const sheet = roomSimpleSheet({ points }, []);
    assert.ok(sheet.parts.length > 0, name);
    assert.deepEqual(
      sheet.parts.map((p) => [p.index, p.shape]),
      sheet.parts.map((p, i) => [i + 1, p.half ? "triangle" : "rect"]),
      name,
    );
    assert.ok(Math.abs(ringArea(sheet.outline) - ringArea(points)) < 1e-9, name);
    assertTiles(name, sheet.outline, sheet.parts);
    // The frame: the box around the outline starts at 0, 0.
    assert.ok(Math.abs(Math.min(...sheet.outline.map((p) => p.x))) < 1e-9, name);
    assert.ok(Math.abs(Math.min(...sheet.outline.map((p) => p.y))) < 1e-9, name);
    assert.ok(Math.abs(sheet.frame.angleDeg) <= 45, name);
  }
});

test("rectangles lie square in the frame, a triangle starts at its right angle", () => {
  const square = (polygon: Point2[]) =>
    polygon.every((p, i) => {
      const q = polygon[(i + 1) % polygon.length]!;
      return Math.abs(p.x - q.x) < 1e-9 || Math.abs(p.y - q.y) < 1e-9;
    });
  for (const name of ["rectangle", "L", "U", "sloping wall", "turned building", "triangle"]) {
    const { parts } = roomSimpleSheet({ points: shapes[name]! }, []);
    for (const p of parts) {
      if (p.shape === "rect") assert.ok(square(p.polygon!), `${name}: rectangle square`);
      else {
        const [c, a, b] = p.polygon!;
        const dot = (a!.x - c!.x) * (b!.x - c!.x) + (a!.y - c!.y) * (b!.y - c!.y);
        assert.ok(Math.abs(dot) < 1e-9, `${name}: right angle first`);
        // The legs are the measures of the line.
        const legs = [Math.hypot(a!.x - c!.x, a!.y - c!.y), Math.hypot(b!.x - c!.x, b!.y - c!.y)];
        assert.deepEqual(
          legs.map((l) => Math.round(l * 10000) / 10000).sort((x, y) => x - y),
          [p.a, p.b],
        );
      }
    }
  }
  // The sloping wall: the rectangle 4 × 2 at the bottom, the triangle on it.
  const { parts } = roomSimpleSheet({ points: shapes["sloping wall"]! }, []);
  assert.deepEqual(
    parts.map((p) => [p.shape, p.polygon]),
    [
      ["rect", ring([0, 0], [4, 0], [4, 2], [0, 2])],
      ["triangle", ring([4, 2], [4, 3], [0, 2])],
    ],
  );
});

test("a turned building gives the same sketch as the straight one", () => {
  const straight = shapes["L"]!;
  for (const degrees of [30, -20, 90, 135]) {
    const turned = roomSimpleSheet({ points: turn(straight, degrees, 12.3, -4.5) }, []);
    const plain = roomSimpleSheet({ points: straight }, []);
    // Quarter turns are taken off: the sketch stands as near as may be as in the plan.
    const expected = (((degrees % 90) + 135) % 90) - 45;
    assert.ok(Math.abs(turned.frame.angleDeg - expected) < 1e-9, `${degrees}°`);
    const near = (a: Point2[] | null, b: Point2[] | null) =>
      a!.length === b!.length &&
      a!.every((p, i) => Math.hypot(p.x - b![i]!.x, p.y - b![i]!.y) < 1e-9);
    if (degrees % 90 === 30 || degrees % 90 === -20) {
      assert.ok(near(turned.outline, plain.outline), `${degrees}°: outline`);
      assert.deepEqual(
        turned.parts.map((p) => [p.a, p.b, p.half]),
        plain.parts.map((p) => [p.a, p.b, p.half]),
      );
      turned.parts.forEach((p, i) =>
        assert.ok(near(p.polygon, plain.parts[i]!.polygon), `${degrees}°: part ${i + 1}`),
      );
    }
  }
  assert.deepEqual(roomFrame(ring([0, 0], [1, 0])), { angleDeg: 0, origin: { x: 0, y: 0 } });
});

test("deductions lie in the frame of the room; a line without shape has no corners", () => {
  const points = turn(shapes["rectangle"]!, 30, 3, 4);
  // A marked hatch over the corner of the turned room, 1 × 2 inside it.
  const hatch = turn(ring([3, -1], [5, -1], [5, 2], [3, 2]), 30, 3, 4);
  const sheet = roomSimpleSheet({ points }, [{ points: hatch, percent: 100 }]);
  const [deduction] = sheet.deductions;
  assert.deepEqual(
    deduction!.parts.map((p) => [p.index, p.shape, p.a, p.b]),
    [[1, "rect", 1, 2]],
  );
  assert.ok(Math.abs(sheet.frame.angleDeg - 30) < 1e-9);
  const polygon = deduction!.parts[0]!.polygon!;
  const box = (axis: "x" | "y") => [
    Math.round(Math.min(...polygon.map((p) => p[axis])) * 1e6) / 1e6,
    Math.round(Math.max(...polygon.map((p) => p[axis])) * 1e6) / 1e6,
  ];
  assert.deepEqual(
    [box("x"), box("y")],
    [
      [3, 4],
      [0, 2],
    ],
  );
  // An entered addition is a line „area × 1“ without corners.
  const added = roomAreaSheet(
    {
      points: shapes["rectangle"]!,
      livingArea: { use: "none", corrections: [{ area: 1.2, note: "Nische" }] },
    } as Parameters<typeof roomAreaSheet>[0],
    [],
  );
  assert.deepEqual(
    added.parts.map((p) => [p.index, p.shape, p.polygon === null]),
    [
      [1, "rect", false],
      [2, "rect", true],
    ],
  );
});
