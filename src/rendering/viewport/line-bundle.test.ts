import test from "node:test";
import assert from "node:assert/strict";
import type { DrawingLine } from "../../domain/project/schema.ts";
import { lineBundles, nearestLine } from "./line-bundle.ts";

// docs/DXF_IMPORT.md, Geschwindigkeit: plan lines drawn in shared paths, picked by geometry.
const line = (id: string, x: number, look: Partial<DrawingLine> = {}): DrawingLine =>
  ({
    id,
    layerId: "layer",
    points: [
      { x, y: 0 },
      { x: x + 1, y: 0 },
    ],
    color: "#000000",
    penWidth: 0.25,
    style: "solid",
    ...look,
  }) as DrawingLine;
const path = (l: DrawingLine) => `M${l.points[0]!.x}`;

test("line bundles: runs of the same look share one path in paint order", () => {
  const lines = [
    line("a", 0),
    line("b", 1),
    line("c", 2, { color: "#ff0000" }),
    line("d", 3, { style: "dashed" }),
    line("e", 4, { style: "dashed" }),
    line("f", 5, { style: "custom" }),
    line("g", 6),
    line("h", 7, { style: "break" }),
    line("i", 8, { penWidth: 0.5 }),
  ];
  const paint = lineBundles(lines, path);
  assert.deepEqual(
    paint.map((p) =>
      p.kind === "single" ? `single ${p.line.id}` : `${p.d} ${p.color} ${p.penWidth} ${p.dashed}`,
    ),
    [
      "M0 M1 #000000 0.25 false",
      "M2 #ff0000 0.25 false",
      "M3 M4 #000000 0.25 true",
      "single f",
      // A break line looks like a solid one; its zigzag is in its own path data.
      "M6 M7 #000000 0.25 false",
      "M8 #000000 0.5 false",
    ],
  );
  assert.equal(new Set(paint.map((p) => p.key)).size, paint.length);
  assert.deepEqual(lineBundles([], path), []);
});

test("line bundles: the nearest line within reach, the later one on a tie", () => {
  const lines = [line("a", 0), line("b", 0), line("c", 3)];
  assert.equal(nearestLine(lines, { x: 0.5, y: 0.05 }, 0.1)?.id, "b");
  assert.equal(nearestLine(lines, { x: 3.5, y: -0.05 }, 0.1)?.id, "c");
  assert.equal(nearestLine(lines, { x: 2, y: 0 }, 0.1), null);
  // Polyline: every segment counts.
  const poly = {
    ...line("p", 0),
    points: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
    ],
  };
  assert.equal(nearestLine([poly, line("q", 5)], { x: 1.02, y: 0.6 }, 0.05)?.id, "p");
});
