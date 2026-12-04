import test from "node:test";
import assert from "node:assert/strict";
import { deductionLetter, roomAreaSheet, roomSimpleSheet, type AreaPart } from "./area-sheet.ts";
import type { AreaBlocker } from "./woflv.ts";
import type { CeilingSource } from "../../domain/elements/room/heights.ts";
import { overlapPieces, ringArea } from "../../geometry/polygons/overlap.ts";
import type { Point2 } from "../../geometry/primitives/point.ts";

// Deductions with letter, kind, area and their pieces in the frame of the room
// (docs/WOFLV_SCHNITTSTELLE.md, WS2).
const ring = (...points: [number, number][]) => points.map(([x, y]) => ({ x, y }));
const rect = (x: number, y: number, w: number, h: number) =>
  ring([x, y], [x + w, y], [x + w, y + h], [x, y + h]);
const room = (points: Point2[], livingArea?: object) =>
  ({ points, ...(livingArea ? { livingArea } : {}) }) as Parameters<typeof roomAreaSheet>[0];
const areaOf = (parts: readonly AreaPart[]) =>
  parts.reduce((sum, p) => sum + ringArea(p.polygon!), 0);
const shared = (a: readonly AreaPart[], b: readonly AreaPart[]) =>
  a.reduce(
    (sum, p) =>
      sum +
      b.reduce(
        (s, q) => s + overlapPieces(p.polygon!, q.polygon!).reduce((t, x) => t + ringArea(x), 0),
        0,
      ),
    0,
  );
const box = (parts: readonly AreaPart[]) => {
  const all = parts.flatMap((p) => p.polygon!);
  // + 0: no „-0“ from a corner a hair below the axis.
  const r = (v: number) => Math.round(v * 1e6) / 1e6 + 0;
  return [
    r(Math.min(...all.map((p) => p.x))),
    r(Math.min(...all.map((p) => p.y))),
    r(Math.max(...all.map((p) => p.x))),
    r(Math.max(...all.map((p) => p.y))),
  ];
};

test("letters run A … Z, AA, AB …", () => {
  assert.deepEqual([0, 1, 25, 26, 27, 51, 52, 701, 702].map(deductionLetter), [
    "A",
    "B",
    "Z",
    "AA",
    "AB",
    "AZ",
    "BA",
    "ZZ",
    "AAA",
  ]);
});

test("under the roof slope: C under 1 m and B 1 m to 2 m, drawn where they lie", () => {
  // The underside rises one metre per metre in x: under 1 m for x < 1, 1 m to 2 m for x < 2.
  const roof: CeilingSource = {
    id: "dach",
    points: rect(-10, -10, 30, 30),
    at: (p) => p.x,
    levelLine: (z) => ({ point: { x: z, y: 0 }, direction: { x: 0, y: 1 } }),
  };
  const sheet = roomAreaSheet(room(rect(0, 0, 4, 5)), [roof]);
  assert.deepEqual(
    sheet.deductions.map((d) => [d.letter, d.kind, d.percent, d.area, d.sum]),
    [
      ["A", "height_below_1", 100, 5, 5],
      ["B", "height_1_2", 50, 5, 2.5],
    ],
  );
  const [low, half] = sheet.deductions;
  assert.deepEqual(box(low!.parts), [0, 0, 1, 5]);
  assert.deepEqual(box(half!.parts), [1, 0, 2, 5]);
  for (const d of sheet.deductions) {
    assert.ok(Math.abs(areaOf(d.parts) - d.area) < 1e-6);
    assert.deepEqual(
      d.parts.map((p) => p.index),
      d.parts.map((_, i) => i + 1),
    );
  }
  assert.ok(shared(low!.parts, half!.parts) < 1e-9);
  assert.equal(sheet.area, 12.5);
});

