import type { Point, Project } from "../../domain/project/schema.ts";
import { validateLike } from "../../domain/project/owned-snapshot.ts";
import { connectedWallContours } from "../../domain/elements/wall/connections.ts";
import { wallBody } from "../../domain/elements/wall/body.ts";
import { maxOf, minOf } from "../../geometry/primitives/extent.ts";
import { DEFAULT_OUTPUT_SCALE } from "../../domain/views/scale.ts";
import {
  AUTO_DIMENSION_RULE,
  type AutoDimensionRule,
  type AutoDimensionChain,
  type AutoDimensionSide,
  type Dimension,
  type DimensionWalls,
  dimensionLayout,
} from "../../domain/elements/dimension/model.ts";
import { standardLayerId } from "../../domain/layers/model.ts";
import type { ElementTarget } from "../selection/target.ts";
import { defaultDimensionLayerId } from "./actions.ts";
import { airFaces, type AirFace, type AirFaces } from "./air-faces.ts";

/**
 * Automatic dimensioning of a building (docs/AUTO_BEMASSUNG.md, user rule of 31.10.2026): for
 * every storey and every side of the building the chains of the rule, from the building
 * outwards – projections, openings, wall thicknesses and rooms, overall. Pure geometry on the
 * model: the same input gives the same chains, in milliseconds. The chains are ordinary
 * dimension chains that carry `auto`; dimensioning again replaces exactly those.
 *
 * Kubatur (PR-K1): every wall face that borders air is dimensioned. Faces that are the
 * outermost of their side get the chains outside the building as before; faces hidden behind
 * another part of the building – the side walls of a recess, the walls of a courtyard – get
 * their chains right in front of the wall, as far as there is room.
 */

type Storey = Project["storeys"][number];

export { AUTO_DIMENSION_RULE, type AutoDimensionRule };

/** The dimensioning rule of the project: its own (Bemaßungsvorlage) or the standard rule. */
export function projectDimensionRule(project: Pick<Project, "dimensionRule">): AutoDimensionRule {
  return project.dimensionRule ?? AUTO_DIMENSION_RULE;
}

export const AUTO_SIDE_LABELS: Record<AutoDimensionSide, string> = {
  bottom: "unten",
  top: "oben",
  left: "links",
  right: "rechts",
};
export const AUTO_CHAIN_LABELS: Record<AutoDimensionChain, string> = {
  projections: "Vorsprünge",
  openings: "Öffnungen",
  walls: "Wandstärken und Räume",
  overall: "Gesamtmaß",
};

/** Walls count as parallel to an axis within this share of their length. */
const PARALLEL = 1e-6;
/** Faces closer than this lie in one plane (5 mm): no step, the same facade. */
const PLANE = 0.005;
/** Stations closer than this are one station (0,5 mm). */
const STATION = 0.0005;

/**
 * A side as a frame: `u` runs along the facade, `d` grows from the outside into the building.
 * Everything below works in this frame, so the four sides share one calculation.
 */
const FRAMES: Record<
  AutoDimensionSide,
  { to: (p: Point) => { u: number; d: number }; from: (u: number, d: number) => Point }
> = {
  bottom: { to: (p) => ({ u: p.x, d: p.y }), from: (u, d) => ({ x: u, y: d }) },
  top: { to: (p) => ({ u: p.x, d: -p.y }), from: (u, d) => ({ x: u, y: -d }) },
  left: { to: (p) => ({ u: p.y, d: p.x }), from: (u, d) => ({ x: d, y: u }) },
  right: { to: (p) => ({ u: p.y, d: -p.x }), from: (u, d) => ({ x: -d, y: u }) },
};

type Box = {
  wallId: string;
  /** The wall runs along the facade (else across it). */
  along: boolean;
  u0: number;
  u1: number;
  d0: number;
  d1: number;
  /** Opening intervals along u, for walls along the facade. */
  openings: { u0: number; u1: number }[];
};

type Step = { u0: number; u1: number; depth: number; inner: number };

const round = (value: number) => Math.round(value * 1e4) / 1e4;

function distinct(values: number[]): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.filter((v, i) => i === 0 || v - sorted[i - 1]! > STATION);
}

