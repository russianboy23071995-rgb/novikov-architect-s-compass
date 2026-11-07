import type { DxfContent, DxfPath, DxfText } from "../../application/references/dxf-import.ts";

/**
 * Reader for ASCII DXF (docs/DXF_IMPORT.md, D0), R12 to 2018, model space only. Curves become
 * polylines; blocks and the blocks behind dimensions are expanded. No dependency.
 */

type Pair = { code: number; value: string };
type Point = { x: number; y: number };
/** 2D affine map x' = a x + c y + e, y' = b x + d y + f. */
type Matrix = readonly [number, number, number, number, number, number];
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

/** Largest DXF read; larger files are refused before parsing. */
export const DXF_FILE_LIMIT = 64 * 1024 * 1024;
/** Deepest block nesting followed; deeper references are counted as skipped. */
const MAX_BLOCK_DEPTH = 8;
/** Most entities produced by block expansion, against block bombs. */
const MAX_EXPANDED = 200_000;

/** $INSUNITS codes to metres; 0 (unitless) and unknown codes give null. */
const UNITS: Record<number, number> = {
  1: 0.0254,
  2: 0.3048,
  3: 1609.344,
  4: 0.001,
  5: 0.01,
  6: 1,
  7: 1000,
  8: 0.0254e-6,
  9: 0.0254e-3,
  10: 0.9144,
  14: 0.1,
};

function pairs(text: string): Pair[] {
  const lines = text.split(/\r?\n/);
  const result: Pair[] = [];
  for (let i = 0; i + 1 < lines.length; i += 2) {
    const code = Number(lines[i]!.trim());
    if (!Number.isInteger(code)) throw new Error(`DXF ungültig in Zeile ${i + 1}.`);
    result.push({ code, value: lines[i + 1]!.replace(/\s+$/, "") });
  }
  return result;
}

/** Entity records: the pairs from one 0-code to the next. */
type Record_ = { type: string; pairs: Pair[] };
function records(list: Pair[], from: number, to: number): Record_[] {
  const out: Record_[] = [];
  for (let i = from; i < to; i++) {
    if (list[i]!.code !== 0) continue;
    const start = i;
    let end = i + 1;
    while (end < to && list[end]!.code !== 0) end++;
    out.push({ type: list[start]!.value.trim().toUpperCase(), pairs: list.slice(start + 1, end) });
    i = end - 1;
  }
  return out;
}
const num = (r: Record_, code: number, fallback = 0) => {
  const p = r.pairs.find((q) => q.code === code);
  const v = p ? Number(p.value) : NaN;
  return Number.isFinite(v) ? v : fallback;
};
const str = (r: Record_, code: number) => r.pairs.find((q) => q.code === code)?.value.trim() ?? "";
const all = (r: Record_, code: number) =>
  r.pairs.filter((q) => q.code === code).map((q) => Number(q.value));

