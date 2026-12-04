import { OUTDOOR_SHARE, roomArea, type Room } from "../../domain/elements/room/model.ts";
import { roomHeightField, type CeilingSource } from "../../domain/elements/room/heights.ts";
import { overlapPieces, ringArea, subtractPieces } from "../../geometry/polygons/overlap.ts";
import type { Point2 } from "../../geometry/primitives/point.ts";
import { hatchDeductionLabel, type HatchDeductionKind } from "../../domain/elements/hatch/model.ts";
import { areaUseOf, type AreaBlocker } from "./woflv.ts";

/**
 * Rechenweg einer Raumfläche (docs/RAUMLISTE.md, R1): the outline of a room as a sum of
 * rectangles and triangles, as an area schedule lists it line by line („4,0000 * 5,0000“,
 * „2,0000 * 1,5000 / 2“), and what comes off as deductions. Figures are rounded to four
 * decimals like the schedules of other CAD programs; what rounding leaves over is named as
 * the rounding correction.
 */

/** One line: `a * b`, or `a * b / 2` when `half`; and where it lies (docs/WOFLV_SCHNITTSTELLE.md, WS1). */
export type AreaPart = {
  a: number;
  b: number;
  half: boolean;
  area: number;
  /** A rectangle, or a triangle (`half`). */
  shape: "rect" | "triangle";
  /**
   * Its corners counterclockwise in the frame of the room (`RoomAreaSheet.frame`); a triangle
   * starts at its right angle. Null for a line without shape (an entered addition or deduction).
   */
  polygon: Point2[] | null;
  /** 1, 2, … in the order of the lines of its block. */
  index: number;
};

/**
 * The frame the parts of a room are stated in: turned by `angleDeg` (counterclockwise, between
 * −45° and 45°) so that the rectangles lie square, and moved so that the lower left corner of
 * the box around the outline is the origin. y points up, lengths in metres.
 */
export type AreaFrame = { angleDeg: number; origin: Point2 };

/**
 * What a deduction is (docs/WOFLV_SCHNITTSTELLE.md, WS2): chimney, pillar or column · lining ·
 * door or window niche · stair · clear height 1 m to under 2 m · under 1 m · other · the share a
 * balcony or unheated room does not count with · an entered deduction without measures.
 */
export const AREA_DEDUCTION_KINDS = [
  "chimney",
  "lining",
  "niche",
  "stair",
  "height_1_2",
  "height_below_1",
  "other",
  "room_share",
  "correction",
] as const;
export type AreaDeductionKind = (typeof AREA_DEDUCTION_KINDS)[number];

/** A, B, … Z, AA, AB …: the letter of the deduction at `index` (from 0) in its room. */
export function deductionLetter(index: number): string {
  let letter = "";
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26))
    letter = String.fromCharCode(65 + ((n - 1) % 26)) + letter;
  return letter;
}

/** A block of deductions („Schraffurabzug“). */
export type AreaDeduction = {
  /** A, B, C … in the order of the blocks of the room. */
  letter: string;
  kind: AreaDeductionKind;
  label: string;
  rule: string;
  /** Its pieces, each with its corners in the frame of the room and its number 1, 2 … */
  parts: AreaPart[];
  /** The whole of the parts before the share, rounded. */
  area: number;
  /**
   * Share of the listed parts that comes off, in percent. The lines always state the whole
   * part, as in the schedules of other CAD programs („Summe (50%)“ under a roof slope).
   */
  percent: number;
  /** What comes off, rounded. */
  sum: number;
};

export type RoomAreaSheet = {
  /** Plan area of the outline plus entered additions, rounded. */
  gross: number;
  parts: AreaPart[];
  /** Sum of the rounded lines. */
  sum: number;
  /** gross − sum: what rounding the lines leaves over. */
  correction: number;
  deductions: AreaDeduction[];
  /** gross minus the deductions: the area the schedule states for the room. */
  area: number;
  notes: string[];
  frame: AreaFrame;
  /** The outline in the frame, counterclockwise. */
  outline: Point2[];
};