/** Wall bodies of the storey as boxes in the frame of a side; oblique walls are left out. */
function boxes(storey: Storey, side: AutoDimensionSide): { boxes: Box[]; oblique: number } {
  const frame = FRAMES[side];
  const contours = connectedWallContours({ storey });
  const openings = [...storey.windows, ...(storey.doors ?? [])];
  const result: Box[] = [];
  let oblique = 0;
  for (const wall of storey.walls) {
    const a = frame.to(wall.start),
      b = frame.to(wall.end);
    const length = Math.hypot(b.u - a.u, b.d - a.d);
    if (!(length > 0)) continue;
    const along = Math.abs(b.d - a.d) <= PARALLEL * length;
    const across = Math.abs(b.u - a.u) <= PARALLEL * length;
    if (!along && !across) {
      oblique++;
      continue;
    }
    const ring = (contours.get(wall.id) ?? wallBody(wall).corners).map(frame.to);
    const us = ring.map((p) => p.u),
      ds = ring.map((p) => p.d);
    result.push({
      wallId: wall.id,
      along,
      u0: minOf(us),
      u1: maxOf(us),
      d0: minOf(ds),
      d1: maxOf(ds),
      openings: along
        ? openings
            .filter((o) => o.wallId === wall.id)
            .map((o) => {
              const centre = a.u + (b.u - a.u) * o.position;
              return { u0: centre - o.width / 2, u1: centre + o.width / 2 };
            })
        : [],
    });
  }
  return { boxes: result, oblique };
}

/**
 * The silhouette of the storey seen from the side: for every stretch along the facade the
 * outermost wall face (`depth`) and the inner face of the wall that forms it (`inner`).
 * Stretches without a wall are gaps and split the silhouette.
 */
function silhouette(all: readonly Box[]): Step[] {
  const cuts = distinct(all.flatMap((b) => [b.u0, b.u1]));
  const steps: Step[] = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const mid = (cuts[i]! + cuts[i + 1]!) / 2;
    const covering = all.filter((b) => b.u0 <= mid && mid <= b.u1);
    if (!covering.length) continue;
    const depth = minOf(covering.map((b) => b.d0));
    const facade = covering.filter((b) => b.along && b.d0 - depth <= PLANE);
    const inner = facade.length ? maxOf(facade.map((b) => b.d1)) : depth;
    const last = steps.at(-1);
    if (last && Math.abs(last.u1 - cuts[i]!) <= STATION && Math.abs(last.depth - depth) <= PLANE) {
      last.u1 = cuts[i + 1]!;
      last.inner = Math.max(last.inner, inner);
    } else steps.push({ u0: cuts[i]!, u1: cuts[i + 1]!, depth, inner });
  }
  return steps;
}

export type AutoChain = { chain: AutoDimensionChain; stations: number[] };

/**
 * The chains of one side as stations along the facade, in the order of the rule. A chain that
 * says nothing of its own is left out: projections of a building without any, openings of a
 * side without any, a chain that repeats another.
 */
function sideChains(
  all: readonly Box[],
  steps: readonly Step[],
  rule: AutoDimensionRule,
): AutoChain[] {
  const ends = [steps[0]!.u0, steps.at(-1)!.u1];
  const edges = distinct(steps.flatMap((s) => [s.u0, s.u1]));
  const stepAt = (u: number) => steps.find((s) => s.u0 - STATION <= u && u <= s.u1 + STATION);
  const stations: Record<AutoDimensionChain, () => number[]> = {
    projections: () => (edges.length > 2 ? edges : []),
    openings: () => {
      const found = all
        .filter((b) => b.along)
        .flatMap((b) =>
          b.openings.filter((o) => {
            // Only openings in the facade itself: the wall forms the silhouette there.
            const step = stepAt((o.u0 + o.u1) / 2);
            return step !== undefined && Math.abs(b.d0 - step.depth) <= PLANE;
          }),
        )
        .flatMap((o) => [o.u0, o.u1]);
      return found.length ? distinct([...edges, ...found]) : [];
    },
    walls: () => {
      const found = all
        .filter((b) => !b.along)
        .filter((b) => {
          // Walls across the facade that reach it: both faces are measured.
          const step = stepAt((b.u0 + b.u1) / 2);
          // In front of a hidden facade there may be walls too: only those behind count.
          return step !== undefined && b.d0 <= step.inner + 0.01 && b.d1 > step.depth + PLANE;
        })
        .flatMap((b) => [b.u0, b.u1]);
      const result = distinct([...ends, ...found]).filter(
        (u) => u >= ends[0]! - STATION && u <= ends[1]! + STATION,
      );
      return result.length > 2 ? result : [];
    },
    overall: () => ends,
  };
  const chains: AutoChain[] = [];
  const same = (a: number[], b: number[]) =>
    a.length === b.length && a.every((v, i) => Math.abs(v - b[i]!) <= STATION);
  for (const chain of rule.chains) {
    const values = stations[chain]();
    if (values.length < 2 || chains.some((c) => same(c.stations, values))) continue;
    chains.push({ chain, stations: values });
  }
  return chains;
}

