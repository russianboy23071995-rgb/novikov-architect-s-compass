import type { Point2 } from "../../geometry/primitives/point.ts";
import type { Project } from "../../domain/project/schema.ts";
import { maxOf, minOf } from "../../geometry/primitives/extent.ts";
import { quarterDeviation } from "../snapping/right-angle.ts";
import { roomFrame, toFrame, type AreaFrame } from "./area-sheet.ts";

/**
 * Almost right angles in room outlines (docs/WOFLV_SCHNITTSTELLE.md, W2/W3): a wall drawn at
 * 89,99° instead of 90° leaves slivers of triangles as parts of the area schedule and offsets of
 * millimetres in the sketch of the WoFlV program. Here they are found (W2), straightened in the
 * model on request (W2), and squared in the exported outline (W3). Pure, in model metres.
 */

/** Deviations up to this from a quarter turn count as „almost right“ (W2). */
export const NEAR_RIGHT_MAX_DEG = 0.5;
/** Below this a deviation is drawing noise of the computer, not of the hand. */
const NOISE_DEG = 1e-4;
/** W3: a deviation up to this is always squared in the file. */
export const SQUARE_DEG = 0.1;
/** W3: a sliver below this area that only an almost right angle makes is squared, too. */
export const SLIVER_AREA = 0.05;
/** W3: squared measures on half centimetres. */
export const SQUARE_STEP = 0.005;

const DEG = Math.PI / 180;

export type NearRightEdge = {
  /** The edge from point `edge` to the next point of the outline. */
  edge: number;
  /** Signed deviation of the edge from the axis of the frame, degrees. */
  deviationDeg: number;
  /** The angle to the neighbouring wall, near 90° (or 180°): „89,98°“. */
  angleDeg: number;
  /** How far the end of the edge lies off the axis, metres. */
  offset: number;
  /** oben, unten, links or rechts in the frame of the room. */
  side: "oben" | "unten" | "links" | "rechts";
  length: number;
};

const angleOf = (a: Point2, b: Point2) => Math.atan2(b.y - a.y, b.x - a.x);
const at = <T>(list: readonly T[], i: number) =>
  list[((i % list.length) + list.length) % list.length]!;

/** The angle at `corner` between the walls to `a` and to `b`, 0° to 180°. */
function cornerAngle(corner: Point2, a: Point2, b: Point2): number {
  const u = { x: a.x - corner.x, y: a.y - corner.y },
    v = { x: b.x - corner.x, y: b.y - corner.y };
  return Math.abs(Math.atan2(u.x * v.y - u.y * v.x, u.x * v.x + u.y * v.y));
}

/** The edges of an outline that run almost, but not exactly, along the frame of the room. */
export function nearRightEdges(
  points: readonly Point2[],
  maxDeg: number = NEAR_RIGHT_MAX_DEG,
): NearRightEdge[] {
  if (points.length < 3) return [];
  const frame = roomFrame(points);
  const local = points.map((p) => toFrame(frame, p));
  const xs = local.map((p) => p.x),
    ys = local.map((p) => p.y);
  const centre = {
    x: (minOf(xs) + maxOf(xs)) / 2,
    y: (minOf(ys) + maxOf(ys)) / 2,
  };
  const found: NearRightEdge[] = [];
  local.forEach((a, i) => {
    const b = at(local, i + 1);
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length < 1e-6) return;
    const direction = angleOf(a, b);
    const deviation = quarterDeviation(direction);
    const abs = Math.abs(deviation) / DEG;
    if (abs <= NOISE_DEG || abs > maxDeg) return;
    // The corner with the straighter neighbour tells the angle the hand meant.
    const previous = at(local, i - 1),
      next = at(local, i + 2);
    const angle =
      Math.abs(quarterDeviation(angleOf(previous, a))) <=
      Math.abs(quarterDeviation(angleOf(b, next)))
        ? cornerAngle(a, previous, b)
        : cornerAngle(b, a, next);
    const horizontal = Math.abs(Math.sin(direction)) < Math.SQRT1_2;
    const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    found.push({
      edge: i,
      deviationDeg: deviation / DEG,
      angleDeg: angle / DEG,
      offset: length * Math.abs(Math.sin(deviation)),
      side: horizontal
        ? middle.y >= centre.y
          ? "oben"
          : "unten"
        : middle.x >= centre.x
          ? "rechts"
          : "links",
      length,
    });
  });
  return found;
}