const round4 = (value: number) => Math.round(value * 10000) / 10000;
const TOL = 1e-6;
const MIN_AREA = 1e-7;

const part = (a: number, b: number, half = false, polygon: Point2[] | null = null): AreaPart => {
  const [x, y] = [round4(a), round4(b)];
  return {
    a: x,
    b: y,
    half,
    area: round4(x * y * (half ? 0.5 : 1)),
    shape: half ? "triangle" : "rect",
    polygon,
    index: 0,
  };
};

/** A line of the outline: the smaller measure first, whichever way the building is turned. */
const lying = (a: number, b: number, half = false, polygon: Point2[] | null = null) =>
  part(Math.min(a, b), Math.max(a, b), half, polygon);

const numbered = (parts: readonly AreaPart[]) => parts.map((p, i) => ({ ...p, index: i + 1 }));

/** Turned counterclockwise about the origin by `by` (radians). */
const rotate = (p: Point2, by: number): Point2 => ({
  x: p.x * Math.cos(by) - p.y * Math.sin(by),
  y: p.x * Math.sin(by) + p.y * Math.cos(by),
});

/**
 * Three corners of a triangle, counterclockwise, the right angle first; among corners of a slice
 * with two sloping edges the one nearest to a right angle.
 */
function triangle(points: readonly Point2[]): Point2[] {
  const ring = points.filter((p, i) => {
    const q = points[(i + 1) % points.length]!;
    return Math.hypot(q.x - p.x, q.y - p.y) > TOL;
  });
  if (ring.length !== 3) return ring;
  const skew = (i: number) => {
    const p = ring[i]!,
      before = ring[(i + 2) % 3]!,
      after = ring[(i + 1) % 3]!;
    const u = { x: before.x - p.x, y: before.y - p.y },
      v = { x: after.x - p.x, y: after.y - p.y };
    return Math.abs(u.x * v.x + u.y * v.y) / (Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y));
  };
  const first = [0, 1, 2].reduce((best, i) => (skew(i) < skew(best) - 1e-9 ? i : best), 0);
  return [...ring.slice(first), ...ring.slice(0, first)];
}

/** The ring counterclockwise, without repeated points and points on a straight run. */
function clean(points: readonly Point2[]): Point2[] {
  let ring = points.filter((p, i) => {
    const q = points[(i + 1) % points.length]!;
    return Math.hypot(q.x - p.x, q.y - p.y) > TOL;
  });
  for (let changed = true; changed && ring.length > 3;) {
    changed = false;
    ring = ring.filter((p, i) => {
      const before = ring[(i + ring.length - 1) % ring.length]!,
        after = ring[(i + 1) % ring.length]!;
      const cross = (p.x - before.x) * (after.y - p.y) - (p.y - before.y) * (after.x - p.x);
      const straight =
        Math.abs(cross) <=
        TOL *
          Math.max(
            Math.hypot(p.x - before.x, p.y - before.y),
            Math.hypot(after.x - p.x, after.y - p.y),
          );
      if (straight) changed = true;
      return !straight;
    });
  }
  let signed = 0;
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length]!;
    signed += p.x * q.y - q.x * p.y;
  });
  return signed < 0 ? ring.reverse() : ring;
}

/** Slices across x: between two neighbouring corner positions every edge runs straight, so
 * each slice is a stack of trapezoids – a rectangle, a triangle, or both. */