/** A wall face the dimensioning takes as the outside of the building, in plan coordinates. */
export type AutoFace = { wallId: string; a: Point; b: Point; air: AirFace["air"] };

export type AutoStoreyDimensions = {
  dimensions: Omit<Dimension, "id" | "layerId">[];
  /** Walls that are neither horizontal nor vertical; they are not measured yet. */
  oblique: number;
  /** The wall faces that border air: outline, recesses and courtyards (the Kubatur). */
  faces: AutoFace[];
  /** Chains of recesses and courtyards left out because there is no room for them. */
  crowded: number;
  air: Pick<AirFaces, "courts" | "enclosedInside" | "outline" | "tooLarge"> & {
    /** The storey uses outer and inner wall layers. */
    declared: boolean;
  };
};

/** Layers that declare walls as outer or inner walls. */
export type WallDeclaration = { exterior?: string | undefined; interior?: string | undefined };

/**
 * The user's correction of the Kubatur for one dimensioning (PR-K2): walls taken out, and wall
 * faces taken in that the program did not see as bordering air. Not stored.
 */
export type WallSelection = {
  excluded?: readonly string[] | undefined;
  included?: readonly { wallId: string; side: AutoDimensionSide }[] | undefined;
};

/**
 * The wall under a point of the plan and the side of it the point lies on: what a click in
 * the open preview means. Null when no horizontal or vertical wall is within `tolerance`.
 */
export function autoWallAt(
  storey: Storey,
  point: Point,
  tolerance: number,
): { wallId: string; side: AutoDimensionSide } | null {
  let best: { wallId: string; side: AutoDimensionSide; distance: number } | null = null;
  for (const b of boxes(storey, "bottom").boxes) {
    const dx = Math.max(b.u0 - point.x, 0, point.x - b.u1);
    const dy = Math.max(b.d0 - point.y, 0, point.y - b.d1);
    const distance = Math.hypot(dx, dy);
    if (distance > tolerance || (best && best.distance <= distance)) continue;
    const side: AutoDimensionSide = b.along
      ? point.y >= (b.d0 + b.d1) / 2
        ? "top"
        : "bottom"
      : point.x >= (b.u0 + b.u1) / 2
        ? "right"
        : "left";
    best = { wallId: b.wallId, side, distance };
  }
  return best && { wallId: best.wallId, side: best.side };
}

/** Room a figure needs beside its chain, in paper millimetres. */
const FIGURE_ROOM_MM = 1.5;

/**
 * Hidden facades of a side: stretches of wall faces that look to this side and border air but
 * are not the outermost face there. Neighbouring stretches in one plane form one facade.
 */
function hiddenFacades(
  side: AutoDimensionSide,
  faces: readonly AirFace[],
  all: readonly Box[],
  steps: readonly Step[],
): (Step & { air: AirFace["air"] })[] {
  const byWall = new Map(all.map((b) => [b.wallId, b]));
  const inward = side === "bottom" || side === "left";
  const hidden = faces
    .filter((f) => f.facing === side && byWall.get(f.wallId)?.along)
    .map((f) => ({ ...f, depth: inward ? f.at : -f.at }))
    .filter((f) => {
      const mid = (f.from + f.to) / 2;
      const step = steps.find((s) => s.u0 - STATION <= mid && mid <= s.u1 + STATION);
      return !step || f.depth - step.depth > PLANE;
    })
    .sort((a, b) => a.depth - b.depth || a.from - b.from);
  const facades: (Step & { air: AirFace["air"] })[] = [];
  for (const f of hidden) {
    const inner = byWall.get(f.wallId)!.d1;
    const last = facades.at(-1);
    if (
      last &&
      last.air === f.air &&
      Math.abs(last.depth - f.depth) <= PLANE &&
      f.from <= last.u1 + STATION
    ) {
      last.u1 = Math.max(last.u1, f.to);
      last.inner = Math.max(last.inner, inner);
    } else facades.push({ u0: f.from, u1: f.to, depth: f.depth, inner, air: f.air });
  }
  // A facade shorter than a wall is thick is a wall end, not a facade.
  return facades.filter((f) => f.u1 - f.u0 > 0.5);
}

