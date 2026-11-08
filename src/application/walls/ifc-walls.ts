import { validateLike } from "../../domain/project/owned-snapshot.ts";
import type { Project } from "../../domain/project/schema.ts";
import { insertStorey, resolveStoreyLevels } from "../../domain/storeys/heights.ts";
import { joinWallEnds, type Point2 } from "../../geometry/solids/mesh-wall.ts";

/**
 * Walls of an IFC file as the project's own walls (docs/IFC_IMPORT.md, K0+K1): each IFC storey
 * onto a storey of the project (the same height, or a new storey below or above), each straight
 * wall onto its storey, ends joined into corners and T-junctions as drawn walls are. One
 * validated step. The walls come already read from the file (src/geometry/solids/mesh-wall.ts)
 * in model coordinates; heights are absolute (ground storey floor = 0).
 */

export type ImportedWall = {
  /** Index into the IFC storeys; null when the element names none. */
  storey: number | null;
  start: Point2;
  end: Point2;
  thickness: number;
  bottom: number;
  top: number;
};
export type IfcWallInput = {
  storeys: { name: string; elevation: number }[];
  walls: ImportedWall[];
};
export type IfcWallReport = {
  walls: number;
  /** Names of storeys added below or above. */
  addedStoreys: string[];
  /** IFC storeys that fitted no level and went onto the storey below them. */
  approximated: string[];
  corners: number;
  tJunctions: number;
  /** Walls left out: too short or too low. */
  skipped: number;
  /** Corners and T-junctions left out because the project refused them. */
  dropped: number;
};

/** Same level within this (metres). */
const LEVEL = 0.05;
/** Shortest wall taken (metres). */
const MIN_LENGTH = 0.05;
/** Over this many connections a refused set is not tried one by one (each try checks all). */
const MAX_ONE_BY_ONE = 400;
const round = (v: number) => Math.round(v * 1e6) / 1e6;
const key = (p: Point2) => `${p.x},${p.y}`;

type Storey = Project["storeys"][number];

function emptyStorey(id: string, name: string, height: number): Storey {
  return {
    id,
    name,
    height,
    walls: [],
    windows: [],
    lines: [],
    hatches: [],
    references: [],
    wallJoins: [],
    wallTJunctions: [],
  } as unknown as Storey;
}

/** The project's storeys with the IFC storeys mapped onto them, missing ones added (K0). */
export function mapIfcStoreys(
  project: Project,
  ifc: { name: string; elevation: number }[],
  newId: (i: number) => string,
) {
  let storeys = [...project.storeys];
  const ground = project.groundStoreyId;
  const levels = () =>
    resolveStoreyLevels(storeys, ground).map((l, i) => ({ id: storeys[i]!.id, e: l.elevation }));
  const target: string[] = new Array(ifc.length);
  const added: string[] = [],
    approximated: string[] = [];
  const order = ifc.map((s, i) => ({ ...s, i })).sort((a, b) => a.elevation - b.elevation);
  const uniqueName = (name: string) => {
    const base = name.trim().slice(0, 100) || "Geschoss";
    let candidate = base,
      n = 2;
    while (storeys.some((s) => s.name === candidate)) candidate = `${base} (${n++})`;
    return candidate;
  };
  for (const [k, s] of order.entries()) {
    const known = levels().filter((l): l is { id: string; e: number } => l.e !== null);
    const same = known.find((l) => Math.abs(l.e - s.elevation) < LEVEL);
    if (same) {
      target[s.i] = same.id;
      continue;
    }
    const lowest = known[0]!,
      highest = known.at(-1)!;
    const id = newId(s.i);
    if (s.elevation < lowest.e) {
      storeys = [
        ...insertStorey(
          storeys,
          ground,
          lowest.id,
          "below",
          emptyStorey(id, uniqueName(s.name), lowest.e - s.elevation),
        ),
      ];
      target[s.i] = id;
      added.push(storeys.find((x) => x.id === id)!.name);
      continue;
    }
    const top = storeys.find((x) => x.id === highest.id)!;
    if (
      s.elevation > highest.e &&
      (top.height === null || Math.abs(highest.e + top.height - s.elevation) < LEVEL)
    ) {
      // The top storey reaches up to the new one; the new one as high as the next IFC storey
      // above it, or as the storey below.
      const above = order[k + 1];
      const height = above
        ? above.elevation - s.elevation
        : (top.height ?? s.elevation - highest.e);
      storeys = storeys.map((x) =>
        x.id === top.id ? { ...x, height: s.elevation - highest.e } : x,
      );
      storeys = [
        ...insertStorey(
          storeys,
          ground,
          top.id,
          "above",
          emptyStorey(id, uniqueName(s.name), height),
        ),
      ];
      target[s.i] = id;
      added.push(storeys.find((x) => x.id === id)!.name);
      continue;
    }
    // Between two storeys, or above with another gap: onto the storey below it.
    target[s.i] = [...known].reverse().find((l) => l.e <= s.elevation)?.id ?? lowest.id;
    approximated.push(s.name);
  }
  return { storeys, target, added, approximated };
}

