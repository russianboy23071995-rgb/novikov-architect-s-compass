import test from "node:test";
import assert from "node:assert/strict";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { createCanvas } from "@napi-rs/canvas";
import { PT_PER_MM, writePdf, type PdfCommand } from "../pdf/pdf-writer.ts";
import { paperName, rasterizePdfPage, type PdfDocumentLike } from "./pdf.ts";
import {
  underlayMetresPerPixel,
  UNDERLAY_DEFAULTS,
} from "../../application/references/underlay-size.ts";

// docs/PDF_UNTERLAGE.md, P3: a plan exported by the app comes back as an underlay at its scale.
const line = (x0: number, x1: number, y: number): PdfCommand => ({
  kind: "path",
  subpaths: [
    {
      start: { x: x0 * PT_PER_MM, y: y * PT_PER_MM },
      segments: [{ kind: "line", to: { x: x1 * PT_PER_MM, y: y * PT_PER_MM } }],
      closed: false,
    },
  ],
  stroke: { color: { r: 0, g: 0, b: 0 }, alpha: 1, width: 2 },
});
const pdf = writePdf([
  // A3 landscape: a 100 mm line from 50 mm, 100 mm above the lower edge.
  { width: 420 * PT_PER_MM, height: 297 * PT_PER_MM, commands: [line(50, 150, 100)] },
  { width: 210 * PT_PER_MM, height: 297 * PT_PER_MM, commands: [line(20, 70, 50)] },
  { width: 841 * PT_PER_MM, height: 1189 * PT_PER_MM, commands: [] },
]);
/** Opens the PDF with pdf.js as the import does; close() ends its worker. */
async function open() {
  const task = getDocument({ data: pdf.slice(), verbosity: 0 });
  const document_ = (await task.promise) as unknown as PdfDocumentLike;
  return Object.assign(document_, { close: () => task.destroy() });
}
const canvas = (width: number, height: number) => createCanvas(width, height);

/** Dark pixels in one row of the raster: first and last. */
function darkSpan(c: ReturnType<typeof canvas>, y: number) {
  const row = c.getContext("2d").getImageData(0, Math.round(y), c.width, 1).data;
  let first = -1,
    last = -1;
  for (let x = 0; x < c.width; x++)
    if (row[x * 4]! < 128) {
      if (first < 0) first = x;
      last = x;
    }
  return { first, last };
}

test("pdf round trip: an exported A3 plan at 1:100 measures true on the underlay", async () => {
  const document_ = await open();
  try {
    assert.equal(document_.numPages, 3);
    const r = await rasterizePdfPage(document_, 1, 200, canvas);
    assert.ok(Math.abs(r.paper.widthMm - 420) < 0.01 && Math.abs(r.paper.heightMm - 297) < 0.01);
    assert.equal(paperName(r.paper.widthMm, r.paper.heightMm), "A3 quer");
    assert.equal(r.canvas.width, 3307);
    const defaults = { ...UNDERLAY_DEFAULTS, size: "scale" as const, denominator: "100" };
    const m = underlayMetresPerPixel(defaults, r.canvas.width, 1, r.paper.widthMm);
    // Pixel rows run from the top; the line lies 100 mm above the lower edge.
    const span = darkSpan(r.canvas, r.canvas.height - 100 * PT_PER_MM * r.scale);
    // Start 5 m from the edge, 10 m long at 1:100: within two pixels (2 cm).
    assert.ok(Math.abs(span.first * m - 5) < 2 * m, `start ${span.first * m}`);
    assert.ok(Math.abs((span.last + 1 - span.first) * m - 10) < 2 * m, `length`);
  } finally {
    await document_.close();
  }
});

test("pdf round trip: another page, another paper; a large sheet within 16 million pixels", async () => {
  const document_ = await open();
  try {
    const a4 = await rasterizePdfPage(document_, 2, 150, canvas);
    assert.equal(paperName(a4.paper.widthMm, a4.paper.heightMm), "A4 hoch");
    const m = underlayMetresPerPixel(
      { ...UNDERLAY_DEFAULTS, size: "scale", denominator: "50" },
      a4.canvas.width,
      1,
      a4.paper.widthMm,
    );
    // 50 mm at 1:50 is 2.5 m.
    const span = darkSpan(a4.canvas, a4.canvas.height - 50 * PT_PER_MM * a4.scale);
    assert.ok(Math.abs((span.last + 1 - span.first) * m - 2.5) < 2 * m);
    // A0 at 300 dpi would be 140 million pixels; it is rendered within the stored limit.
    const a0 = await rasterizePdfPage(document_, 3, 300, canvas);
    assert.equal(paperName(a0.paper.widthMm, a0.paper.heightMm), "A0 hoch");
    assert.ok(a0.canvas.width * a0.canvas.height <= 16_000_000);
    assert.ok(a0.canvas.width * a0.canvas.height > 15_990_000);
    await assert.rejects(rasterizePdfPage(document_, 4, 200, canvas), /Seite 4/);
  } finally {
    await document_.close();
  }
});
