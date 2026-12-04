import type { DxfContent, DxfPath, DxfText } from "../../application/references/dxf-import.ts";

/**
 * Vectors of a PDF page as 2D lines and texts (docs/PDF_VEKTORIMPORT.md, PV1): the drawing
 * commands pdf.js reads from the page (its operator list) become paths, its text content becomes
 * texts. The result has the shape of a read DXF, so the DXF import adds it to the model.
 *
 * Units are PDF points (1/72 inch) on the paper; the caller chooses metres per point from the
 * scale of the plan. The upper left corner of the page is (0, 0), x to the right, y up (so the
 * page lies at y ≤ 0), rotation of the page applied.
 */

/** The operator codes this reader needs, as pdf.js names them (`OPS`). */
export type PdfOps = Readonly<
  Record<
    | "save"
    | "restore"
    | "transform"
    | "paintFormXObjectBegin"
    | "paintFormXObjectEnd"
    | "setLineWidth"
    | "setDash"
    | "setGState"
    | "setStrokeRGBColor"
    | "setFillRGBColor"
    | "setStrokeColorN"
    | "setFillColorN"
    | "constructPath"
    | "stroke"
    | "closeStroke"
    | "fill"
    | "eoFill"
    | "fillStroke"
    | "eoFillStroke"
    | "closeFillStroke"
    | "closeEOFillStroke"
    | "paintImageXObject"
    | "paintInlineImageXObject"
    | "paintImageMaskXObject"
    | "paintImageXObjectRepeat"
    | "shadingFill",
    number
  >
>;
export type PdfOperatorList = { fnArray: ArrayLike<number>; argsArray: readonly unknown[] };
/** A text item of pdf.js (`getTextContent`): the string and its matrix in user space. */
export type PdfTextItem = { str?: string; transform?: readonly number[] };
/** a b c d e f: x' = a·x + c·y + e, y' = b·x + d·y + f. */
type Matrix = readonly [number, number, number, number, number, number];

/** pdf.js path codes inside `constructPath` (`DrawOPS`). */
const MOVE = 0,
  LINE = 1,
  CURVE = 2,
  QUAD = 3,
  CLOSE = 4;

/** Metres per PDF point at a plan scale 1:`denominator`. */
export const pdfPointMetres = (denominator: number) => (0.0254 / 72) * denominator;
const MM_PER_POINT = 25.4 / 72;
/** Curves become pieces that stray at most this far from the curve, in points (≈ 0,02 mm). */
const CURVE_TOLERANCE = 0.05;
const MAX_CURVE_PIECES = 64;
/** Pen width of a hairline (width 0) and of the outline of a filled area, in millimetres. */
const HAIRLINE_MM = 0.1;

const multiply = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
const apply = (m: Matrix, x: number, y: number) => ({
  x: m[0] * x + m[2] * y + m[4],
  y: m[1] * x + m[3] * y + m[5],
});
const isMatrix = (value: unknown): value is Matrix =>
  Array.isArray(value) || ArrayBuffer.isView(value)
    ? (value as ArrayLike<number>).length === 6 &&
      Array.from(value as ArrayLike<number>).every(Number.isFinite)
    : false;

/** "#rrggbb" from pdf.js; anything else (a pattern) stays grey. */
const hex = (value: unknown, fallback: string) =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : fallback;

type State = {
  ctm: Matrix;
  stroke: string;
  fill: string;
  lineWidth: number;
  dashed: boolean;
};

export type PdfPageVectors = DxfContent & {
  /** Paper of the page in points, rotation applied. */
  widthPt: number;
  heightPt: number;
  /** Closed outlines of filled areas among the paths (walls drawn as solid areas). */
  filledOutlines: number;
};

/**
 * Reads one page. `viewport` is the page's viewport at scale 1 (`page.getViewport({ scale: 1 })`):
 * its transform maps user space to the page, y down, rotation applied.
 */