/** AutoCAD colour index to hex: 1–9 exact, 10–249 by the usual hue wheel, 250–255 greys. */
export function aciColor(index: number): string {
  const fixed: Record<number, string> = {
    1: "#ff0000",
    2: "#ffff00",
    3: "#00ff00",
    4: "#00ffff",
    5: "#0000ff",
    6: "#ff00ff",
    // White on screen; on a white sheet it is drawn black.
    7: "#000000",
    8: "#808080",
    9: "#c0c0c0",
  };
  if (fixed[index]) return fixed[index]!;
  if (index >= 250 && index <= 255) {
    const g = Math.round(51 + ((index - 250) * (255 - 51)) / 5)
      .toString(16)
      .padStart(2, "0");
    return `#${g}${g}${g}`;
  }
  if (index < 10 || index > 249) return "#000000";
  const hue = (Math.floor(index / 10) - 1) * 15;
  const shade = index % 10;
  const value = [1, 1, 0.8, 0.8, 0.6, 0.6, 0.5, 0.5, 0.3, 0.3][shade]!;
  const saturation = shade % 2 ? 0.5 : 1;
  const c = value * saturation;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = value - c;
  const [r, g, b] =
    hue < 60
      ? [c, x, 0]
      : hue < 120
        ? [x, c, 0]
        : hue < 180
          ? [0, c, x]
          : hue < 240
            ? [0, x, c]
            : hue < 300
              ? [x, 0, c]
              : [c, 0, x];
  return (
    "#" +
    [r, g, b]
      .map((v) =>
        Math.round((v + m) * 255)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

const apply = (m: Matrix, p: Point): Point => ({
  x: m[0] * p.x + m[2] * p.y + m[4],
  y: m[1] * p.x + m[3] * p.y + m[5],
});
const compose = (outer: Matrix, inner: Matrix): Matrix => [
  outer[0] * inner[0] + outer[2] * inner[1],
  outer[1] * inner[0] + outer[3] * inner[1],
  outer[0] * inner[2] + outer[2] * inner[3],
  outer[1] * inner[2] + outer[3] * inner[3],
  outer[0] * inner[4] + outer[2] * inner[5] + outer[4],
  outer[1] * inner[4] + outer[3] * inner[5] + outer[5],
];
/** Rotation of a matrix in degrees and its mirror state (det < 0). */
const angleOf = (m: Matrix) => (Math.atan2(m[1], m[0]) * 180) / Math.PI;
const scaleOf = (m: Matrix) => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));

/** Steps for an arc sweep: at most 5° per chord, at least 2. */
const steps = (sweep: number) =>
  Math.max(2, Math.min(720, Math.ceil(Math.abs(sweep) / (Math.PI / 36))));

function arcPoints(c: Point, r: number, start: number, sweep: number): Point[] {
  const n = steps(sweep);
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = start + (sweep * i) / n;
    return { x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) };
  });
}

/** Points of a polyline segment with bulge (tan of a quarter of the included angle). */
function bulgePoints(p: Point, q: Point, bulge: number): Point[] {
  if (!bulge) return [q];
  const angle = 4 * Math.atan(bulge);
  const chord = Math.hypot(q.x - p.x, q.y - p.y);
  if (!chord) return [q];
  const r = chord / (2 * Math.sin(angle / 2));
  const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
  const d = r * Math.cos(angle / 2);
  const nx = -(q.y - p.y) / chord,
    ny = (q.x - p.x) / chord;
  const c = { x: mid.x + nx * d, y: mid.y + ny * d };
  const start = Math.atan2(p.y - c.y, p.x - c.x);
  return arcPoints(c, Math.abs(r), start, angle).slice(1);
}

function bulgedPath(vertices: { p: Point; bulge: number }[], closed: boolean): Point[] {
  const points: Point[] = vertices.length ? [vertices[0]!.p] : [];
  const n = closed ? vertices.length : vertices.length - 1;
  for (let i = 0; i < n; i++) {
    const v = vertices[i]!,
      w = vertices[(i + 1) % vertices.length]!;
    points.push(...bulgePoints(v.p, w.p, v.bulge));
  }
  // A closed path ends where it started; the importer closes it itself.
  if (closed && points.length > 1) points.pop();
  return points;
}

