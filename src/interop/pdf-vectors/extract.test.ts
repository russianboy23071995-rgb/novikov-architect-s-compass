import test from "node:test";
import assert from "node:assert/strict";
import { getDocument, OPS } from "pdfjs-dist/legacy/build/pdf.mjs";
import { PT_PER_MM, writePdf, type PdfCommand, type PdfSubpath } from "../pdf/pdf-writer.ts";
import { extractPdfVectors, pdfPointMetres, readPdfPageVectors } from "./extract.ts";
import { importDxfContent } from "../../application/references/dxf-import.ts";
import { createStandardProject } from "../../application/projects/create.ts";
import { storeyOf } from "../../domain/storeys/access.ts";

// docs/PDF_VEKTORIMPORT.md, PV1: a plan exported as PDF comes back as lines at its scale.
const mm = (x: number, y: number) => ({ x: x * PT_PER_MM, y: y * PT_PER_MM });
const black = { r: 0, g: 0, b: 0 };
const polygon = (points: [number, number][], closed = true): PdfSubpath => ({
  start: mm(...points[0]!),
  segments: points.slice(1).map((p) => ({ kind: "line" as const, to: mm(...p) })),
  closed,
});
// A3 landscape at 1:100. A wall drawn as a filled area (outer 100 × 60 mm, inner 90 × 50 mm,
// even-odd), the room inside it outlined, a dashed axis, a circle, a white mask, a text.
const wall: PdfCommand = {
  kind: "path",
  subpaths: [
    polygon([
      [50, 50],
      [150, 50],
      [150, 110],
      [50, 110],
    ]),
    polygon([
      [55, 55],
      [145, 55],
      [145, 105],
      [55, 105],
    ]),
  ],
  fill: { kind: "color", color: { r: 0.2, g: 0.2, b: 0.2 }, alpha: 1, evenOdd: true },
};
const room: PdfCommand = {
  kind: "path",
  subpaths: [
    polygon([
      [55, 55],
      [145, 55],
      [145, 105],
      [55, 105],
    ]),
  ],
  stroke: { color: { r: 1, g: 0, b: 0 }, alpha: 1, width: 0.5 * PT_PER_MM },
};
const axis: PdfCommand = {
  kind: "path",
  subpaths: [
    polygon(
      [
        [100, 40],
        [100, 120],
      ],
      false,
    ),
  ],
  stroke: { color: black, alpha: 1, width: 0.25 * PT_PER_MM, dash: [4, 2] },
};
// A circle of radius 10 mm around (200, 80) from four Béziers.
const k = 0.5522847498 * 10;
const c = (x: number, y: number) => mm(200 + x, 80 + y);
const circle: PdfCommand = {
  kind: "path",
  subpaths: [
    {
      start: c(10, 0),
      segments: [
        { kind: "curve", c1: c(10, k), c2: c(k, 10), to: c(0, 10) },
        { kind: "curve", c1: c(-k, 10), c2: c(-10, k), to: c(-10, 0) },
        { kind: "curve", c1: c(-10, -k), c2: c(-k, -10), to: c(0, -10) },
        { kind: "curve", c1: c(k, -10), c2: c(10, -k), to: c(10, 0) },
      ],
      closed: true,
    },
  ],
  stroke: { color: black, alpha: 1, width: 1 },
};
const mask: PdfCommand = {
  kind: "path",
  subpaths: [
    polygon([
      [300, 200],
      [320, 200],
      [320, 220],
    ]),
  ],
  fill: { kind: "color", color: { r: 1, g: 1, b: 1 }, alpha: 1 },
};
const text: PdfCommand = {
  kind: "text",
  text: "Wohnen 45,00 m²",
  at: mm(80, 80),
  size: 3.5 * PT_PER_MM,
  angle: 0,
  color: black,
  alpha: 1,
};
const pdf = writePdf([
  {
    width: 420 * PT_PER_MM,
    height: 297 * PT_PER_MM,
    // The room line twice: a PDF from CAD often draws an edge more than once.
    commands: [wall, room, room, axis, circle, mask, text],
  },
  { width: 210 * PT_PER_MM, height: 297 * PT_PER_MM, commands: [] },
]);

async function readPage(page: number) {
  const task = getDocument({ data: pdf.slice(), verbosity: 0 });
  try {
    return await readPdfPageVectors(await task.promise, page, OPS);
  } finally {
    await task.destroy();
  }
}
/** Paper millimetres (from the lower left) → page points (from the upper left, y up). */
const onPage = (x: number, y: number) => ({ x: x * PT_PER_MM, y: (y - 297) * PT_PER_MM });
const near = (a: { x: number; y: number }, b: { x: number; y: number }, tolerance = 0.01) =>
  Math.hypot(a.x - b.x, a.y - b.y) < tolerance;