/** The automatic chains of one storey for a plan at 1:denominator. No ids, no layer. */
export function autoStoreyDimensions(
  storey: Storey,
  denominator: number,
  rule: AutoDimensionRule = AUTO_DIMENSION_RULE,
  declaration: WallDeclaration = {},
  selection: WallSelection = {},
): AutoStoreyDimensions {
  const dimensions: AutoStoreyDimensions["dimensions"] = [];
  let oblique = 0;
  let crowded = 0;
  // The Kubatur in plan coordinates: the frame of "bottom" is the plan itself.
  const plan = boxes(storey, "bottom").boxes;
  const layerOf = new Map(storey.walls.map((w) => [w.id, w.layerId]));
  const exterior = (id: string) =>
    declaration.exterior !== undefined && layerOf.get(id) === declaration.exterior;
  const declared = plan.some((b) => exterior(b.wallId)) && plan.some((b) => !exterior(b.wallId));
  const found = airFaces(
    plan.map((b) => ({
      wallId: b.wallId,
      x0: b.u0,
      x1: b.u1,
      y0: b.d0,
      y1: b.d1,
      exterior: exterior(b.wallId),
    })),
    declared,
  );
  // The user's correction: excluded walls have no face to the air and give no openings;
  // an included wall face counts as bordering air over its whole length.
  const excluded = new Set(selection.excluded ?? []);
  const planBox = new Map(plan.map((b) => [b.wallId, b]));
  const added: AirFace[] = [];
  for (const { wallId, side } of selection.included ?? []) {
    const b = planBox.get(wallId);
    const across = side === "bottom" || side === "top";
    if (!b || excluded.has(wallId) || b.along !== across) continue;
    if (found.faces.some((face) => face.wallId === wallId && face.facing === side)) continue;
    // Where the face borders a room: between the walls that meet it. Without the analysis
    // (very large storeys) the whole length of the wall.
    const open = found.inside.filter((face) => face.wallId === wallId && face.facing === side);
    if (open.length) added.push(...open.map((face) => ({ ...face, air: "outside" as const })));
    else
      added.push({
        wallId,
        facing: side,
        from: across ? b.u0 : b.d0,
        to: across ? b.u1 : b.d1,
        at: side === "bottom" ? b.d0 : side === "top" ? b.d1 : side === "left" ? b.u0 : b.u1,
        air: "outside",
      });
  }
  const air = {
    ...found,
    faces: [...found.faces.filter((face) => !excluded.has(face.wallId)), ...added],
  };
  const display = {
    // The display of the rule; absent values are the chain defaults.
    ...(rule.terminator ? { terminator: rule.terminator } : {}),
    ...(rule.units ? { units: rule.units } : {}),
    ...(rule.textSize ? { textSize: rule.textSize } : {}),
    ...(rule.extension ? { extension: rule.extension } : {}),
  };
  const metres = (mm: number) => (mm * denominator) / 1000;
  for (const side of rule.sides) {
    const frame = FRAMES[side];
    const sided = boxes(storey, side);
    const found = {
      oblique: sided.oblique,
      boxes: excluded.size
        ? sided.boxes.map((b) => (excluded.has(b.wallId) ? { ...b, openings: [] } : b))
        : sided.boxes,
    };
    oblique = Math.max(oblique, found.oblique);
    if (!found.boxes.length) continue;
    const steps = silhouette(found.boxes);
    if (!steps.length) continue;
    const horizontal = side === "bottom" || side === "top";
    // Recesses and courtyards: chains right in front of the hidden facade, on at most half
    // the clear width so that chains of facing walls do not meet.
    for (const facade of hiddenFacades(side, air.faces, found.boxes, steps)) {
      const clear = minOf(
        found.boxes
          .filter(
            (b) =>
              b.d1 <= facade.depth + PLANE &&
              Math.min(b.u1, facade.u1) - Math.max(b.u0, facade.u0) > STATION,
          )
          .map((b) => facade.depth - b.d1),
      );
      const room = clear / 2;
      const figure = metres((rule.textSize ?? 2.5) + FIGURE_ROOM_MM);
      let index = 0;
      for (const chain of sideChains(found.boxes, [facade], rule)) {
        // Closer to the wall than outside: the first chain one chain distance in front of it.
        const distance = metres((index + 1) * rule.spacingMm);
        if (chain.stations.length > 1000 || distance + figure > room) {
          crowded++;
          continue;
        }
        index++;
        const onLine = frame.from(0, facade.depth - distance);
        dimensions.push({
          orientation: horizontal ? "horizontal" : "vertical",
          offset: round(horizontal ? onLine.y : onLine.x),
          points: chain.stations.map((u) => {
            const p = frame.from(u, facade.depth);
            return { x: round(p.x), y: round(p.y) };
          }),
          ...display,
          auto: { side, chain: chain.chain },
        });
      }
    }
    const outermost = minOf(steps.map((s) => s.depth));
    // The outer face at a station: the further out of the stretches that meet there.
    const depthAt = (u: number) =>
      // Infinity for a station inside a gap; those do not occur, the caller falls back.
      minOf(steps.filter((s) => s.u0 - STATION <= u && u <= s.u1 + STATION).map((s) => s.depth));
    sideChains(found.boxes, steps, rule).forEach((chain, index) => {
      if (chain.stations.length > 1000) return;
      const line = outermost - ((rule.firstOffsetMm + index * rule.spacingMm) * denominator) / 1000;
      const onLine = frame.from(0, line);
      dimensions.push({
        orientation: horizontal ? "horizontal" : "vertical",
        offset: round(horizontal ? onLine.y : onLine.x),
        points: chain.stations.map((u) => {
          const depth = depthAt(u);
          const p = frame.from(u, Number.isFinite(depth) ? depth : outermost);
          return { x: round(p.x), y: round(p.y) };
        }),
        ...display,
        auto: { side, chain: chain.chain },
      });
    });
  }
  return {
    dimensions,
    oblique,
    crowded,
    faces: air.faces.map((f) => {
      const across = f.facing === "bottom" || f.facing === "top";
      return {
        wallId: f.wallId,
        a: across ? { x: f.from, y: f.at } : { x: f.at, y: f.from },
        b: across ? { x: f.to, y: f.at } : { x: f.at, y: f.to },
        air: f.air,
      };
    }),
    air: {
      courts: air.courts,
      enclosedInside: air.enclosedInside,
      outline: air.outline,
      tooLarge: air.tooLarge,
      declared,
    },
  };
}