/** Corners at ends that meet exactly in twos, T-junctions at ends on another wall's axis. */
function connections(walls: { id: string; start: Point2; end: Point2 }[]) {
  const ends = new Map<string, { wallId: string; endpoint: 0 | 1 }[]>();
  for (const w of walls)
    for (const [endpoint, p] of [
      [0, w.start],
      [1, w.end],
    ] as const) {
      const list = ends.get(key(p)) ?? [];
      list.push({ wallId: w.id, endpoint });
      ends.set(key(p), list);
    }
  const joins: {
    first: { wallId: string; endpoint: 0 | 1 };
    second: { wallId: string; endpoint: 0 | 1 };
  }[] = [];
  const tJunctions: { hostWallId: string; incoming: { wallId: string; endpoint: 0 | 1 } }[] = [];
  for (const [point, list] of ends) {
    if (list.length === 2 && list[0]!.wallId !== list[1]!.wallId) {
      joins.push({ first: list[0]!, second: list[1]! });
      continue;
    }
    if (list.length !== 1) continue;
    const [x, y] = point.split(",").map(Number) as [number, number];
    const end = list[0]!;
    const self = walls.find((w) => w.id === end.wallId)!;
    const hosts = walls.filter((w) => {
      if (w.id === end.wallId) return false;
      const dx = w.end.x - w.start.x,
        dy = w.end.y - w.start.y;
      const length = Math.hypot(dx, dy);
      const along = ((x - w.start.x) * dx + (y - w.start.y) * dy) / length;
      const off = Math.abs((x - w.start.x) * dy - (y - w.start.y) * dx) / length;
      const sx = self.end.x - self.start.x,
        sy = self.end.y - self.start.y;
      const parallel = Math.abs(sx * dy - sy * dx) < 0.087 * Math.hypot(sx, sy) * length;
      return off < 1e-5 && along > 0.01 && along < length - 0.01 && !parallel;
    });
    if (hosts.length === 1) tJunctions.push({ hostWallId: hosts[0]!.id, incoming: end });
  }
  return { joins, tJunctions };
}