export function extractPdfVectors(input: {
  ops: PdfOps;
  operatorList: PdfOperatorList;
  viewport: { width: number; height: number; transform: readonly number[] };
  texts: readonly PdfTextItem[];
}): PdfPageVectors {
  const { ops, operatorList, viewport } = input;
  if (!isMatrix(viewport.transform)) throw new Error("Seitenmaße der PDF fehlen.");
  // User space → page with y up and the upper left corner at (0, 0).
  const page = multiply([1, 0, 0, -1, 0, 0], viewport.transform);
  const skipped: Record<string, number> = {};
  const skip = (what: string) => (skipped[what] = (skipped[what] ?? 0) + 1);
  const paths: DxfPath[] = [];
  /** Index in `paths` of each line drawn so far, to drop the same line drawn again. */
  const seen = new Map<string, number>();
  let filledOutlines = 0;
  let state: State = {
    ctm: [1, 0, 0, 1, 0, 0],
    stroke: "#000000",
    fill: "#000000",
    lineWidth: 1,
    dashed: false,
  };
  const stack: State[] = [];
  const width = viewport.width,
    height = viewport.height;
  const margin = Math.max(width, height) * 0.01;
  const onPage = (points: { x: number; y: number }[]) =>
    points.some(
      (p) => p.x >= -margin && p.x <= width + margin && p.y <= margin && p.y >= -height - margin,
    );

  const strokeWidthMm = (m: Matrix) =>
    state.lineWidth > 0
      ? state.lineWidth * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) * MM_PER_POINT
      : HAIRLINE_MM;

  /** Subpaths of a pdf.js path buffer, mapped to the page; curves as short pieces. */
  const subpaths = (buffer: ArrayLike<number>, m: Matrix) => {
    const out: { points: { x: number; y: number }[]; closed: boolean }[] = [];
    let current: { points: { x: number; y: number }[]; closed: boolean } | null = null;
    let x = 0,
      y = 0,
      startX = 0,
      startY = 0;
    const add = (px: number, py: number) => {
      x = px;
      y = py;
      current!.points.push(apply(m, px, py));
    };
    const curve = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) => {
      const x0 = x,
        y0 = y;
      // Pieces from the second differences of the control points (flatness of a cubic).
      const d = Math.max(
        Math.hypot(x0 - 2 * x1 + x2, y0 - 2 * y1 + y2),
        Math.hypot(x1 - 2 * x2 + x3, y1 - 2 * y2 + y3),
      );
      const scale = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1;
      const n = Math.min(
        MAX_CURVE_PIECES,
        Math.max(2, Math.ceil(Math.sqrt((3 * d * scale) / (4 * CURVE_TOLERANCE)))),
      );
      for (let i = 1; i <= n; i++) {
        const t = i / n,
          u = 1 - t;
        add(
          u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
          u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
        );
      }
    };
    for (let i = 0; i < buffer.length;) {
      const code = buffer[i++]!;
      if (code === MOVE) {
        current = { points: [], closed: false };
        out.push(current);
        add(buffer[i++]!, buffer[i++]!);
        startX = x;
        startY = y;
      } else if (code === LINE) {
        if (!current) return out;
        add(buffer[i++]!, buffer[i++]!);
      } else if (code === CURVE) {
        if (!current) return out;
        curve(buffer[i++]!, buffer[i++]!, buffer[i++]!, buffer[i++]!, buffer[i++]!, buffer[i++]!);
      } else if (code === QUAD) {
        if (!current) return out;
        const qx = buffer[i++]!,
          qy = buffer[i++]!,
          ex = buffer[i++]!,
          ey = buffer[i++]!;
        curve(
          x + (2 / 3) * (qx - x),
          y + (2 / 3) * (qy - y),
          ex + (2 / 3) * (qx - ex),
          ey + (2 / 3) * (qy - ey),
          ex,
          ey,
        );
      } else if (code === CLOSE) {
        if (current) {
          current.closed = true;
          // A segment after „h“ starts at the first point of the subpath.
          x = startX;
          y = startY;
        }
      } else return out;
    }
    return out;
  };

  const paint = (op: number, buffer: unknown) => {
    if (!(buffer instanceof Float32Array) && !Array.isArray(buffer)) return;
    const stroked = [
      ops.stroke,
      ops.closeStroke,
      ops.fillStroke,
      ops.eoFillStroke,
      ops.closeFillStroke,
      ops.closeEOFillStroke,
    ].includes(op);
    const filled = [
      ops.fill,
      ops.eoFill,
      ops.fillStroke,
      ops.eoFillStroke,
      ops.closeFillStroke,
      ops.closeEOFillStroke,
    ].includes(op);
    if (!stroked && !filled) return; // a clipping path or an empty end
    const m = multiply(page, state.ctm);
    // White lines and areas cover or mask; they are no edges of the plan.
    const color = stroked ? state.stroke : state.fill;
    if (color === "#ffffff") {
      skip(stroked ? "weiße Linien" : "weiße Flächen");
      return;
    }
    const penWidth = stroked ? strokeWidthMm(state.ctm) : HAIRLINE_MM;
    for (const sub of subpaths(buffer as ArrayLike<number>, m)) {
      const points = withoutRepeats(sub.points);
      // A filled area is closed even without „h“.
      const closed = sub.closed || (filled && !stroked);
      if (closed && points.length > 2 && same(points[0]!, points.at(-1)!)) points.pop();
      if (points.length < 2) continue;
      if (!onPage(points)) {
        skip("außerhalb der Seite");
        continue;
      }
      const path: DxfPath = {
        layer: stroked ? "Linien" : "Flächen",
        points,
        closed: closed && points.length > 2,
        color,
        penWidth,
        dashed: stroked && state.dashed,
      };
      const key = pathKey(points, closed);
      const earlier = seen.get(key);
      if (earlier !== undefined) {
        skip("doppelt gezeichnet");
        // A drawn line on the outline of a filled area: the line with its colour and width stays.
        if (stroked && paths[earlier]!.layer === "Flächen") {
          paths[earlier] = path;
          filledOutlines--;
        }
        continue;
      }
      seen.set(key, paths.length);
      if (!stroked) filledOutlines++;
      paths.push(path);
    }
  };

  const { fnArray, argsArray } = operatorList;
  for (let i = 0; i < fnArray.length; i++) {
    const fn = fnArray[i]!;
    const args = (argsArray[i] ?? []) as unknown[];
    switch (fn) {
      case ops.save:
        stack.push(state);
        break;
      case ops.restore:
        state = stack.pop() ?? state;
        break;
      case ops.transform:
        if (args.length === 6 && args.every((a) => Number.isFinite(a)))
          state = { ...state, ctm: multiply(state.ctm, args as unknown as Matrix) };
        break;
      case ops.paintFormXObjectBegin:
        stack.push(state);
        if (isMatrix(args[0]))
          state = {
            ...state,
            ctm: multiply(state.ctm, Array.from(args[0] as ArrayLike<number>) as unknown as Matrix),
          };
        break;
      case ops.paintFormXObjectEnd:
        state = stack.pop() ?? state;
        break;
      case ops.setLineWidth:
        if (typeof args[0] === "number") state = { ...state, lineWidth: args[0] };
        break;
      case ops.setDash:
        state = { ...state, dashed: isDash(args[0]) };
        break;
      case ops.setGState:
        for (const entry of (args[0] ?? []) as unknown[]) {
          if (!Array.isArray(entry)) continue;
          const [key, value] = entry as [string, unknown];
          if (key === "LW" && typeof value === "number") state = { ...state, lineWidth: value };
          if (key === "D" && Array.isArray(value)) state = { ...state, dashed: isDash(value[0]) };
        }
        break;
      case ops.setStrokeRGBColor:
        state = { ...state, stroke: hex(args[0], state.stroke) };
        break;
      case ops.setFillRGBColor:
        state = { ...state, fill: hex(args[0], state.fill) };
        break;
      case ops.setStrokeColorN:
      case ops.setFillColorN:
        // A pattern or shading: its edges count, its colour is unknown.
        if (fn === ops.setStrokeColorN) state = { ...state, stroke: "#808080" };
        else state = { ...state, fill: "#808080" };
        break;
      case ops.constructPath:
        paint(args[0] as number, (args[1] as unknown[] | undefined)?.[0]);
        break;
      case ops.paintImageXObject:
      case ops.paintInlineImageXObject:
      case ops.paintImageMaskXObject:
      case ops.paintImageXObjectRepeat:
        skip("Bilder");
        break;
      case ops.shadingFill:
        skip("Verläufe");
        break;
    }
  }

  const texts: DxfText[] = [];
  for (const item of input.texts) {
    const content = (item.str ?? "").trim();
    if (!content || !isMatrix(item.transform)) continue;
    const t = multiply(page, item.transform as Matrix);
    const size = Math.hypot(t[2], t[3]);
    if (!(size > 0)) continue;
    texts.push({
      layer: "Texte",
      position: { x: t[4], y: t[5] },
      height: size,
      rotation: (Math.atan2(t[1], t[0]) * 180) / Math.PI,
      content,
      align: "left",
      anchor: "bottom",
      color: "#000000",
    });
  }
  const layers = [...new Set([...paths.map((p) => p.layer), ...texts.map((t) => t.layer)])];
  return {
    paths,
    texts,
    unitMetres: null,
    layers,
    skipped,
    widthPt: width,
    heightPt: height,
    filledOutlines,
  };
}