test("lines, filled walls, dashes, curves and text of a plan PDF", async () => {
  const v = await readPage(1);
  assert.ok(Math.abs(v.widthPt - 420 * PT_PER_MM) < 0.01);
  assert.ok(Math.abs(v.heightPt - 297 * PT_PER_MM) < 0.01);
  // The wall: the outer outline of the filled area; the inner one is the drawn room line, which
  // takes its place (red, 0,5 mm). Both copies of the room line are dropped.
  const outlines = v.paths.filter((p) => p.layer === "Flächen");
  assert.equal(outlines.length, 1);
  assert.equal(v.filledOutlines, 1);
  assert.ok(outlines[0]!.closed && outlines[0]!.points.length === 4);
  assert.ok(outlines[0]!.points.some((p) => near(p, onPage(50, 50))));
  const inner = v.paths.find((p) => p.color === "#ff0000")!;
  assert.ok(inner.closed && inner.points.length === 4);
  for (const [x, y] of [
    [55, 55],
    [145, 55],
    [145, 105],
    [55, 105],
  ] as const)
    assert.ok(
      inner.points.some((p) => near(p, onPage(x, y))),
      `Innenecke ${x}/${y}`,
    );
  const lines = v.paths.filter((p) => p.layer === "Linien");
  const red = lines.filter((p) => p.color === "#ff0000");
  assert.equal(red.length, 1);
  assert.ok(Math.abs(red[0]!.penWidth - 0.5) < 0.01);
  assert.equal(v.skipped["doppelt gezeichnet"], 2);
  assert.equal(v.skipped["weiße Flächen"], 1);
  const dashed = lines.filter((p) => p.dashed);
  assert.equal(dashed.length, 1);
  assert.deepEqual(
    dashed[0]!.points.map((p) => near(p, onPage(100, 40)) || near(p, onPage(100, 120))),
    [true, true],
  );
  // The circle: pieces on the curve, within a hundredth of a millimetre.
  const round = lines.find((p) => p.points.length > 8)!;
  assert.ok(round.closed);
  const centre = onPage(200, 80);
  for (const p of round.points) {
    const r = Math.hypot(p.x - centre.x, p.y - centre.y) / PT_PER_MM;
    assert.ok(Math.abs(r - 10) < 0.01, `Radius ${r}`);
  }
  assert.equal(v.texts.length, 1);
  const label = v.texts[0]!;
  assert.equal(label.content, "Wohnen 45,00 m²");
  assert.ok(near(label.position, onPage(80, 80), 0.05));
  assert.ok(Math.abs(label.height - 3.5 * PT_PER_MM) < 0.01);
  assert.equal(label.rotation, 0);
});

test("at 1:100 the inner corners land exactly: 90 × 50 mm become 9,00 × 5,00 m", async () => {
  const v = await readPage(1);
  const unitMetres = pdfPointMetres(100);
  assert.ok(Math.abs(unitMetres * PT_PER_MM - 0.1) < 1e-12);
  let project = createStandardProject("p", "eg", "og");
  // The upper left corner of the page on the model origin.
  project = importDxfContent(
    project,
    { ...v, unitMetres },
    { unitMetres, from: { x: 0, y: 0 }, to: { x: 0, y: 0 } },
    { layerId: "layer-pdf-1", layerName: "PDF: plan.pdf S. 1", prefix: "pdf-1" },
  );
  const storey = storeyOf(project);
  assert.equal(project.layers.at(-1)!.name, "PDF: plan.pdf S. 1");
  const inner = storey.lines!.filter((l) => l.layerId === "layer-pdf-1" && l.color === "#ff0000");
  assert.equal(inner.length, 1);
  const xs = inner[0]!.points.map((p) => p.x),
    ys = inner[0]!.points.map((p) => p.y);
  const width = Math.max(...xs) - Math.min(...xs),
    depth = Math.max(...ys) - Math.min(...ys);
  // Within a tenth of a millimetre in the model (the PDF writes three decimals of a point).
  assert.ok(Math.abs(width - 9) < 1e-4, `Breite ${width}`);
  assert.ok(Math.abs(depth - 5) < 1e-4, `Tiefe ${depth}`);
  assert.ok(Math.abs(Math.min(...xs) - 5.5) < 1e-4);
  assert.ok(Math.abs(Math.max(...ys) - (105 - 297) / 10) < 1e-4);
});

test("an empty page has nothing; a page that does not exist is named", async () => {
  const v = await readPage(2);
  assert.deepEqual([v.paths.length, v.texts.length], [0, 0]);
  await assert.rejects(readPage(3), /Seite 3 gibt es nicht/);
});

test("transforms, saved states, forms and page rotation are applied", () => {
  // A unit square drawn scaled by 10 inside a form moved by (100, 0), on a page rotated 90°.
  const path = new Float32Array([0, 0, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 4]);
  const v = extractPdfVectors({
    ops: OPS,
    operatorList: {
      fnArray: [
        OPS.save,
        OPS.transform,
        OPS.paintFormXObjectBegin,
        OPS.setLineWidth,
        OPS.constructPath,
        OPS.paintFormXObjectEnd,
        OPS.restore,
        OPS.constructPath,
      ],
      argsArray: [
        null,
        [10, 0, 0, 10, 0, 0],
        [[1, 0, 0, 1, 10, 0], null],
        [0.1],
        [OPS.stroke, [path], null],
        null,
        null,
        // After restore: no scale, a filled square of 1 point.
        [OPS.fill, [path], null],
      ],
    },
    // pdf.js viewport of a 200 × 100 page with /Rotate 90: 100 wide, 200 high.
    viewport: { width: 100, height: 200, transform: [0, 1, 1, 0, 0, 0] },
    texts: [],
  });
  assert.equal(v.paths.length, 2);
  const [big, small] = v.paths;
  // User (x, y) → page (y, x) → model (y, −x).
  assert.ok(near(big!.points[0]!, { x: 0, y: -100 }));
  assert.ok(big!.points.some((p) => near(p, { x: 10, y: -110 })));
  assert.ok(Math.abs(big!.penWidth - (0.1 * 10 * 25.4) / 72) < 1e-9);
  assert.ok(small!.points.some((p) => near(p, { x: 1, y: -1 })));
  assert.equal(small!.layer, "Flächen");
});
