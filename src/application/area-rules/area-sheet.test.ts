import test from "node:test";
import assert from "node:assert/strict";
import { mergePieces, outlineParts, roomAreaSheet, type AreaPart } from "./area-sheet.ts";
import { roomLivingResult, type AreaBlocker } from "./woflv.ts";
import { ringArea } from "../../geometry/polygons/overlap.ts";
import type { CeilingSource } from "../../domain/elements/room/heights.ts";
import type { Point2 } from "../../geometry/primitives/point.ts";

// Rechenweg einer Raumfläche (docs/RAUMLISTE.md, R1).
const ring = (...points: [number, number][]): Point2[] => points.map(([x, y]) => ({ x, y }));
const turn = (points: Point2[], degrees: number, dx = 0, dy = 0): Point2[] => {
  const a = (degrees * Math.PI) / 180;
  return points.map((p) => ({
    x: p.x * Math.cos(a) - p.y * Math.sin(a) + dx,
    y: p.x * Math.sin(a) + p.y * Math.cos(a) + dy,
  }));
};
/** Lines as text, sides sorted, so the order of the factors does not matter. */
const text = (parts: AreaPart[]) =>
  parts
    .map(
      (p) => `${[p.a, p.b].sort((x, y) => x - y).join(" * ")}${p.half ? " / 2" : ""} = ${p.area}`,
    )
    .sort();
const total = (parts: AreaPart[]) => parts.reduce((sum, p) => sum + p.area, 0);

test("right-angled rooms are rectangles: one for a rectangle, few for an L and a U", () => {
  assert.deepEqual(text(outlineParts(ring([0, 0], [4, 0], [4, 5], [0, 5]))), ["4 * 5 = 20"]);
  // The cellar of the template: 1,83 × 4,74 and a strip of 0,27 × 4,51.
  const cellar = ring([0, 0], [2.1, 0], [2.1, 4.51], [1.83, 4.51], [1.83, 4.74], [0, 4.74]);
  // Two ways with two rectangles each; either is a correct schedule of 9,8919 m².
  const lines = text(outlineParts(cellar));
  assert.ok(
    [
      ["0.27 * 4.51 = 1.2177", "1.83 * 4.74 = 8.6742"],
      ["0.23 * 1.83 = 0.4209", "2.1 * 4.51 = 9.471"],
    ].some((way) => JSON.stringify(way) === JSON.stringify(lines)),
  );
  assert.equal(Math.round(total(outlineParts(cellar)) * 10000) / 10000, 9.8919);
  const u = ring([0, 0], [6, 0], [6, 4], [4, 4], [4, 1], [2, 1], [2, 4], [0, 4]);
  const parts = outlineParts(u);
  assert.equal(parts.length, 3);
  assert.ok(parts.every((p) => !p.half));
  assert.equal(total(parts), 18);
  // Clockwise, with a repeated point and a point on a straight run: the same lines.
  const messy = [...cellar].reverse();
  messy.splice(
    1,
    0,
    { ...messy[0]! },
    { x: (messy[0]!.x + messy[1]!.x) / 2, y: (messy[0]!.y + messy[1]!.y) / 2 },
  );
  assert.deepEqual(text(outlineParts(messy)), text(outlineParts(cellar)));
});

test("a turned building gives the same lines: the room is laid along its own edges", () => {
  const cellar = ring([0, 0], [2.1, 0], [2.1, 4.51], [1.83, 4.51], [1.83, 4.74], [0, 4.74]);
  for (const degrees of [30, 90, 137.5, -12])
    assert.deepEqual(
      text(outlineParts(turn(cellar, degrees, 12.3, -4.5))),
      text(outlineParts(cellar)),
    );
});