const isDash = (value: unknown) =>
  (Array.isArray(value) || ArrayBuffer.isView(value)) &&
  Array.from(value as ArrayLike<number>).some((v) => v > 0);
/** Points closer than a thousandth of a point are the same. */
const same = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.abs(a.x - b.x) < 1e-3 && Math.abs(a.y - b.y) < 1e-3;
function withoutRepeats(points: { x: number; y: number }[]) {
  const out: { x: number; y: number }[] = [];
  for (const p of points) if (!out.length || !same(out.at(-1)!, p)) out.push(p);
  return out;
}
/** The same line drawn twice, in either direction (or from another corner when closed). */
function pathKey(points: { x: number; y: number }[], closed: boolean) {
  const r = points.map((p) => `${Math.round(p.x * 100)},${Math.round(p.y * 100)}`);
  if (!closed) {
    const back = [...r].reverse();
    return r.join(" ") < back.join(" ") ? r.join(" ") : back.join(" ");
  }
  // Start at the smallest corner, in both directions; the smaller text is the key.
  const start = r.reduce((best, p, i) => (p < r[best]! ? i : best), 0);
  const forward = [...r.slice(start), ...r.slice(0, start)];
  const backward = [forward[0]!, ...forward.slice(1).reverse()];
  const a = forward.join(" "),
    b = backward.join(" ");
  return `o ${a < b ? a : b}`;
}