/** „89,98°“: two decimals, German; more where two would read as a right angle (89,996°). */
export function angleText(deg: number): string {
  const digits = [2, 3, 4].find((d) => Math.abs(deg - 90) * 10 ** d >= 1) ?? 4;
  return `${deg.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: digits })}°`;
}

/** „Wand oben 89,98° (Versatz 6 mm)“. */
export function nearRightText(edge: NearRightEdge): string {
  const mm = Math.max(1, Math.round(edge.offset * 1000));
  return `Wand ${edge.side} ${angleText(edge.angleDeg)} (Versatz ${mm} mm)`;
}

const cross = (a: Point2, b: Point2) => a.x * b.y - a.y * b.x;

/**
 * The outline with edge `edge` lying exactly along the frame (W2, „Begradigen“): its end point
 * slides along the following wall, so that wall keeps its direction; where that wall runs along
 * the same axis, the start point slides along the wall before. Null when neither can.
 */
export function straightenEdge(points: readonly Point2[], edge: number): Point2[] | null {
  const n = points.length;
  if (n < 3) return null;
  const frame = roomFrame(points);
  const turn = frame.angleDeg * DEG;
  const a = at(points, edge),
    b = at(points, edge + 1);
  const direction = angleOf(a, b) - turn;
  const target = Math.round(direction / (Math.PI / 2)) * (Math.PI / 2) + turn;
  const d = { x: Math.cos(target), y: Math.sin(target) };
  // Point p moving along u from `from`, so that p − fixed is parallel to d.
  const slide = (fixed: Point2, from: Point2, toward: Point2): Point2 | null => {
    const u = { x: toward.x - from.x, y: toward.y - from.y };
    const denominator = cross(u, d);
    if (Math.abs(denominator) < 1e-9 * Math.hypot(u.x, u.y)) return null;
    const s = cross({ x: fixed.x - from.x, y: fixed.y - from.y }, d) / denominator;
    return { x: from.x + u.x * s, y: from.y + u.y * s };
  };
  const end = slide(a, b, at(points, edge + 2));
  const next = [...points];
  if (end) {
    next[(edge + 1) % n] = end;
    return next;
  }
  const start = slide(b, a, at(points, edge - 1));
  if (!start) return null;
  next[((edge % n) + n) % n] = start;
  return next;
}

/** Every almost right edge straightened, one after the other („Alle begradigen“). */
export function straightenAll(points: readonly Point2[]): Point2[] {
  let current = [...points];
  for (let guard = 0; guard < points.length * 2; guard++) {
    const first = nearRightEdges(current)[0];
    if (!first) break;
    const next = straightenEdge(current, first.edge);
    if (!next) break;
    current = next;
  }
  return current;
}

const fromFrame = (frame: AreaFrame, q: Point2): Point2 => {
  const by = frame.angleDeg * DEG;
  const x = q.x + frame.origin.x,
    y = q.y + frame.origin.y;
  return { x: x * Math.cos(by) - y * Math.sin(by), y: x * Math.sin(by) + y * Math.cos(by) };
};

/**
 * The outline for the WoFlV file with its almost right angles squared (W3): every edge off the
 * frame by at most `SQUARE_DEG`, or whose sliver is smaller than `SLIVER_AREA`, lies exactly
 * along the frame. Points joined by such edges share the mean of their coordinate, on half
 * centimetres; a part of four almost right corners thus becomes an exact rectangle whose sides
 * are the mean of its opposite sides. Other edges keep their direction as far as their ends
 * allow. `changed` false: the outline as it was.
 */