test("marked hatches: each room its piece; overlapping ones no longer overlap", () => {
  // A hatch over two rooms side by side: each sheet draws only its part, in its own frame.
  const hatch = { points: rect(3, 0, 3, 2), percent: 50 };
  const left = roomSimpleSheet({ points: rect(0, 0, 4, 5) }, [hatch]);
  const right = roomSimpleSheet({ points: rect(5, 0, 3, 4) }, [hatch]);
  assert.deepEqual(box(left.deductions[0]!.parts), [3, 0, 4, 2]);
  assert.deepEqual(box(right.deductions[0]!.parts), [0, 0, 1, 2]);
  assert.deepEqual(
    [left.deductions[0]!.letter, left.deductions[0]!.kind, left.deductions[0]!.area],
    ["A", "other", 2],
  );
  // 100 % and 50 % sharing a strip: B keeps what A does not cover.
  const sheet = roomSimpleSheet({ points: rect(0, 0, 4, 5) }, [
    { points: rect(1, 0, 3, 2), percent: 50 },
    { points: rect(0, 0, 2, 2), percent: 100 },
  ]);
  const [a, b] = sheet.deductions;
  assert.deepEqual(
    [a!.letter, a!.percent, a!.area, b!.letter, b!.percent, b!.area, b!.sum],
    ["A", 100, 4, "B", 50, 4, 2],
  );
  assert.ok(shared(a!.parts, b!.parts) < 1e-9);
  assert.ok(Math.abs(areaOf(b!.parts) - 4) < 1e-9);
});

test("a deduction of two separate pieces is one letter with parts 1 and 2", () => {
  // A U-shaped room; the hatch lies over both of its legs, not over the gap between them.
  const u = ring([0, 0], [6, 0], [6, 4], [4, 4], [4, 2], [2, 2], [2, 4], [0, 4]);
  const sheet = roomSimpleSheet({ points: u }, [{ points: rect(0, 3, 6, 1), percent: 100 }]);
  assert.equal(sheet.deductions.length, 1);
  const [c] = sheet.deductions;
  assert.deepEqual(
    c!.parts.map((p) => [p.index, p.a, p.b, p.area]),
    [
      [1, 1, 2, 2],
      [2, 1, 2, 2],
    ],
  );
  assert.equal(c!.area, 4);
  assert.ok(shared(c!.parts.slice(0, 1), c!.parts.slice(1)) < 1e-9);
});

test("every source has its kind; entered deductions and room shares as such", () => {
  const flat: CeilingSource = { id: "decke", points: rect(-10, -10, 30, 30), at: () => 2.5 };
  const stair: AreaBlocker = {
    label: "Treppe",
    rule: "§ 3 Abs. 3 Nr. 2",
    kind: "stair",
    points: rect(1, 1, 1, 2),
  };
  const loose: AreaBlocker = { label: "Sonstiges", rule: "§ 3", points: rect(3, 0, 0.5, 0.5) };
  const sheet = roomAreaSheet(
    room(rect(0, 0, 4, 3), {
      use: "living",
      corrections: [{ note: "Schornstein", area: -0.5 }],
    }),
    [flat],
    [stair, loose],
  );
  assert.deepEqual(
    sheet.deductions.map((d) => [d.letter, d.kind, d.label, d.area]),
    [
      ["A", "stair", "Treppe", 2],
      ["B", "other", "Sonstiges", 0.25],
      ["C", "correction", "Abzug nach Eingabe", 0.5],
    ],
  );
  assert.equal(sheet.deductions[2]!.parts[0]!.polygon, null);
  assert.deepEqual(box(sheet.deductions[0]!.parts), [1, 1, 2, 3]);
  // A terrace: the share it does not count with.
  const terrace = roomAreaSheet(room(rect(0, 0, 4, 3), { use: "outdoor" }), []);
  assert.deepEqual(
    terrace.deductions.map((d) => [d.letter, d.kind, d.percent, d.area]),
    [["A", "room_share", 75, 12]],
  );
});