/** The parts of a pdf.js page the reader uses; the browser and the tests pass their own. */
export type PdfVectorPageLike = {
  getViewport(options: { scale: number }): {
    width: number;
    height: number;
    transform: readonly number[];
  };
  getOperatorList(): Promise<PdfOperatorList>;
  getTextContent(): Promise<{ items: readonly unknown[] }>;
  cleanup(): unknown;
};

/** Reads page `page` (1-based) of an open pdf.js document. */
export async function readPdfPageVectors(
  document_: { numPages: number; getPage(page: number): Promise<unknown> },
  page: number,
  ops: PdfOps,
): Promise<PdfPageVectors> {
  const pages = document_.numPages;
  if (!Number.isInteger(page) || page < 1 || page > pages)
    throw new Error(`Seite ${page} gibt es nicht (1–${pages}).`);
  const pdfPage = (await document_.getPage(page)) as PdfVectorPageLike;
  try {
    const [operatorList, text] = await Promise.all([
      pdfPage.getOperatorList(),
      pdfPage.getTextContent(),
    ]);
    return extractPdfVectors({
      ops,
      operatorList,
      viewport: pdfPage.getViewport({ scale: 1 }),
      texts: text.items as PdfTextItem[],
    });
  } finally {
    pdfPage.cleanup();
  }
}