/** Adds the IFC walls (K0+K1); `prefix` makes their ids. */
export function importIfcWalls(
  project: Project,
  input: IfcWallInput,
  prefix: string,
): { project: Project; report: IfcWallReport } {
  const mapped = mapIfcStoreys(project, input.storeys, (i) => `${prefix}-s${i}`);
  const levels = new Map(
    resolveStoreyLevels(mapped.storeys, project.groundStoreyId).map((l, i) => [
      mapped.storeys[i]!.id,
      l.elevation,
    ]),
  );
  const known = mapped.storeys.filter((s) => levels.get(s.id) !== null);
  const storeyFor = (w: ImportedWall) => {
    if (w.storey !== null && mapped.target[w.storey]) return mapped.target[w.storey]!;
    // No storey in the file: the highest storey whose floor lies at or below the wall foot.
    return (
      [...known].reverse().find((s) => levels.get(s.id)! <= w.bottom + 0.3)?.id ?? known[0]!.id
    );
  };
  let skipped = 0,
    n = 0;
  const byStorey = new Map<string, (ImportedWall & { id: string })[]>();
  for (const w of input.walls) {
    if (
      Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y) < MIN_LENGTH ||
      w.top - w.bottom < 0.01
    ) {
      skipped++;
      continue;
    }
    const id = storeyFor(w);
    const list = byStorey.get(id) ?? [];
    list.push({ ...w, id: `${prefix}-w${n++}` });
    byStorey.set(id, list);
  }
  const layerId = project.defaultLayerIds.wall;
  const plans = new Map<
    string,
    { walls: Storey["walls"]; joins: ReturnType<typeof connections> }
  >();
  for (const [storeyId, list] of byStorey) {
    const elevation = levels.get(storeyId)!;
    const joined = joinWallEnds(list).map((w) => ({
      ...w,
      start: { x: round(w.start.x), y: round(w.start.y) },
      end: { x: round(w.end.x), y: round(w.end.y) },
    }));
    // Joining can shrink a wall to nothing; such a wall is left out.
    const kept = joined.filter(
      (w) => Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y) >= MIN_LENGTH,
    );
    skipped += joined.length - kept.length;
    plans.set(storeyId, {
      walls: kept.map(
        (w) =>
          ({
            id: w.id,
            start: w.start,
            end: w.end,
            thickness: round(w.thickness),
            height: round(w.top - w.bottom),
            baseOffset: round(w.bottom - elevation),
            bodyOffset: 0,
            layerId,
          }) as unknown as Storey["walls"][number],
      ),
      joins: connections(kept),
    });
  }
  type Join = ReturnType<typeof connections>["joins"][number] & { storeyId: string };
  type TJ = ReturnType<typeof connections>["tJunctions"][number] & { storeyId: string };
  const allJoins: Join[] = [...plans].flatMap(([storeyId, p]) =>
    p.joins.joins.map((j) => ({ ...j, storeyId })),
  );
  const allT: TJ[] = [...plans].flatMap(([storeyId, p]) =>
    p.joins.tJunctions.map((t) => ({ ...t, storeyId })),
  );
  const build = (joins: readonly Join[], ts: readonly TJ[]) =>
    validateLike(project, {
      ...project,
      storeys: mapped.storeys.map((s) => {
        const plan = plans.get(s.id);
        if (!plan) return s;
        return {
          ...s,
          walls: [...s.walls, ...plan.walls],
          wallJoins: [
            ...s.wallJoins,
            ...joins
              .filter((j) => j.storeyId === s.id)
              .map(({ first, second }) => ({ first, second })),
          ],
          wallTJunctions: [
            ...s.wallTJunctions,
            ...ts
              .filter((t) => t.storeyId === s.id)
              .map(({ hostWallId, incoming }) => ({ hostWallId, incoming })),
          ],
        };
      }),
    });
  const tries = (f: () => Project) => {
    try {
      return f();
    } catch {
      return null;
    }
  };
  /** Keeps each connection the project accepts, one at a time (only when all at once fail). */
  const greedy = <T>(list: readonly T[], test: (kept: T[]) => Project | null) => {
    const kept: T[] = [];
    let last: Project | null = null;
    if (list.length > MAX_ONE_BY_ONE) return { kept, last };
    for (const item of list) {
      const next = test([...kept, item]);
      if (next) {
        kept.push(item);
        last = next;
      }
    }
    return { kept, last };
  };
  let next = tries(() => build(allJoins, allT));
  let joins = allJoins,
    ts = allT;
  if (!next) {
    const corners = tries(() => build(allJoins, []));
    joins = corners ? allJoins : greedy(allJoins, (k) => tries(() => build(k, []))).kept;
    const tPicked = greedy(allT, (k) => tries(() => build(joins, k)));
    ts = tPicked.kept;
    next = tPicked.last ?? build(joins, []);
  }
  const dropped = allJoins.length - joins.length + (allT.length - ts.length);
  return {
    project: next,
    report: {
      walls: [...plans.values()].reduce((s, p) => s + p.walls.length, 0),
      addedStoreys: mapped.added,
      approximated: mapped.approximated,
      corners: joins.length,
      tJunctions: ts.length,
      skipped,
      dropped,
    },
  };
}