function slices(ring: readonly Point2[]): AreaPart[] {
  const xs: number[] = [];
  for (const p of [...ring].sort((a, b) => a.x - b.x))
    if (!xs.length || p.x - xs.at(-1)! > TOL) xs.push(p.x);
  const parts: AreaPart[] = [];
  // Rectangles that may run on into the next slice: between the same two horizontal edges.
  let open: { low: number; high: number; from: number; to: number }[] = [];
  const close = (rect: { low: number; high: number; from: number; to: number }) =>
    parts.push(
      lying(rect.to - rect.from, rect.high - rect.low, false, [
        { x: rect.from, y: rect.low },
        { x: rect.to, y: rect.low },
        { x: rect.to, y: rect.high },
        { x: rect.from, y: rect.high },
      ]),
    );
  xs.slice(1).forEach((right, index) => {
    const left = xs[index]!;
    const middle = (left + right) / 2;
    const crossing = ring
      .map((p, i) => [p, ring[(i + 1) % ring.length]!] as const)
      .filter(([p, q]) => (p.x - middle) * (q.x - middle) < 0)
      .map(([p, q]) => {
        const at = (x: number) => p.y + ((q.y - p.y) * (x - p.x)) / (q.x - p.x);
        return { left: at(left), right: at(right), middle: at(middle) };
      })
      .sort((a, b) => a.middle - b.middle);
    const next: typeof open = [];
    for (let i = 0; i + 1 < crossing.length; i += 2) {
      const low = crossing[i]!,
        high = crossing[i + 1]!;
      const hl = high.left - low.left,
        hr = high.right - low.right;
      const level = (edge: typeof low) => Math.abs(edge.left - edge.right) <= TOL;
      if (level(low) && level(high)) {
        const running = open.find(
          (r) =>
            Math.abs(r.low - low.left) <= TOL &&
            Math.abs(r.high - high.left) <= TOL &&
            Math.abs(r.to - left) <= TOL,
        );
        if (running) {
          open = open.filter((r) => r !== running);
          next.push({ ...running, to: right });
        } else next.push({ low: low.left, high: high.left, from: left, to: right });
        continue;
      }
      const smaller = Math.min(hl, hr);
      // The rectangle stands on the level edge (hangs from it when only the upper one is
      // level), the triangle takes the rest. With two sloping edges the „rectangle“ is a
      // parallelogram of the same area (docs/WOFLV_SCHNITTSTELLE.md, Grenzen).
      const at = (x: number, y: number): Point2 => ({ x, y });
      const hanging = level(high) && !level(low);
      const s = Math.max(0, smaller);
      const inner = hanging
        ? [at(left, high.left - s), at(right, high.right - s)]
        : [at(left, low.left + s), at(right, low.right + s)];
      const rect = hanging
        ? [inner[0]!, inner[1]!, at(right, high.right), at(left, high.left)]
        : [at(left, low.left), at(right, low.right), inner[1]!, inner[0]!];
      const rest = hanging
        ? [at(left, low.left), at(right, low.right), inner[1]!, inner[0]!]
        : [inner[0]!, inner[1]!, at(right, high.right), at(left, high.left)];
      if (smaller > TOL) parts.push(lying(right - left, smaller, false, rect));
      parts.push(lying(right - left, Math.abs(hl - hr), true, triangle(rest)));
    }
    open.forEach(close);
    open = next;
  });
  open.forEach(close);
  return parts.filter((p) => p.area > 0 || p.a * p.b > 0);
}

/**
 * The outline as rectangles and triangles. It is laid so that most of its edges run straight,
 * sliced both ways, and the way with fewer lines is taken. Right-angled rooms give rectangles only. Under a
 * sloping edge a slice is a rectangle plus a triangle of the same area as the trapezoid.
 */
export function outlineParts(points: readonly Point2[]): AreaPart[] {
  const ring = clean(points);
  if (ring.length < 3) return [];
  const angle = frameAngle(ring);
  const turned = (by: number) => ring.map((p) => rotate(p, -by));
  const lay = (by: number) =>
    slices(turned(by)).map((p) => ({
      ...p,
      polygon: p.polygon && p.polygon.map((q) => rotate(q, by)),
    }));
  const along = lay(angle),
    across = lay(angle + Math.PI / 2);
  return numbered(across.length < along.length ? across : along);
}