test("sloping walls give triangles: a trapezoid is a rectangle and a triangle", () => {
  assert.deepEqual(text(outlineParts(ring([0, 0], [4, 0], [4, 3], [0, 2]))), [
    "1 * 4 / 2 = 2",
    "2 * 4 = 8",
  ]);
  assert.deepEqual(text(outlineParts(ring([0, 0], [4, 0], [0, 3]))), ["3 * 4 / 2 = 6"]);
  // Any outline: the lines add up to its area, to the rounding of four decimals.
  const shapes = [
    ring([0, 0], [5, 0.4], [6.2, 3.1], [3, 4.7], [-0.8, 2.9]),
    ring([0, 0], [4, 0], [4, 2], [2.5, 2], [1.7, 3.6], [0, 3]),
    turn(ring([0, 0], [7, 0], [7, 2], [5, 2], [5, 5], [3, 6.5], [0, 5]), 21),
    ring([0, 0], [3, 0], [3, 1], [1, 1], [1, 2], [3, 2], [3, 3], [0, 3]),
  ];
  for (const shape of shapes) {
    const parts = outlineParts(shape);
    assert.ok(Math.abs(total(parts) - ringArea(shape)) < 0.0005 * parts.length);
    assert.ok(parts.every((p) => p.a > 0 && p.b > 0));
  }
  assert.deepEqual(outlineParts(ring([0, 0], [1, 0])), []);
});

test("pieces edge to edge merge to their ring; a hole or a loose fit does not", () => {
  const merged = mergePieces([ring([0, 0], [2, 0], [2, 2]), ring([0, 0], [2, 2], [0, 2])])!;
  assert.equal(merged.length, 1);
  assert.equal(merged[0]!.length, 4);
  assert.equal(ringArea(merged[0]!), 4);
  // Two separate pieces stay two rings.
  assert.equal(
    mergePieces([ring([0, 0], [1, 0], [1, 1], [0, 1]), ring([3, 0], [4, 0], [4, 1], [3, 1])])!
      .length,
    2,
  );
  // Pieces that meet in part of an edge only stay as they are: still the same area, no overlap.
  const loose = [ring([0, 0], [3, 0], [3, 1], [0, 1]), ring([0, 1], [1, 1], [1, 2], [0, 2])];
  assert.equal(
    mergePieces(loose)!.reduce((sum, r) => sum + ringArea(r), 0),
    4,
  );
  // Eight squares around a hole close to a ring with a hole: not one plain outline.
  const around = [0, 1, 2]
    .flatMap((x) => [0, 1, 2].map((y) => [x, y] as const))
    .filter(([x, y]) => x !== 1 || y !== 1)
    .map(([x, y]) => ring([x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]));
  assert.equal(mergePieces(around), null);
});

const room = (points: Point2[], livingArea?: object) =>
  ({ points, ...(livingArea ? { livingArea } : {}) }) as Parameters<typeof roomAreaSheet>[0];
/** A roof over the whole plan whose underside rises by one metre per metre in x. */
const roof: CeilingSource = {
  id: "dach",
  points: ring([-10, -10], [20, -10], [20, 20], [-10, 20]),
  at: (p) => p.x,
  levelLine: (z) => ({ point: { x: z, y: 0 }, direction: { x: 0, y: 1 } }),
};
const flat: CeilingSource = {
  id: "decke",
  points: ring([-10, -10], [20, -10], [20, 20], [-10, 20]),
  at: () => 2.5,
};

test("a living room under a flat ceiling: its lines, no deduction, the rounding named", () => {
  const sheet = roomAreaSheet(room(ring([0, 0], [1.6203, 0], [1.6203, 4.42], [0, 4.42])), [flat]);
  assert.deepEqual(text(sheet.parts), ["1.6203 * 4.42 = 7.1617"]);
  assert.equal(sheet.gross, 7.1617);
  assert.equal(sheet.sum, 7.1617);
  assert.equal(sheet.correction, 0);
  assert.deepEqual(sheet.deductions, []);
  assert.equal(sheet.area, 7.1617);
  // Two lines whose rounded values do not add up to the rounded whole.
  const odd = roomAreaSheet(
    room(
      ring(
        [0, 0],
        [1.00005, 0],
        [1.00005, 1.00005],
        [2.00013, 1.00005],
        [2.00013, 3.00007],
        [0, 3.00007],
      ),
    ),
    [flat],
  );
  assert.equal(odd.correction, Math.round((odd.gross - odd.sum) * 10000) / 10000);
  assert.ok(Math.abs(odd.correction) <= 0.0002);
});

