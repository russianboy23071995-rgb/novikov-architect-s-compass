import { validateLike } from "../../domain/project/owned-snapshot.ts";
import type { Project } from "../../domain/project/schema.ts";
import {
  changeStoreyHeight,
  insertStorey,
  resolveStoreyLevels,
} from "../../domain/storeys/heights.ts";
import { allStoreyElements } from "../../domain/elements/registry.ts";
import { joinWallEnds, type Point2 } from "../../geometry/solids/mesh-wall.ts";
import {
  DOOR_INSERT_DEFAULTS,
  WINDOW_INSERT_DEFAULTS,
} from "../../domain/elements/window/insert.ts";
import { defaultDoorLayerId } from "../doors/actions.ts";
import { defaultSlabLayerId } from "../slabs/actions.ts";
import { standardLayerId } from "../../domain/layers/model.ts";
import { ifcMeshOf } from "../references/ifc-import.ts";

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
  /** `IsExternal` from the file, when stated (N2). */
  external?: boolean;
};
/** A window or door (K2): its wall as index into the walls, its centre and foot, sizes. */
export type ImportedOpening = {
  kind: "window" | "door";
  wall: number;
  centre: Point2;
  bottom: number;
  width: number;
  height: number;
  /** A door's leaf from the file (N1): hinges left or right seen along its local +y. */
  swing?: "left" | "right" | "double" | null;
  /** Plan directions of the door's local x and y axes (N1). */
  axes?: { x: Point2; y: Point2 } | null;
};
/** A flat slab (K3): outline, top and underside, absolute heights. */
export type ImportedSlab = {
  storey: number | null;
  outline: Point2[];
  top: number;
  bottom: number;
  /** Holes the file has, not taken over. */
  holes: number;
};
/** An element kept as a free element (K4): its coloured parts in model coordinates. */
export type ImportedFree = {
  storey: number | null;
  name: string;
  type: string;
  parts: { color: string; opacity: number; positions: Float32Array; indices: Uint32Array }[];
};
export type IfcWallInput = {
  storeys: { name: string; elevation: number }[];
  walls: ImportedWall[];
  openings?: ImportedOpening[];
  slabs?: ImportedSlab[];
  free?: ImportedFree[];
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
  windows: number;
  doors: number;
  /** Two-leaf doors, taken as one leaf (N1). */
  doubleDoors: number;
  /** Where Außen-/Innenwand came from (N2). */
  exteriorFrom: "Datei" | "Lage";
  slabs: number;
  /** Free elements (K4). */
  free: number;
  /** Windows, doors and slabs left out: no wall, no room in the wall, or refused. */
  skippedElements: number;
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

/**
 * Storey heights of the file for the project's own storeys (docs/GROSSE_MODELLE.md, S5): from
 * the storey on the file's level of the ground storey upward, each own storey gets the distance
 * to the next IFC storey, so the rest of the file's storeys are added above instead of being
 * put onto one storey. Null when nothing would change or no IFC storey lies on the ground
 * storey's level. Storeys below the ground storey keep their heights.
 */
export function ifcStoreyHeights(
  project: Project,
  ifc: { name: string; elevation: number }[],
): Project | null {
  const order = [...ifc].sort((a, b) => a.elevation - b.elevation);
  const levels = resolveStoreyLevels(project.storeys, project.groundStoreyId);
  const groundIndex = project.storeys.findIndex((s) => s.id === project.groundStoreyId);
  const groundLevel = levels[groundIndex]?.elevation ?? 0;
  const k = order.findIndex((s) => Math.abs(s.elevation - groundLevel) < LEVEL);
  if (k < 0) return null;
  let storeys: readonly Storey[] = project.storeys;
  for (let j = groundIndex; j < project.storeys.length; j++) {
    const below = order[k + j - groundIndex],
      above = order[k + j - groundIndex + 1];
    if (!below || !above) break;
    const height = round(above.elevation - below.elevation);
    if (height <= 0) break;
    const storey = storeys[j]!;
    if (storey.height !== null && Math.abs((storey.height ?? 0) - height) < 1e-9) continue;
    storeys = changeStoreyHeight(storeys, project.groundStoreyId, storey.id, height) as Storey[];
  }
  return storeys === project.storeys ? null : validateLike(project, { ...project, storeys });
}

/** Whether the storeys above the ground storey hold no elements, as in a new project: then the
 * file's storey heights are offered by default (S5). */
export function storeysAboveGroundEmpty(project: Project): boolean {
  const groundIndex = project.storeys.findIndex((s) => s.id === project.groundStoreyId);
  return project.storeys.slice(groundIndex + 1).every((s) => allStoreyElements(s).length === 0);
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
  const byStorey = new Map<string, (ImportedWall & { id: string; index: number })[]>();
  for (const [index, w] of input.walls.entries()) {
    if (
      Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y) < MIN_LENGTH ||
      w.top - w.bottom < 0.01
    ) {
      skipped++;
      continue;
    }
    const id = storeyFor(w);
    const list = byStorey.get(id) ?? [];
    list.push({ ...w, id: `${prefix}-w${n++}`, index });
    byStorey.set(id, list);
  }
  // Außen- or Innenwand (N2): from the file when its walls say both, else from where they lie.
  const flags = new Set(input.walls.map((w) => w.external).filter((f) => f !== undefined));
  const fromFile = flags.size === 2;
  const exteriorLayer =
    standardLayerId(project.layers, "exterior-wall") ?? project.defaultLayerIds.wall;
  const interiorLayer =
    standardLayerId(project.layers, "interior-wall") ?? project.defaultLayerIds.wall;
  const plans = new Map<
    string,
    { walls: Storey["walls"]; joins: ReturnType<typeof connections> }
  >();
  /** The own wall of each input wall, for its windows and doors. */
  const placed = new Map<
    number,
    { id: string; storeyId: string; start: Point2; end: Point2; foot: number; height: number }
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
    for (const w of kept)
      placed.set(w.index, {
        id: w.id,
        storeyId,
        start: w.start,
        end: w.end,
        foot: round(w.bottom),
        height: round(w.top - w.bottom),
      });
    const outer = fromFile ? null : outerWalls(kept);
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
            layerId: (fromFile ? w.external : outer!.has(w.id)) ? exteriorLayer : interiorLayer,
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
  const added = addOpeningsAndSlabs(next, input, prefix, placed, (storey) =>
    storey !== null && mapped.target[storey] ? mapped.target[storey]! : null,
  );
  return {
    project: added.project,
    report: {
      windows: added.windows,
      doors: added.doors,
      doubleDoors: added.doubleDoors,
      exteriorFrom: fromFile ? "Datei" : "Lage",
      slabs: added.slabs,
      free: added.free,
      skippedElements: added.skipped,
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

type Placed = {
  id: string;
  storeyId: string;
  start: Point2;
  end: Point2;
  foot: number;
  height: number;
};

/** Layer of imported free elements (docs/FREIES_BAUTEIL.md). */
const FREE_LAYER_ID = "layer-free-elements";
const FREE_LAYER_NAME = "Freie Bauteile";

/** Room kept between an opening and a wall end (metres). */
const END_GAP = 0.02;

/**
 * Windows and doors into their own walls (K2), flat slabs onto their storeys (K3), as a second
 * validated step; what the project refuses is left out one by one.
 */
function addOpeningsAndSlabs(
  project: Project,
  input: IfcWallInput,
  prefix: string,
  placed: ReadonlyMap<number, Placed>,
  mappedStorey: (storey: number | null) => string | null,
) {
  const levels = new Map(
    resolveStoreyLevels(project.storeys, project.groundStoreyId).map((l, i) => [
      project.storeys[i]!.id,
      l.elevation,
    ]),
  );
  type Item =
    | { storeyId: string; kind: "window"; value: Storey["windows"][number] }
    | { storeyId: string; kind: "door"; value: NonNullable<Storey["doors"]>[number] }
    | { storeyId: string; kind: "slab"; value: NonNullable<Storey["slabs"]>[number] }
    | { storeyId: string; kind: "free"; value: NonNullable<Storey["freeElements"]>[number] };
  const items: Item[] = [];
  let skipped = 0,
    n = 0;
  const doorLayer = (input.openings ?? []).some((o) => o.kind === "door")
    ? defaultDoorLayerId(project)
    : "";
  for (const o of input.openings ?? []) {
    const wall = placed.get(o.wall);
    if (!wall) {
      skipped++;
      continue;
    }
    const dx = wall.end.x - wall.start.x,
      dy = wall.end.y - wall.start.y;
    const length = Math.hypot(dx, dy);
    const width = round(Math.min(o.width, length - 2 * END_GAP));
    const elevation = levels.get(wall.storeyId) ?? 0;
    if (width < 0.1) {
      skipped++;
      continue;
    }
    const along = ((o.centre.x - wall.start.x) * dx + (o.centre.y - wall.start.y) * dy) / length;
    const t = Math.min(length - width / 2 - END_GAP, Math.max(width / 2 + END_GAP, along));
    const position = round(t / length);
    const id = `${prefix}-o${n++}`;
    if (o.kind === "window") {
      const sill = round(Math.max(0, o.bottom - wall.foot));
      const height = round(Math.min(o.height, wall.height - sill - END_GAP));
      if (height < 0.1) {
        skipped++;
        continue;
      }
      items.push({
        storeyId: wall.storeyId,
        kind: "window",
        value: {
          id,
          wallId: wall.id,
          layerId: project.defaultLayerIds.window,
          width,
          height,
          sillHeight: sill,
          position,
          insert: WINDOW_INSERT_DEFAULTS,
        } as Storey["windows"][number],
      });
    } else {
      const bottom = Math.max(o.bottom, wall.foot);
      const height = round(Math.min(o.height, wall.foot + wall.height - bottom - END_GAP));
      if (height < 0.1) {
        skipped++;
        continue;
      }
      items.push({
        storeyId: wall.storeyId,
        kind: "door",
        value: {
          id,
          wallId: wall.id,
          layerId: doorLayer,
          width,
          height,
          position,
          zOffset: round(bottom - elevation),
          ...doorLeaf(o, dx / length, dy / length),
          insert: DOOR_INSERT_DEFAULTS,
        } as NonNullable<Storey["doors"]>[number],
      });
    }
  }
  const slabLayer = input.slabs?.length ? defaultSlabLayerId(project) : "";
  const known = project.storeys.filter((s) => levels.get(s.id) !== null);
  for (const s of input.slabs ?? []) {
    // A slab is the floor of the storey its top lies at; else of its storey in the file.
    const near = known
      .map((x) => ({ id: x.id, d: Math.abs(levels.get(x.id)! - s.top) }))
      .sort((a, b) => a.d - b.d)[0];
    const storeyId = near && near.d <= 0.5 ? near.id : (mappedStorey(s.storey) ?? near?.id);
    if (!storeyId) {
      skipped++;
      continue;
    }
    items.push({
      storeyId,
      kind: "slab",
      value: {
        id: `${prefix}-d${n++}`,
        layerId: slabLayer,
        points: s.outline.map((p) => ({ x: round(p.x), y: round(p.y) })),
        thickness: round(s.top - s.bottom),
        topOffset: round(s.top - levels.get(storeyId)!),
      } as NonNullable<Storey["slabs"]>[number],
    });
  }
  // Free elements (K4): local coordinates around their plan centre and from their foot, on the
  // layer "Freie Bauteile" (made when missing).
  const freeLayer = project.layers.find((l) => l.name === FREE_LAYER_NAME)?.id ?? FREE_LAYER_ID;
  for (const e of input.free ?? []) {
    let minX = Infinity,
      minY = Infinity,
      minZ = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    for (const p of e.parts)
      for (let k = 0; k < p.positions.length; k += 3) {
        minX = Math.min(minX, p.positions[k]!);
        maxX = Math.max(maxX, p.positions[k]!);
        minY = Math.min(minY, p.positions[k + 1]!);
        maxY = Math.max(maxY, p.positions[k + 1]!);
        minZ = Math.min(minZ, p.positions[k + 2]!);
      }
    if (!Number.isFinite(minX)) {
      skipped++;
      continue;
    }
    const centre = { x: round((minX + maxX) / 2), y: round((minY + maxY) / 2) };
    const storeyId =
      mappedStorey(e.storey) ??
      [...known].reverse().find((x) => levels.get(x.id)! <= minZ + 0.3)?.id ??
      known[0]?.id;
    if (!storeyId) {
      skipped++;
      continue;
    }
    let mesh;
    try {
      mesh = ifcMeshOf({
        schema: "",
        storeys: [],
        origin: { x: 0, y: 0, z: 0 },
        parts: e.parts.map((p) => {
          const local = new Float32Array(p.positions.length);
          for (let k = 0; k < p.positions.length; k += 3) {
            local[k] = p.positions[k]! - centre.x;
            local[k + 1] = p.positions[k + 1]! - centre.y;
            local[k + 2] = p.positions[k + 2]! - minZ;
          }
          return {
            guid: e.name || e.type,
            type: e.type,
            storey: null,
            color: p.color,
            opacity: p.opacity,
            positions: local,
            indices: p.indices,
          };
        }),
      });
    } catch {
      skipped++;
      continue;
    }
    items.push({
      storeyId,
      kind: "free",
      value: {
        id: `${prefix}-f${n++}`,
        layerId: freeLayer,
        name: e.name.slice(0, 200),
        ifcType: e.type.slice(0, 64),
        position: centre,
        rotation: 0,
        baseOffset: round(minZ - levels.get(storeyId)!),
        mesh,
      },
    });
  }
  const withLayer =
    items.some((i) => i.kind === "free") && !project.layers.some((l) => l.id === freeLayer)
      ? { ...project, layers: [...project.layers, { id: freeLayer, name: FREE_LAYER_NAME }] }
      : project;
  const build = (list: readonly Item[]) =>
    validateLike(project, {
      ...withLayer,
      storeys: withLayer.storeys.map((s) => {
        const own = list.filter((i) => i.storeyId === s.id);
        if (!own.length) return s;
        const of = <K extends Item["kind"]>(kind: K) =>
          own.filter((i): i is Extract<Item, { kind: K }> => i.kind === kind).map((i) => i.value);
        return {
          ...s,
          windows: [...s.windows, ...of("window")],
          doors: [...(s.doors ?? []), ...of("door")],
          slabs: [...(s.slabs ?? []), ...of("slab")],
          freeElements: [...(s.freeElements ?? []), ...of("free")],
        };
      }),
    });
  let kept: Item[] = items;
  let result: Project = project;
  if (items.length) {
    try {
      result = build(items);
    } catch {
      kept = [];
      if (items.length <= MAX_ONE_BY_ONE)
        for (const item of items)
          try {
            result = build([...kept, item]);
            kept.push(item);
          } catch {
            /* left out */
          }
    }
  }
  return {
    project: result,
    windows: kept.filter((i) => i.kind === "window").length,
    doors: kept.filter((i) => i.kind === "door").length,
    doubleDoors: (input.openings ?? []).filter((o) => o.kind === "door" && o.swing === "double")
      .length,
    slabs: kept.filter((i) => i.kind === "slab").length,
    free: kept.filter((i) => i.kind === "free").length,
    skipped: skipped + items.length - kept.length,
  };
}

/**
 * Hinge and swing of an imported door (N1). IFC: the leaf opens toward the door's local +y; with
 * SINGLE_SWING_LEFT the hinges are on the left seen along +y, that is on its local −x side. Here:
 * the hinge at the wall's start or end, the leaf on the left or right of the wall seen from its
 * start. Without a statement (or two leaves) the default "start, left".
 */
export function doorLeaf(
  o: Pick<ImportedOpening, "swing" | "axes">,
  ux: number,
  uy: number,
): { hinge: "start" | "end"; opensTo: "left" | "right" } {
  if (!o.axes || (o.swing !== "left" && o.swing !== "right"))
    return { hinge: "start", opensTo: "left" };
  const { x, y } = o.axes;
  const opensTo = ux * y.y - uy * y.x > 0 ? "left" : "right";
  // The −x side lies toward the wall's start when local x runs with the wall.
  const minusXAtStart = x.x * ux + x.y * uy > 0;
  const hingeAtMinusX = o.swing === "left";
  return { hinge: minusXAtStart === hingeAtMinusX ? "start" : "end", opensTo };
}

/**
 * Walls on the outside of a storey (N2): seen from a point just beside the wall, some ray in
 * one of 16 directions leaves without crossing another wall. Axes are lengthened by half their
 * thickness so that joined corners leave no gap.
 */
export function outerWalls(
  walls: readonly { id: string; start: Point2; end: Point2; thickness: number }[],
): Set<string> {
  const segments = walls.map((w) => {
    const l = Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y) || 1;
    const ux = (w.end.x - w.start.x) / l,
      uy = (w.end.y - w.start.y) / l,
      e = w.thickness / 2;
    return {
      id: w.id,
      a: { x: w.start.x - ux * e, y: w.start.y - uy * e },
      b: { x: w.end.x + ux * e, y: w.end.y + uy * e },
    };
  });
  const hits = (p: Point2, dx: number, dy: number, self: string) =>
    segments.some((s) => {
      if (s.id === self) return false;
      const ex = s.b.x - s.a.x,
        ey = s.b.y - s.a.y;
      const den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-12) return false;
      const t = ((s.a.x - p.x) * ey - (s.a.y - p.y) * ex) / den;
      const u = ((s.a.x - p.x) * dy - (s.a.y - p.y) * dx) / den;
      return t > 0 && u >= 0 && u <= 1;
    });
  const out = new Set<string>();
  for (const w of walls) {
    const l = Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y) || 1;
    const nx = -(w.end.y - w.start.y) / l,
      ny = (w.end.x - w.start.x) / l;
    const m = { x: (w.start.x + w.end.x) / 2, y: (w.start.y + w.end.y) / 2 };
    const off = w.thickness / 2 + 0.05;
    for (const side of [1, -1]) {
      const p = { x: m.x + side * nx * off, y: m.y + side * ny * off };
      let free = false;
      for (let k = 0; k < 16 && !free; k++) {
        const a = (k * Math.PI) / 8 + 0.01;
        free = !hits(p, Math.cos(a), Math.sin(a), w.id);
      }
      if (free) {
        out.add(w.id);
        break;
      }
    }
  }
  return out;
}