/** The direction in which most of the outline runs straight (radians). */
function frameAngle(ring: readonly Point2[]): number {
  // The frame in which most of the outline runs straight: the direction of an edge scores with
  // the length of all edges along or across it; among equals the longer edge wins.
  const edges = ring.map((p, i) => {
    const q = ring[(i + 1) % ring.length]!;
    return {
      length: Math.hypot(q.x - p.x, q.y - p.y),
      angle: Math.atan2(q.y - p.y, q.x - p.x),
    };
  });
  const score = (angle: number) =>
    edges.reduce((sum, edge) => {
      const off = Math.abs(Math.sin(2 * (edge.angle - angle)));
      return off < 1e-6 ? sum + edge.length : sum;
    }, 0);
  let angle = 0,
    best = -1,
    longest = 0;
  for (const edge of edges) {
    const value = score(edge.angle);
    if (value > best + TOL || (Math.abs(value - best) <= TOL && edge.length > longest + TOL)) {
      best = value;
      longest = edge.length;
      angle = edge.angle;
    }
  }
  return angle;
}

/**
 * The frame of a room (WS1): the direction of its outline turned by quarter turns to lie between
 * −45° and 45°, so that the sketch stands as near as may be as in the plan, and the lower left
 * corner of the box around it. Rectangles of either way of slicing lie square in it.
 */
export function roomFrame(points: readonly Point2[]): AreaFrame {
  const ring = clean(points);
  if (ring.length < 3) return { angleDeg: 0, origin: { x: 0, y: 0 } };
  let angle = frameAngle(ring);
  const quarter = Math.PI / 2;
  angle -= Math.round(angle / quarter) * quarter;
  const turned = ring.map((p) => rotate(p, -angle));
  return {
    angleDeg: (angle * 180) / Math.PI + 0,
    origin: {
      x: turned.reduce((least, p) => Math.min(least, p.x), Infinity),
      y: turned.reduce((least, p) => Math.min(least, p.y), Infinity),
    },
  };
}

/** A point of the plan in the frame. */
export function toFrame(frame: AreaFrame, p: Point2): Point2 {
  const q = rotate(p, (-frame.angleDeg * Math.PI) / 180);
  return { x: q.x - frame.origin.x, y: q.y - frame.origin.y };
}

const framed = (frame: AreaFrame, parts: readonly AreaPart[]) =>
  parts.map((p) => ({ ...p, polygon: p.polygon && p.polygon.map((q) => toFrame(frame, q)) }));

/**
 * Convex pieces that lie edge to edge, as the rings around them. Null when they do not close
 * to plain rings (a ring with a hole, pieces that meet in part of an edge only): the caller
 * then takes the pieces one by one.
 */
export function mergePieces(pieces: readonly (readonly Point2[])[]): Point2[][] | null {
  const key = (p: Point2) => `${Math.round(p.x * 1e6)},${Math.round(p.y * 1e6)}`;
  const edges = new Map<string, { from: Point2; to: Point2 }>();
  for (const piece of pieces) {
    const ring = clean(piece);
    if (ring.length < 3) continue;
    ring.forEach((from, i) => {
      const to = ring[(i + 1) % ring.length]!;
      const back = `${key(to)}>${key(from)}`;
      if (edges.has(back)) edges.delete(back);
      else edges.set(`${key(from)}>${key(to)}`, { from, to });
    });
  }
  const leaving = new Map<string, { from: Point2; to: Point2 }[]>();
  for (const edge of edges.values())
    leaving.set(key(edge.from), [...(leaving.get(key(edge.from)) ?? []), edge]);
  const rings: Point2[][] = [];
  while (leaving.size) {
    const start = leaving.keys().next().value!;
    const ring: Point2[] = [];
    let at = start;
    for (let guard = 0; guard <= edges.size; guard++) {
      const options = leaving.get(at);
      if (!options?.length) return null;
      const edge = options.pop()!;
      if (!options.length) leaving.delete(at);
      ring.push(edge.from);
      at = key(edge.to);
      if (at === start) break;
    }
    if (at !== start) return null;
    let signed = 0;
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length]!;
      signed += p.x * q.y - q.x * p.y;
    });
    // A clockwise ring is a hole.
    if (signed < 0) return null;
    if (signed / 2 > MIN_AREA) rings.push(clean(ring));
  }
  return rings;
}

/**
 * Lines for an area given as convex pieces: merged to rings where they close, else each; their
 * corners in the frame of the room.
 */