/** A chain without id and layer, keys in a fixed order: equal chains give equal text. */
function chainSignature(chain: object): string {
  const canonical = (value: unknown): unknown =>
    Array.isArray(value)
      ? value.map(canonical)
      : value && typeof value === "object"
        ? Object.fromEntries(
            Object.entries(value)
              .filter(([key, v]) => v !== undefined && key !== "id" && key !== "layerId")
              .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
              .map(([key, v]) => [key, canonical(v)]),
          )
        : value;
  return JSON.stringify(canonical(chain));
}

/**
 * Whether the automatic chains of a storey still fit the model (docs/AUTO_BEMASSUNG.md, PR-D2):
 * the chains the rule gives now, with the stored correction of the Kubatur, are compared with
 * the automatic chains that are there. Nothing is changed; the user decides when to dimension
 * again. Null when the storey has no automatic chains or they are up to date.
 *
 * `ids`: automatic chains that are no longer right. `missing`: chains the rule gives now that
 * are not there (a new opening, a new recess).
 */
export function staleAutoDimensions(
  project: Project,
  storeyId: string,
): { ids: string[]; missing: number } | null {
  const storey = project.storeys.find((s) => s.id === storeyId);
  const present = (storey?.dimensions ?? []).filter((d) => d.auto);
  if (!storey || !present.length) return null;
  let expected: Set<string>;
  try {
    expected = new Set(
      autoStoreyDimensions(
        storey,
        project.workingViews?.find((v) => v.storeyId === storey.id)?.denominator ??
          DEFAULT_OUTPUT_SCALE,
        projectDimensionRule(project),
        {
          exterior: standardLayerId(project.layers, "exterior-wall"),
          interior: standardLayerId(project.layers, "interior-wall"),
        },
        storeyWallSelection(storey),
      ).dimensions.map(chainSignature),
    );
  } catch {
    // What cannot be dimensioned gives no hint; dimensioning again names the reason.
    return null;
  }
  const have = new Set(present.map(chainSignature));
  const ids = present.filter((d) => !expected.has(chainSignature(d))).map((d) => d.id);
  const missing = [...expected].filter((signature) => !have.has(signature)).length;
  return ids.length || missing ? { ids, missing } : null;
}