/** B-spline (optionally rational) by de Boor, sampled evenly in its parameter range. */
function splinePoints(
  degree: number,
  knots: number[],
  control: Point[],
  weights: number[],
): Point[] | null {
  const n = control.length;
  if (degree < 1 || n <= degree || knots.length !== n + degree + 1) return null;
  const w = weights.length === n ? weights : control.map(() => 1);
  const lo = knots[degree]!,
    hi = knots[n]!;
  if (!(hi > lo)) return null;
  const samples = Math.min(2000, Math.max(16, n * 8));
  const out: Point[] = [];
  for (let s = 0; s <= samples; s++) {
    const t = s === samples ? hi : lo + ((hi - lo) * s) / samples;
    let k = degree;
    while (k < n - 1 && t >= knots[k + 1]!) k++;
    const d = Array.from({ length: degree + 1 }, (_, j) => {
      const i = k - degree + j;
      return { x: control[i]!.x * w[i]!, y: control[i]!.y * w[i]!, w: w[i]! };
    });
    for (let r = 1; r <= degree; r++)
      for (let j = degree; j >= r; j--) {
        const i = k - degree + j;
        const denom = knots[i + degree - r + 1]! - knots[i]!;
        const a = denom ? (t - knots[i]!) / denom : 0;
        d[j] = {
          x: (1 - a) * d[j - 1]!.x + a * d[j]!.x,
          y: (1 - a) * d[j - 1]!.y + a * d[j]!.y,
          w: (1 - a) * d[j - 1]!.w + a * d[j]!.w,
        };
      }
    const p = d[degree]!;
    out.push({ x: p.x / p.w, y: p.y / p.w });
  }
  return out;
}

/** MTEXT formatting codes removed; paragraphs become line breaks. */
export function plainMtext(raw: string): string {
  return raw
    .replace(/\\P/g, "\n")
    .replace(/\\~/g, " ")
    .replace(/\\[ACcFfHhQTWp][^;\\]*;/g, "")
    .replace(/\\S([^;]*)[\^#/]([^;]*);/g, "$1/$2")
    .replace(/\\[LlOoKkNX]/g, "")
    .replace(/\\\\/g, "\\")
    .replace(/[{}]/g, "")
    .trim();
}
/** %%c, %%d, %%p and %%nnn of TEXT. */
function plainText(raw: string): string {
  return raw
    .replace(/%%[cC]/g, "Ø")
    .replace(/%%[dD]/g, "°")
    .replace(/%%[pP]/g, "±")
    .replace(/%%(\d{3})/g, (_, n: string) => String.fromCharCode(Number(n)))
    .replace(/%%[uUoOkK]/g, "")
    .trim();
}
const unicodeEscapes = (s: string) =>
  s.replace(/\\U\+([0-9a-fA-F]{4})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16)));

type Layer = { color: number; lineweight: number; dashed: boolean; off: boolean };
type Context = {
  layers: Map<string, Layer>;
  blocks: Map<string, { base: Point; entities: Record_[] }>;
  paths: DxfPath[];
  texts: DxfText[];
  skipped: Record<string, number>;
  expanded: number;
};
const dashedName = (name: string) => /dash|hidden|center|dot|phantom|strich|verdeckt/i.test(name);

function style(r: Record_, ctx: Context, inherited: { layer: string; color: string }) {
  let layerName = str(r, 8) || inherited.layer;
  // Entities on layer 0 inside a block take the layer of the insert.
  if (layerName === "0" && inherited.layer !== "0") layerName = inherited.layer;
  const layer = ctx.layers.get(layerName);
  const index = r.pairs.some((p) => p.code === 62) ? num(r, 62) : 256;
  const trueColor = r.pairs.find((p) => p.code === 420);
  let color: string;
  if (trueColor) color = "#" + (Number(trueColor.value) & 0xffffff).toString(16).padStart(6, "0");
  else if (index === 0) color = inherited.color;
  else if (index === 256 || index < 0) color = aciColor(Math.abs(layer?.color ?? 7));
  else color = aciColor(index);
  const weight = r.pairs.some((p) => p.code === 370) ? num(r, 370) : -1;
  const lw = weight >= 0 ? weight : (layer?.lineweight ?? -1);
  const lineType = str(r, 6);
  return {
    layer: layerName,
    color,
    penWidth: lw > 0 ? lw / 100 : 0.18,
    dashed:
      lineType && !/^by(layer|block)$/i.test(lineType) ? dashedName(lineType) : !!layer?.dashed,
    hidden: !!layer?.off,
  };
}