function pieceParts(pieces: readonly (readonly Point2[])[], frame: AreaFrame): AreaPart[] {
  const used = pieces.filter((piece) => ringArea(piece) > MIN_AREA);
  const lines = (mergePieces(used) ?? used.map((piece) => [...piece])).flatMap(outlineParts);
  return numbered(framed(frame, lines));
}

/** The frame of a room and its outline and lines in it. */
function laid(points: readonly Point2[]) {
  const frame = roomFrame(points);
  const outline = clean(points).map((p) => toFrame(frame, p));
  return {
    frame,
    outline: outline.length < 3 ? [] : outline,
    parts: framed(frame, outlineParts(points)),
  };
}

const sumOf = (parts: readonly AreaPart[]) => round4(parts.reduce((sum, p) => sum + p.area, 0));

/**
 * The area schedule of one room: its lines, the rounding correction and the deductions.
 *
 * - A living room loses what the height rule takes (WoFlV § 4 Nr. 1, 2): parts under 1 m in
 *   full (100 %), parts from 1 m to under 2 m by half (50 %). Parts without ceiling or roof count in full.
 * - Balconies, terraces and unheated closed rooms count at their share (§ 4 Nr. 3, 4): the
 *   deduction lists the lines again and takes the rest in percent.
 * - A room that is no living area (cellar, garage) is listed with its plan area, undeducted.
 * - Columns and stairs that do not count (§ 3 Abs. 3) and entered corrections come off, too.
 */
export function roomAreaSheet(
  room: Pick<Room, "points" | "floorBuildUp" | "livingArea">,
  sources: readonly CeilingSource[],
  blockers: readonly AreaBlocker[] = [],
): RoomAreaSheet {
  const use = areaUseOf(room.livingArea);
  const notes: string[] = [];
  const { frame, outline, parts } = laid(room.points);
  const corrections = room.livingArea?.corrections ?? [];
  let grossExact = roomArea(room);
  // An entered addition has no shape: it is listed as its area times one.
  for (const correction of corrections.filter((c) => c.area > 0)) {
    parts.push(part(correction.area, 1));
    grossExact += correction.area;
    notes.push(`Zuschlag ohne Maße, als Fläche × 1 geführt: ${correction.note}`);
  }
  const gross = round4(grossExact);
  const sum = sumOf(parts);
  const deductions: AreaDeduction[] = [];
  const add = (
    kind: AreaDeductionKind,
    label: string,
    rule: string,
    lines: AreaPart[],
    percent: number,
  ) => {
    if (!lines.length) return;
    const total = sumOf(lines);
    deductions.push({
      letter: deductionLetter(deductions.length),
      kind,
      area: total,
      label,
      rule,
      parts: numbered(lines),
      percent,
      sum: round4((total * percent) / 100),
    });
  };
  const inside = (blocker: AreaBlocker) => {
    const pieces = overlapPieces(room.points, blocker.points);
    const area = pieces.reduce((total, piece) => total + ringArea(piece), 0);
    return blocker.minArea !== undefined && area <= blocker.minArea ? [] : pieces;
  };
  const taken = corrections.filter((c) => c.area < 0);
  const takenLines = () => {
    for (const correction of taken)
      notes.push(`Abzug ohne Maße, als Fläche × 1 geführt: ${correction.note}`);
    return taken.map((c) => part(-c.area, 1));
  };

  if (use === "living") {
    const field = roomHeightField(room.points, sources, {
      floor: room.floorBuildUp ?? 0,
      upper: "underside",
      levels: [1, 2],
    });
    const [low, half, full] = field.zones;
    add("height_below_1", "Lichte Höhe unter 1 m", "§ 4", pieceParts(low!.pieces, frame), 100);
    add(
      "height_1_2",
      "Lichte Höhe 1 m bis unter 2 m",
      "§ 4 Nr. 2",
      pieceParts(half!.pieces, frame),
      50,
    );
    if (field.openArea > MIN_AREA)
      notes.push("Ein Teil hat keine Decke oder kein Dach darüber und zählt deshalb voll.");
    // What does not count stands on floor that counts in full, by half, or not at all.
    const counted = [...full!.pieces, ...field.openPieces];
    for (const blocker of blockers) {
      const pieces = inside(blocker);
      if (!pieces.length) continue;
      const on = (zone: readonly (readonly Point2[])[]) =>
        pieces.flatMap((piece) => zone.flatMap((other) => overlapPieces(piece, other)));
      const kind = blocker.kind ?? "other";
      add(kind, blocker.label, blocker.rule, pieceParts(on(counted), frame), 100);
      add(kind, blocker.label, blocker.rule, pieceParts(on(half!.pieces), frame), 50);
    }
    add("correction", "Abzug nach Eingabe", "Eingabe", takenLines(), 100);
  } else if (use !== "none") {
    const share = use === "unheated" ? 0.5 : (room.livingArea?.outdoorShare ?? OUTDOOR_SHARE);
    const off = Math.round((1 - share) * 10000) / 100;
    add(
      "room_share",
      use === "unheated"
        ? "Unbeheizter geschlossener Raum"
        : "Balkon, Loggia, Dachgarten, Terrasse",
      use === "unheated" ? "§ 4 Nr. 3" : "§ 4 Nr. 4",
      parts.map((p) => ({ ...p })),
      off,
    );
    // Columns, stairs and entered deductions take the share the room itself counts with.
    const counts = Math.round(share * 10000) / 100;
    for (const blocker of blockers)
      add(
        blocker.kind ?? "other",
        blocker.label,
        blocker.rule,
        pieceParts(inside(blocker), frame),
        counts,
      );
    add("correction", "Abzug nach Eingabe", "Eingabe", takenLines(), counts);
  } else if (taken.length || blockers.length)
    notes.push(
      "Keine Wohnfläche: Der Raum steht mit seiner Grundfläche in der Liste, ohne Abzüge.",
    );

  const area = round4(gross - deductions.reduce((total, d) => total + d.sum, 0));
  if (area < 0) notes.push("Die Abzüge sind größer als der Raum; die Fläche bleibt bei 0.");
  return {
    gross,
    parts: numbered(parts),
    sum,
    correction: round4(gross - sum),
    deductions,
    area: Math.max(0, area),
    notes,
    frame,
    outline,
  };
}