export type AutoDimensionOptions = {
  /** One storey; without it every storey of the building. */
  storeyId?: string | undefined;
  rule?: AutoDimensionRule | undefined;
  /**
   * The user's correction of the Kubatur (PR-K2); wall ids are unique in the project. Given, it
   * replaces the correction stored in the storeys in scope (PR-D1), an empty one clears it.
   * Left out, every storey is dimensioned with its stored correction.
   */
  walls?: WallSelection | undefined;
};

/** Closes the note of a dimensioning that uses a correction of the Kubatur. */
export const KUBATUR_STORED_NOTE = "Die Auswahl wird im Projekt gespeichert.";

/** The stored or given correction of one storey, without walls that no longer exist. */
export function storeyWallSelection(
  storey: Storey,
  given?: WallSelection | undefined,
): DimensionWalls | undefined {
  const source = given ?? storey.dimensionWalls;
  if (!source) return undefined;
  const ids = new Set(storey.walls.map((w) => w.id));
  const excluded = [...new Set(source.excluded ?? [])].filter((id) => ids.has(id));
  const included = (source.included ?? []).filter((i) => ids.has(i.wallId));
  if (!excluded.length && !included.length) return undefined;
  return {
    ...(excluded.length ? { excluded } : {}),
    ...(included.length ? { included: included.map((i) => ({ ...i })) } : {}),
  };
}

/**
 * The automatic chain under a point of the plan (PR-D1): a click on it opens the preview of the
 * automatic dimensioning again. Null when no automatic dimension line is within `tolerance`.
 */
export function autoDimensionAt(storey: Storey, point: Point, tolerance: number): string | null {
  for (const d of storey.dimensions ?? []) {
    if (!d.auto) continue;
    const { start, end } = dimensionLayout(d).line;
    const horizontal = d.orientation === "horizontal";
    const along = horizontal ? point.x : point.y,
      across = horizontal ? point.y - start.y : point.x - start.x;
    const from = horizontal ? start.x : start.y,
      to = horizontal ? end.x : end.y;
    if (
      Math.abs(across) <= tolerance &&
      along >= Math.min(from, to) - tolerance &&
      along <= Math.max(from, to) + tolerance
    )
      return d.id;
  }
  return null;
}

export type AutoDimensionResult = {
  result: Project;
  summary: string;
  created: ElementTarget[];
  perStorey: { storeyId: string; name: string; chains: number; replaced: number }[];
  notes: string[];
  /** What the user can clear up by declaring walls, with the walls it is about. */
  hints: { text: string; targets: ElementTarget[] }[];
  /** The wall faces taken as the outside of the building, per storey. */
  faces: { storeyId: string; faces: AutoFace[] }[];
};

/**
 * Dimension the building (or one storey): the automatic chains of every storey in scope are
 * replaced by the chains of the current model; chains drawn or edited by hand stay. One
 * validated result, so one Undo step for the whole building.
 */
