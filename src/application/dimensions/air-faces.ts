import type { AutoDimensionSide } from "../../domain/elements/dimension/model.ts";

/**
 * Which wall faces border air (docs/AUTO_BEMASSUNG.md, Kubatur): the plan of a storey is cut
 * into cells along every wall face; cells without a wall are flooded from outside the building.
 * What the flood reaches is the open air around the building, recesses included. An enclosed
 * area is a courtyard when all its walls are declared outer walls and none of them borders the
 * open air – so the only room of a one-room house stays a room. Pure geometry on axis-parallel
 * wall boxes; no model access.
 */

export type WallRect = {
  wallId: string;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** Declared as an outer wall (layer Außenwand). */
  exterior: boolean;
};

export type AirFace = {
  wallId: string;
  /** The side of the building the face looks to. */
  facing: AutoDimensionSide;
  /** Extent along the face: x for faces looking down or up, y for faces looking left or right. */
  from: number;
  to: number;
  /** Position of the face: y for faces looking down or up, x for the others. */
  at: number;
  air: "outside" | "court";
};

export type AirFaces = {
  faces: AirFace[];
  /** Faces to enclosed areas that are no courtyard (rooms): what the user may take in. */
  inside: Omit<AirFace, "air">[];
  /** Enclosed areas recognised as courtyards. */
  courts: number;
  /** Enclosed areas none of whose walls borders the open air: possible courtyards. */
  enclosedInside: number;
  /** Walls with a face to the open air. */
  outline: Set<string>;
  /** The storey has too many distinct wall positions for the analysis; nothing was found. */
  tooLarge: boolean;
};

/** Gaps narrower than this between walls are closed for the flood (5 cm): walls that do not
 * quite meet do not let the outside into the building. */
const GAP = 0.05;
/** Enclosed areas smaller than this are slivers between walls, never courtyards (1 m²). */
const MIN_COURT_AREA = 1;
/** Cells beyond this are not analysed (about 4 million). */
const MAX_CELLS = 4_000_000;
const SAME = 1e-6;

function cuts(values: number[]): number[] {
  const sorted = values.sort((a, b) => a - b);
  const result: number[] = [];
  for (const v of sorted) if (!result.length || v - result.at(-1)! > SAME) result.push(v);
  return result;
}

/** Index of the cut at `value` (the cuts contain every rect edge). */
function indexOf(list: readonly number[], value: number): number {
  let lo = 0,
    hi = list.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid]! < value - SAME) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

const WALL = -1;
const BLOCKED = -2;
const OPEN = -3;
const OUTSIDE = 0;

/**
 * The faces of the walls that border air. `declared`: the storey uses outer and inner wall
 * layers, so the declaration can tell courtyards from rooms; without it no courtyard is found.
 */