/** A hatch marked „Abziehen von Raumfläche“ with its share in percent (R6). */
export type DeductionHatch = {
  points: readonly Point2[];
  percent: number;
  /** What it takes off (WS3); absent = „other“ named „Schraffurabzug“. */
  kind?: HatchDeductionKind | undefined;
  label?: string | undefined;
};

/**
 * The simplified schedule of one room (docs/RAUMLISTE.md, R6): its plan area, and off it what
 * marked hatches cover, each at its share. No heights, no kind of room, no columns or stairs.
 * Where marked hatches lie over each other the higher share alone counts, so no spot loses
 * more than its area.
 */
export function roomSimpleSheet(
  room: Pick<Room, "points">,
  hatches: readonly DeductionHatch[],
): RoomAreaSheet {
  const { frame, outline, parts } = laid(room.points);
  const gross = round4(roomArea(room));
  const sum = sumOf(parts);
  const deductions: AreaDeduction[] = [];
  const covered: Point2[][] = [];
  // The highest share first; a lower one keeps only what no higher one covers.
  for (const hatch of [...hatches].sort((a, b) => b.percent - a.percent)) {
    const pieces = overlapPieces(room.points, hatch.points);
    if (!pieces.length) continue;
    const lines = pieceParts(subtractPieces(pieces, covered), frame);
    covered.push(...pieces);
    if (!lines.length) continue;
    const total = sumOf(lines);
    deductions.push({
      letter: deductionLetter(deductions.length),
      kind: hatch.kind ?? "other",
      area: total,
      label: hatchDeductionLabel(hatch),
      rule: "gekennzeichnet",
      parts: lines,
      percent: hatch.percent,
      sum: round4((total * hatch.percent) / 100),
    });
  }
  const area = round4(gross - deductions.reduce((total, d) => total + d.sum, 0));
  return {
    gross,
    parts,
    sum,
    correction: round4(gross - sum),
    deductions,
    area: Math.max(0, area),
    notes: [],
    frame,
    outline,
  };
}