export function squaredOutline(points: readonly Point2[]): { points: Point2[]; changed: boolean } {
  const n = points.length;
  if (n < 3) return { points: [...points], changed: false };
  const frame = roomFrame(points);
  const local = points.map((p) => toFrame(frame, p));
  // Union of the points along x (vertical edges) and along y (horizontal edges).
  const groups = (axis: "x" | "y") => {
    const parent = local.map((_, i) => i);
    const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i]!)));
    const squared = new Set<number>();
    local.forEach((p, i) => {
      const q = at(local, i + 1);
      const direction = angleOf(p, q);
      const deviation = Math.abs(quarterDeviation(direction));
      const horizontal = Math.abs(Math.sin(direction)) < Math.SQRT1_2;
      if ((axis === "y") !== horizontal) return;
      const length = Math.hypot(q.x - p.x, q.y - p.y);
      const sliver = (length * length * Math.tan(deviation)) / 2;
      const exact = deviation / DEG <= NOISE_DEG;
      const square =
        !exact &&
        deviation / DEG <= NEAR_RIGHT_MAX_DEG &&
        (deviation / DEG <= SQUARE_DEG || sliver < SLIVER_AREA);
      if (!exact && !square) return;
      parent[find(i)] = find((i + 1) % n);
      if (square) squared.add(i);
    });
    const value = new Map<number, number>();
    const members = new Map<number, number[]>();
    local.forEach((_, i) => members.set(find(i), [...(members.get(find(i)) ?? []), i]));
    const touched = new Set([...squared].map((i) => find(i)));
    for (const [root, list] of members) {
      if (!touched.has(root)) continue;
      const mean = list.reduce((sum, i) => sum + local[i]![axis], 0) / list.length;
      value.set(root, Number((Math.round(mean / SQUARE_STEP) * SQUARE_STEP).toFixed(9)));
    }
    return (i: number) => value.get(find(i));
  };
  const xOf = groups("x"),
    yOf = groups("y");
  let changed = false;
  const squared = local.map((p, i) => {
    const x = xOf(i),
      y = yOf(i);
    if (x === undefined && y === undefined) return points[i]!;
    changed = true;
    return fromFrame(frame, { x: x ?? p.x, y: y ?? p.y });
  });
  return { points: changed ? squared : [...points], changed };
}

/** One almost right edge of a room of the project, for the list before the export (W2). */
export type NearRightFinding = {
  storeyId: string;
  roomId: string;
  /** „R-013 Kind“. */
  room: string;
  edge: NearRightEdge;
  text: string;
};

/** Every almost right edge of every room, floor by floor, rooms by number. */
export function nearRightFindings(project: Project): NearRightFinding[] {
  return project.storeys.flatMap((storey) =>
    [...(storey.rooms ?? [])]
      .sort((a, b) => a.number.localeCompare(b.number, "de", { numeric: true }))
      .flatMap((room) =>
        nearRightEdges(room.points).map((edge) => ({
          storeyId: storey.id,
          roomId: room.id,
          room: [room.number.trim(), room.name.trim()].filter(Boolean).join(" ") || "Raum",
          edge,
          text: nearRightText(edge),
        })),
      ),
  );
}

/**
 * The project with one edge of a room straightened (`edge`), or every almost right edge of the
 * room (`edge` null); the same project where nothing changes.
 */
export function straightenRoom(project: Project, roomId: string, edge: number | null): Project {
  let changed = false;
  const storeys = project.storeys.map((storey) => {
    const room = storey.rooms?.find((r) => r.id === roomId);
    if (!room) return storey;
    const points = edge === null ? straightenAll(room.points) : straightenEdge(room.points, edge);
    if (!points || points.every((p, i) => p === room.points[i])) return storey;
    changed = true;
    return {
      ...storey,
      rooms: storey.rooms!.map((r) => (r.id === roomId ? { ...r, points } : r)),
    };
  });
  return changed ? { ...project, storeys } : project;
}

/** Every room of the project straightened („Alle begradigen“). */
export function straightenProject(project: Project): Project {
  const ids = new Set(nearRightFindings(project).map((f) => f.roomId));
  return [...ids].reduce((next, id) => straightenRoom(next, id, null), project);
}
