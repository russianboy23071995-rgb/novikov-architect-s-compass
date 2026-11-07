import test from "node:test";
import assert from "node:assert/strict";
import { isPdf, paperMm, paperName, pdfRenderScale, PDF_IMPORT_DPI } from "./pdf.ts";
import {
  underlayMetresPerPixel,
  UNDERLAY_DEFAULTS,
} from "../../application/references/underlay-size.ts";

// docs/PDF_UNTERLAGE.md: a PDF page becomes an underlay, its paper size gives the scale.
const bytes = (text: string) => new TextEncoder().encode(text);

test("pdf: recognised by its header, also after leading bytes", () => {
  assert.ok(isPdf(bytes("%PDF-1.7\n...")));
  assert.ok(isPdf(bytes(" ".repeat(1000) + "%PDF-1.4")));
  assert.ok(!isPdf(bytes(" ".repeat(1100) + "%PDF-1.4")));
  assert.ok(!isPdf(new Uint8Array([137, 80, 78, 71])));
});

test("pdf: paper size in millimetres and its ISO name", () => {
  const a3 = paperMm(1190.55, 841.89);
  assert.ok(Math.abs(a3.widthMm - 420) < 0.01 && Math.abs(a3.heightMm - 297) < 0.01);
  assert.equal(paperName(a3.widthMm, a3.heightMm), "A3 quer");
  assert.equal(paperName(210, 297), "A4 hoch");
  assert.equal(paperName(841, 1189), "A0 hoch");
  assert.equal(paperName(216, 279), "");
});

test("pdf: rendered at 200 dpi, a large sheet within 16 million pixels", () => {
  assert.equal(pdfRenderScale(1190.55, 841.89), PDF_IMPORT_DPI / 72);
  const a0 = pdfRenderScale(2383.94, 3370.39);
  assert.ok(a0 < PDF_IMPORT_DPI / 72);
  assert.ok(2383.94 * a0 * 3370.39 * a0 <= 16_000_000 + 1);
});

test("pdf: the paper size sizes the underlay, without dpi", () => {
  const defaults = { ...UNDERLAY_DEFAULTS, size: "scale" as const, denominator: "100", dpi: "" };
  // A3 landscape at 1:100 is 42 m wide, whatever the raster.
  for (const pixels of [3307, 1654])
    assert.ok(Math.abs(pixels * underlayMetresPerPixel(defaults, pixels, 1, 420) - 42) < 1e-9);
  assert.throws(() => underlayMetresPerPixel({ ...defaults, denominator: "x" }, 3307, 1, 420));
  // Without a paper size the dpi is still needed.
  assert.throws(() => underlayMetresPerPixel(defaults, 3307), /dpi/);
  // A width in metres overrides the paper.
  const width = { ...UNDERLAY_DEFAULTS, width: "12" };
  assert.ok(Math.abs(3307 * underlayMetresPerPixel(width, 3307, 1, 420) - 12) < 1e-9);
});