/** Extrusion (0, 0, -1): the object coordinate system mirrors x. */
const ocs = (r: Record_): Matrix => (num(r, 230, 1) < 0 ? [-1, 0, 0, 1, 0, 0] : IDENTITY);

function entity(
  list: Record_[],
  index: number,
  ctx: Context,
  m: Matrix,
  inherited: { layer: string; color: string },
  depth: number,
): number {
  const r = list[index]!;
  if (num(r, 67) === 1) return 0; // paper space
  const s = style(r, ctx, inherited);
  if (s.hidden) {
    ctx.skipped["ausgeblendete Ebene"] = (ctx.skipped["ausgeblendete Ebene"] ?? 0) + 1;
    return 0;
  }
  const local = compose(m, ocs(r));
  const path = (points: Point[], closed: boolean) => {
    const mapped = points.map((p) => apply(local, p));
    if (mapped.length < 2) return;
    ctx.paths.push({
      layer: s.layer,
      points: mapped,
      closed,
      color: s.color,
      penWidth: s.penWidth,
      dashed: s.dashed,
    });
  };
  const at = (cx: number, cy: number) => ({ x: num(r, cx), y: num(r, cy) });
  switch (r.type) {
    case "LINE": {
      const p = at(10, 20),
        q = at(11, 21);
      if (p.x !== q.x || p.y !== q.y) path([p, q], false);
      return 0;
    }
    case "LWPOLYLINE": {
      const vertices: { p: Point; bulge: number }[] = [];
      for (const pair of r.pairs) {
        if (pair.code === 10) vertices.push({ p: { x: Number(pair.value), y: 0 }, bulge: 0 });
        else if (pair.code === 20 && vertices.length) vertices.at(-1)!.p.y = Number(pair.value);
        else if (pair.code === 42 && vertices.length) vertices.at(-1)!.bulge = Number(pair.value);
      }
      const closed = (num(r, 70) & 1) === 1;
      path(bulgedPath(vertices, closed), closed);
      return 0;
    }
    case "POLYLINE": {
      const flags = num(r, 70);
      let used = 0;
      const vertices: { p: Point; bulge: number }[] = [];
      for (let j = index + 1; j < list.length; j++) {
        const v = list[j]!;
        used++;
        if (v.type === "SEQEND") break;
        if (v.type !== "VERTEX") continue;
        // Spline frame control points are not part of the curve.
        if (num(v, 70) & 16) continue;
        vertices.push({ p: { x: num(v, 10), y: num(v, 20) }, bulge: num(v, 42) });
      }
      if (flags & (16 | 64)) {
        ctx.skipped["3D-Netz"] = (ctx.skipped["3D-Netz"] ?? 0) + 1;
        return used;
      }
      const closed = (flags & 1) === 1;
      path(bulgedPath(vertices, closed), closed);
      return used;
    }
    case "ARC": {
      const start = (num(r, 50) * Math.PI) / 180;
      let end = (num(r, 51) * Math.PI) / 180;
      while (end <= start) end += 2 * Math.PI;
      path(arcPoints(at(10, 20), num(r, 40), start, end - start), false);
      return 0;
    }
    case "CIRCLE": {
      const points = arcPoints(at(10, 20), num(r, 40), 0, 2 * Math.PI);
      points.pop();
      path(points, true);
      return 0;
    }
    case "ELLIPSE": {
      const c = at(10, 20),
        major = at(11, 21),
        ratio = num(r, 40, 1);
      const a0 = num(r, 41);
      let a1 = num(r, 42, 2 * Math.PI);
      while (a1 <= a0) a1 += 2 * Math.PI;
      const full = Math.abs(a1 - a0 - 2 * Math.PI) < 1e-9;
      const n = steps(a1 - a0);
      const points = Array.from({ length: n + 1 }, (_, i) => {
        const t = a0 + ((a1 - a0) * i) / n;
        const cos = Math.cos(t),
          sin = Math.sin(t);
        return {
          x: c.x + major.x * cos - major.y * ratio * sin,
          y: c.y + major.y * cos + major.x * ratio * sin,
        };
      });
      if (full) points.pop();
      path(points, full);
      return 0;
    }
    case "SPLINE": {
      const xs = all(r, 10),
        ys = all(r, 20);
      const control = xs.map((x, i) => ({ x, y: ys[i] ?? 0 }));
      const fit = all(r, 11).map((x, i) => ({ x, y: all(r, 21)[i] ?? 0 }));
      const curve = splinePoints(num(r, 71, 3), all(r, 40), control, all(r, 41));
      const points = curve ?? (fit.length >= 2 ? fit : control);
      path(points, false);
      return 0;
    }
    case "TEXT":
    case "ATTRIB": {
      const content = unicodeEscapes(plainText(str(r, 1)));
      if (!content) return 0;
      const h = num(r, 72),
        v = num(r, 73);
      const aligned = h !== 0 || v !== 0;
      const p = apply(
        local,
        aligned && r.pairs.some((q) => q.code === 11) ? at(11, 21) : at(10, 20),
      );
      ctx.texts.push({
        layer: s.layer,
        position: p,
        height: num(r, 40, 1) * scaleOf(local),
        rotation: num(r, 50) + angleOf(local),
        content,
        align: h === 1 || h === 4 ? "center" : h === 2 ? "right" : "left",
        anchor: v === 3 ? "top" : v === 2 || h === 4 ? "middle" : "bottom",
        color: s.color,
      });
      return 0;
    }
    case "MTEXT": {
      const raw = [...r.pairs.filter((q) => q.code === 3).map((q) => q.value), str(r, 1)].join("");
      const content = unicodeEscapes(plainMtext(raw));
      if (!content) return 0;
      const attach = num(r, 71, 1);
      const direction = r.pairs.some((q) => q.code === 11)
        ? (Math.atan2(num(r, 21), num(r, 11)) * 180) / Math.PI
        : num(r, 50);
      ctx.texts.push({
        layer: s.layer,
        position: apply(local, at(10, 20)),
        height: num(r, 40, 1) * scaleOf(local),
        rotation: direction + angleOf(local),
        content,
        align: ["left", "center", "right"][(attach - 1) % 3] as DxfText["align"],
        anchor: ["top", "middle", "bottom"][Math.floor((attach - 1) / 3)] as DxfText["anchor"],
        color: s.color,
      });
      return 0;
    }
    case "INSERT":
    case "DIMENSION": {
      const name = str(r, 2);
      const block = ctx.blocks.get(name.toUpperCase());
      if (!block || depth >= MAX_BLOCK_DEPTH) {
        const key = block ? "Block zu tief verschachtelt" : "fehlender Block";
        ctx.skipped[key] = (ctx.skipped[key] ?? 0) + 1;
        return 0;
      }
      const insert = r.type === "INSERT";
      const p = insert ? at(10, 20) : { x: 0, y: 0 };
      const sx = insert ? num(r, 41, 1) : 1,
        sy = insert ? num(r, 42, 1) : 1;
      const rot = insert ? (num(r, 50) * Math.PI) / 180 : 0;
      const columns = insert ? Math.max(1, num(r, 70, 1)) : 1,
        rows = insert ? Math.max(1, num(r, 71, 1)) : 1;
      const dx = num(r, 44),
        dy = num(r, 45);
      const cos = Math.cos(rot),
        sin = Math.sin(rot);
      for (let row = 0; row < rows; row++)
        for (let col = 0; col < columns; col++) {
          // Grid offsets run along the rotated axes of the insert.
          const ox = col * dx,
            oy = row * dy;
          const placement: Matrix = [
            cos * sx,
            sin * sx,
            -sin * sy,
            cos * sy,
            p.x + cos * ox - sin * oy,
            p.y + sin * ox + cos * oy,
          ];
          const base: Matrix = [1, 0, 0, 1, -block.base.x, -block.base.y];
          const inner = compose(local, compose(placement, base));
          walk(block.entities, ctx, inner, { layer: s.layer, color: s.color }, depth + 1);
        }
      return 0;
    }
    case "POINT":
    case "VIEWPORT":
    case "ATTDEF":
    case "SEQEND":
    case "VERTEX":
      return 0;
    default:
      ctx.skipped[r.type] = (ctx.skipped[r.type] ?? 0) + 1;
      return 0;
  }
}