export function previewAutoDimensions(
  project: Project,
  options: AutoDimensionOptions,
  newId: (kind: string) => string,
): AutoDimensionResult {
  const rule = options.rule ?? projectDimensionRule(project);
  if (options.storeyId !== undefined && !project.storeys.some((s) => s.id === options.storeyId))
    throw new Error(`Unbekanntes Geschoss: ${options.storeyId}`);
  const layerId = defaultDimensionLayerId(project);
  const created: ElementTarget[] = [];
  const perStorey: AutoDimensionResult["perStorey"] = [];
  const notes: string[] = [];
  const hints: AutoDimensionResult["hints"] = [];
  const faces: AutoDimensionResult["faces"] = [];
  const declaration: WallDeclaration = {
    exterior: standardLayerId(project.layers, "exterior-wall"),
    interior: standardLayerId(project.layers, "interior-wall"),
  };
  const walls = (ids: readonly string[]): ElementTarget[] =>
    ids.map((id) => ({ kind: "wall", id }));
  let out = 0,
    taken = 0;
  const storeys = project.storeys.map((storey) => {
    if (options.storeyId !== undefined && storey.id !== options.storeyId) return storey;
    const denominator =
      project.workingViews?.find((v) => v.storeyId === storey.id)?.denominator ??
      DEFAULT_OUTPUT_SCALE;
    const selection = storeyWallSelection(storey, options.walls);
    out += selection?.excluded?.length ?? 0;
    taken += selection?.included?.length ?? 0;
    const auto = autoStoreyDimensions(storey, denominator, rule, declaration, selection);
    faces.push({ storeyId: storey.id, faces: auto.faces });
    if (auto.crowded)
      notes.push(
        `${storey.name}: ${auto.crowded} ${auto.crowded === 1 ? "Kette" : "Ketten"} in Rücksprüngen oder Höfen ausgelassen, dort ist zu wenig Platz.`,
      );
    if (auto.air.tooLarge)
      notes.push(`${storey.name}: zu groß für die Erkennung von Rücksprüngen und Höfen.`);
    if (auto.air.declared) {
      const airy = new Set(auto.faces.map((f) => f.wallId));
      const inner = storey.walls.filter(
        (w) => auto.air.outline.has(w.id) && w.layerId === declaration.interior,
      );
      if (inner.length)
        hints.push({
          text: `${storey.name}: ${inner.length} ${inner.length === 1 ? "Wand" : "Wände"} am Umriss ${inner.length === 1 ? "ist" : "sind"} als Innenwand geführt.`,
          targets: walls(inner.map((w) => w.id)),
        });
      const buried = storey.walls.filter(
        (w) => w.layerId === declaration.exterior && !airy.has(w.id),
      );
      if (buried.length)
        hints.push({
          text: `${storey.name}: ${buried.length} ${buried.length === 1 ? "Außenwand grenzt" : "Außenwände grenzen"} weder ans Freie noch an einen Hof.`,
          targets: walls(buried.map((w) => w.id)),
        });
    } else if (auto.air.enclosedInside)
      hints.push({
        text: `${storey.name}: ${auto.air.enclosedInside} ${auto.air.enclosedInside === 1 ? "umschlossener Bereich" : "umschlossene Bereiche"} ohne Wand am Umriss. Ist einer ein Innenhof, hilft die Deklaration: Hofwände als Außenwand, übrige als Innenwand.`,
        targets: [],
      });
    // Every automatic chain goes, also on a side the rule no longer dimensions.
    const kept = (storey.dimensions ?? []).filter((d) => !d.auto);
    const replaced = (storey.dimensions ?? []).length - kept.length;
    if (auto.oblique)
      notes.push(
        `${storey.name}: ${auto.oblique} schräge ${auto.oblique === 1 ? "Wand" : "Wände"} nicht bemaßt.`,
      );
    if (!auto.dimensions.length && !replaced) return storey;
    const added = auto.dimensions.map((d) => {
      const id = newId("dimension");
      created.push({ kind: "dimension", id });
      return { ...d, id, layerId };
    });
    perStorey.push({ storeyId: storey.id, name: storey.name, chains: added.length, replaced });
    const dimensions = [...kept, ...added];
    // The correction is stored with the chains it made: one step, one Undo (PR-D1).
    const { dimensions: _previous, dimensionWalls: _stored, ...rest } = storey;
    return {
      ...rest,
      ...(dimensions.length ? { dimensions } : {}),
      ...(selection ? { dimensionWalls: selection } : {}),
    };
  });
  if (!created.length)
    throw new Error(
      ["Nichts zu bemaßen: Es gibt keine waagerechten oder senkrechten Wände.", ...notes].join(" "),
    );
  const result = validateLike(project, { ...project, storeys });
  const chains = created.length;
  const replaced = perStorey.reduce((sum, s) => sum + s.replaced, 0);
  const scope =
    perStorey.length === 1
      ? perStorey[0]!.name
      : `${perStorey.length} Geschosse (${perStorey.map((s) => `${s.name} ${s.chains}`).join(" · ")})`;
  if (out || taken)
    notes.unshift(
      [
        out ? `${out} ${out === 1 ? "Wand" : "Wände"} abgewählt` : "",
        taken ? `${taken} ${taken === 1 ? "Wandfläche" : "Wandflächen"} angewählt` : "",
      ]
        .filter(Boolean)
        .join(", ") + `. ${KUBATUR_STORED_NOTE}`,
    );
  const summary = `${scope} bemaßen: ${chains} ${chains === 1 ? "Maßkette" : "Maßketten"}${
    replaced ? `, ersetzt ${replaced} automatische` : ""
  }. Von Hand gezeichnete Maßketten bleiben.`;
  return { result, summary, created, perStorey, notes, hints, faces };
}