test("the height rule comes off line by line: under 1 m in full, 1 m to 2 m by half", () => {
  // 4 × 3 m under the roof: 3 m² under 1 m, 3 m² by half, 6 m² in full (docs/WOHNFLAECHE.md).
  const r = room(ring([0, 0], [4, 0], [4, 3], [0, 3]));
  const sheet = roomAreaSheet(r, [roof]);
  assert.equal(sheet.gross, 12);
  assert.deepEqual(
    sheet.deductions.map((d) => [d.label, text(d.parts), d.percent, d.sum]),
    [
      ["Lichte Höhe unter 1 m", ["1 * 3 = 3"], 100, 3],
      // The line states the whole part, the block takes half of it – as in the template.
      ["Lichte Höhe 1 m bis unter 2 m", ["1 * 3 = 3"], 50, 1.5],
    ],
  );
  assert.equal(sheet.area, 7.5);
  assert.equal(sheet.area, roomLivingResult(r, [roof]).livingArea);
  // No ceiling at all: counts in full, and the sheet says why.
  const open = roomAreaSheet(r, []);
  assert.equal(open.area, 12);
  assert.match(open.notes[0]!, /keine Decke/);
});

test("balcony and unheated room: the lines again, and the rest in percent", () => {
  const terrace = room(ring([0, 0], [2.53, 0], [2.53, 4.03], [0, 4.03]), { use: "outdoor" });
  const sheet = roomAreaSheet(terrace, []);
  assert.equal(sheet.gross, 10.1959);
  assert.equal(sheet.deductions.length, 1);
  const [off] = sheet.deductions;
  assert.equal(off!.percent, 75);
  assert.deepEqual(text(off!.parts), text(sheet.parts));
  assert.equal(off!.sum, 7.6469);
  assert.equal(sheet.area, 2.549);
  assert.ok(Math.abs(sheet.area - roomLivingResult(terrace, []).livingArea) < 0.0001);
  const half = roomAreaSheet(
    room(ring([0, 0], [4, 0], [4, 3], [0, 3]), { use: "outdoor", outdoorShare: 0.5 }),
    [],
  );
  assert.equal(half.deductions[0]!.percent, 50);
  assert.equal(half.area, 6);
  const winter = roomAreaSheet(room(ring([0, 0], [4, 0], [4, 3], [0, 3]), { use: "unheated" }), [
    flat,
  ]);
  assert.equal(winter.deductions[0]!.rule, "§ 4 Nr. 3");
  assert.equal(winter.area, 6);
});

test("no living area: listed with its plan area; corrections and what does not count", () => {
  const cellar = roomAreaSheet(
    room(ring([0, 0], [2.46, 0], [2.46, 4.42], [0, 4.42]), { use: "none" }),
    [roof],
  );
  assert.equal(cellar.area, 10.8732);
  assert.deepEqual(cellar.deductions, []);
  // Entered areas have no shape: area × 1, and the sheet says so.
  const corrected = room(ring([0, 0], [4, 0], [4, 3], [0, 3]), {
    use: "living",
    corrections: [
      { note: "Erker", area: 1.2 },
      { note: "Schornstein", area: -0.5 },
    ],
  });
  const sheet = roomAreaSheet(corrected, [flat]);
  assert.equal(sheet.gross, 13.2);
  assert.ok(text(sheet.parts).includes("1 * 1.2 = 1.2"));
  assert.deepEqual(text(sheet.deductions[0]!.parts), ["0.5 * 1 = 0.5"]);
  assert.equal(sheet.area, 12.7);
  assert.equal(sheet.area, roomLivingResult(corrected, [flat]).livingArea);
  assert.equal(sheet.notes.length, 2);
  // A column of 0,4 × 0,4 m: under the full height in full, between 1 m and 2 m by half.
  const column = (x: number): AreaBlocker => ({
    label: "Stütze",
    rule: "§ 3 Abs. 3 Nr. 1",
    points: ring([x, 1], [x + 0.4, 1], [x + 0.4, 1.4], [x, 1.4]),
  });
  const plain = room(ring([0, 0], [4, 0], [4, 3], [0, 3]));
  for (const [x, off] of [
    [3, 0.16],
    [1.2, 0.08],
    [0.2, 0],
  ] as const) {
    const with_ = roomAreaSheet(plain, [roof], [column(x)]);
    assert.equal(with_.area, Math.round((7.5 - off) * 10000) / 10000);
    assert.ok(
      Math.abs(with_.area - roomLivingResult(plain, [roof], [column(x)]).livingArea) < 0.0001,
    );
  }
  // Too small to be left out (§ 3 Abs. 3 Nr. 1: more than 0,1 m²).
  assert.equal(roomAreaSheet(plain, [flat], [{ ...column(3), minArea: 0.2 }]).area, 12);
});