function walk(
  list: Record_[],
  ctx: Context,
  m: Matrix,
  inherited: { layer: string; color: string },
  depth: number,
) {
  for (let i = 0; i < list.length; i++) {
    if (++ctx.expanded > MAX_EXPANDED)
      throw new Error("DXF zu groß: mehr als 200 000 Objekte nach dem Auflösen der Blöcke.");
    i += entity(list, i, ctx, m, inherited, depth);
  }
}

/** Reads an ASCII DXF into paths and texts in drawing units. */
export function parseDxf(text: string): DxfContent {
  if (text.startsWith("AutoCAD Binary DXF"))
    throw new Error("Binäre DXF wird nicht gelesen; bitte als ASCII-DXF speichern.");
  const list = pairs(text.replace(/^\uFEFF/, ""));
  const sections = new Map<string, [number, number]>();
  for (let i = 0; i < list.length; i++)
    if (list[i]!.code === 0 && list[i]!.value.trim() === "SECTION" && list[i + 1]?.code === 2) {
      let end = i + 2;
      while (end < list.length && !(list[end]!.code === 0 && list[end]!.value.trim() === "ENDSEC"))
        end++;
      sections.set(list[i + 1]!.value.trim().toUpperCase(), [i + 2, end]);
      i = end;
    }
  const entities = sections.get("ENTITIES");
  if (!entities) throw new Error("Keine DXF-Zeichnung: Abschnitt ENTITIES fehlt.");
  let unitMetres: number | null = null;
  const header = sections.get("HEADER");
  if (header)
    for (let i = header[0]; i < header[1]; i++)
      if (list[i]!.code === 9 && list[i]!.value.trim() === "$INSUNITS" && list[i + 1]?.code === 70)
        unitMetres = UNITS[Number(list[i + 1]!.value)] ?? null;
  const ctx: Context = {
    layers: new Map(),
    blocks: new Map(),
    paths: [],
    texts: [],
    skipped: {},
    expanded: 0,
  };
  const tables = sections.get("TABLES");
  if (tables)
    for (const r of records(list, ...tables))
      if (r.type === "LAYER")
        ctx.layers.set(str(r, 2), {
          color: num(r, 62, 7),
          lineweight: num(r, 370, -1),
          dashed: dashedName(str(r, 6)),
          // Negative colour: layer off; flag 1: frozen.
          off: num(r, 62, 7) < 0 || (num(r, 70) & 1) === 1,
        });
  const blocks = sections.get("BLOCKS");
  if (blocks) {
    let current: { name: string; base: Point; entities: Record_[] } | null = null;
    for (const r of records(list, ...blocks)) {
      if (r.type === "BLOCK")
        current = {
          name: str(r, 2).toUpperCase(),
          base: { x: num(r, 10), y: num(r, 20) },
          entities: [],
        };
      else if (r.type === "ENDBLK") {
        if (
          current &&
          !current.name.startsWith("*PAPER_SPACE") &&
          !current.name.startsWith("*MODEL_SPACE")
        )
          ctx.blocks.set(current.name, current);
        current = null;
      } else current?.entities.push(r);
    }
  }
  walk(records(list, ...entities), ctx, IDENTITY, { layer: "0", color: "#000000" }, 0);
  const layers = [...new Set([...ctx.paths.map((p) => p.layer), ...ctx.texts.map((t) => t.layer)])];
  return { paths: ctx.paths, texts: ctx.texts, unitMetres, layers, skipped: ctx.skipped };
}