export function airFaces(rects: readonly WallRect[], declared: boolean): AirFaces {
  const none: AirFaces = {
    faces: [],
    inside: [],
    courts: 0,
    enclosedInside: 0,
    outline: new Set(),
    tooLarge: false,
  };
  if (!rects.length) return none;
  // One cell of air around everything, so the flood starts outside.
  const xs = cuts(rects.flatMap((r) => [r.x0, r.x1]));
  const ys = cuts(rects.flatMap((r) => [r.y0, r.y1]));
  xs.unshift(xs[0]! - 1);
  xs.push(xs.at(-1)! + 1);
  ys.unshift(ys[0]! - 1);
  ys.push(ys.at(-1)! + 1);
  const nx = xs.length - 1,
    ny = ys.length - 1;
  if (nx * ny > MAX_CELLS) return { ...none, tooLarge: true };
  const cell = new Int32Array(nx * ny).fill(OPEN);
  const spans = rects.map((r) => ({
    i0: indexOf(xs, r.x0),
    i1: indexOf(xs, r.x1),
    j0: indexOf(ys, r.y0),
    j1: indexOf(ys, r.y1),
  }));
  for (const s of spans)
    for (let j = s.j0; j < s.j1; j++) cell.fill(WALL, j * nx + s.i0, j * nx + s.i1);
  // Slits between walls that almost meet are no way in: a thin cell with a wall on both
  // sides. Thin cells in the open (cut by a wall face far away) stay open.
  const wallAt = (i: number, j: number) =>
    i >= 0 && i < nx && j >= 0 && j < ny && cell[j * nx + i] === WALL;
  const slits: number[] = [];
  for (let j = 0; j < ny; j++) {
    const low = ys[j + 1]! - ys[j]! < GAP;
    for (let i = 0; i < nx; i++) {
      if (cell[j * nx + i] !== OPEN) continue;
      const narrow = xs[i + 1]! - xs[i]! < GAP;
      if (
        (low && wallAt(i, j - 1) && wallAt(i, j + 1)) ||
        (narrow && wallAt(i - 1, j) && wallAt(i + 1, j))
      )
        slits.push(j * nx + i);
    }
  }
  for (const c of slits) cell[c] = BLOCKED;
  // Flood: region 0 is the open air, every further region an enclosed area.
  const areas: number[] = [];
  const stack: number[] = [];
  const flood = (start: number, region: number) => {
    let area = 0;
    const visit = (c: number) => {
      if (cell[c] !== OPEN) return;
      cell[c] = region;
      stack.push(c);
    };
    visit(start);
    while (stack.length) {
      const c = stack.pop()!;
      const i = c % nx,
        j = (c - i) / nx;
      area += (xs[i + 1]! - xs[i]!) * (ys[j + 1]! - ys[j]!);
      if (i > 0) visit(c - 1);
      if (i < nx - 1) visit(c + 1);
      if (j > 0) visit(c - nx);
      if (j < ny - 1) visit(c + nx);
    }
    areas[region] = area;
  };
  flood(0, OUTSIDE);
  for (let c = 0; c < cell.length; c++) if (cell[c] === OPEN) flood(c, areas.length);

  // Every face of every wall, piece by piece: which region lies in front of it.
  type Piece = {
    rect: number;
    facing: AutoDimensionSide;
    from: number;
    to: number;
    at: number;
    region: number;
  };
  const pieces: Piece[] = [];
  const add = (
    rect: number,
    facing: AutoDimensionSide,
    from: number,
    to: number,
    at: number,
    region: number,
  ) => {
    if (region < 0) return;
    const last = pieces.at(-1);
    if (
      last &&
      last.rect === rect &&
      last.facing === facing &&
      last.region === region &&
      Math.abs(last.to - from) <= SAME
    )
      last.to = to;
    else pieces.push({ rect, facing, from, to, at, region });
  };
  rects.forEach((r, index) => {
    const s = spans[index]!;
    for (let i = s.i0; i < s.i1; i++) {
      add(index, "bottom", xs[i]!, xs[i + 1]!, r.y0, cell[(s.j0 - 1) * nx + i]!);
    }
    for (let i = s.i0; i < s.i1; i++) {
      add(index, "top", xs[i]!, xs[i + 1]!, r.y1, cell[s.j1 * nx + i]!);
    }
    for (let j = s.j0; j < s.j1; j++) {
      add(index, "left", ys[j]!, ys[j + 1]!, r.x0, cell[j * nx + s.i0 - 1]!);
    }
    for (let j = s.j0; j < s.j1; j++) {
      add(index, "right", ys[j]!, ys[j + 1]!, r.x1, cell[j * nx + s.i1]!);
    }
  });

  const outside = new Set<number>();
  const wallsOf = new Map<number, Set<number>>();
  for (const p of pieces) {
    if (p.region === OUTSIDE) outside.add(p.rect);
    else {
      let set = wallsOf.get(p.region);
      if (!set) wallsOf.set(p.region, (set = new Set()));
      set.add(p.rect);
    }
  }
  const courts = new Set<number>();
  let enclosedInside = 0;
  for (const [region, walls] of wallsOf) {
    if (areas[region]! < MIN_COURT_AREA) continue;
    const inside = [...walls].every((w) => !outside.has(w));
    if (!inside) continue;
    enclosedInside++;
    if (declared && [...walls].every((w) => rects[w]!.exterior)) courts.add(region);
  }
  return {
    faces: pieces
      .filter((p) => p.region === OUTSIDE || courts.has(p.region))
      .map((p) => ({
        wallId: rects[p.rect]!.wallId,
        facing: p.facing,
        from: p.from,
        to: p.to,
        at: p.at,
        air: p.region === OUTSIDE ? ("outside" as const) : ("court" as const),
      })),
    inside: pieces
      .filter((p) => p.region !== OUTSIDE && !courts.has(p.region))
      .map((p) => ({
        wallId: rects[p.rect]!.wallId,
        facing: p.facing,
        from: p.from,
        to: p.to,
        at: p.at,
      })),
    courts: courts.size,
    enclosedInside,
    outline: new Set([...outside].map((w) => rects[w]!.wallId)),
    tooLarge: false,
  };
}
