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
} from "../../domain/elements/dimension/model.ts";
import type { ElementTarget } from "../selection/target.ts";
import { defaultDimensionLayerId } from "./actions.ts";

/**
 * Automatic dimensioning of a building (docs/AUTO_BEMASSUNG.md, user rule of 31.10.2026): for
 * every storey and every side of the building the chains of the rule, from the building
 * outwards – projections, openings, wall thicknesses and rooms, overall. Pure geometry on the
 * model: the same input gives the same chains, in milliseconds. The chains are ordinary
 * dimension chains that carry `auto`; dimensioning again replaces exactly those.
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
            return step !== undefined && b.d0 - step.depth <= PLANE;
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
          return step !== undefined && b.d0 <= step.inner + 0.01;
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

export type AutoStoreyDimensions = {
  dimensions: Omit<Dimension, "id" | "layerId">[];
  /** Walls that are neither horizontal nor vertical; they are not measured yet. */
  oblique: number;
};

/** The automatic chains of one storey for a plan at 1:denominator. No ids, no layer. */
export function autoStoreyDimensions(
  storey: Storey,
  denominator: number,
  rule: AutoDimensionRule = AUTO_DIMENSION_RULE,
): AutoStoreyDimensions {
  const dimensions: AutoStoreyDimensions["dimensions"] = [];
  let oblique = 0;
  for (const side of rule.sides) {
    const frame = FRAMES[side];
    const found = boxes(storey, side);
    oblique = Math.max(oblique, found.oblique);
    if (!found.boxes.length) continue;
    const steps = silhouette(found.boxes);
    if (!steps.length) continue;
    const outermost = minOf(steps.map((s) => s.depth));
    // The outer face at a station: the further out of the stretches that meet there.
    const depthAt = (u: number) =>
      // Infinity for a station inside a gap; those do not occur, the caller falls back.
      minOf(steps.filter((s) => s.u0 - STATION <= u && u <= s.u1 + STATION).map((s) => s.depth));
    sideChains(found.boxes, steps, rule).forEach((chain, index) => {
      if (chain.stations.length > 1000) return;
      const line = outermost - ((rule.firstOffsetMm + index * rule.spacingMm) * denominator) / 1000;
      const onLine = frame.from(0, line);
      const horizontal = side === "bottom" || side === "top";
      dimensions.push({
        orientation: horizontal ? "horizontal" : "vertical",
        offset: round(horizontal ? onLine.y : onLine.x),
        points: chain.stations.map((u) => {
          const depth = depthAt(u);
          const p = frame.from(u, Number.isFinite(depth) ? depth : outermost);
          return { x: round(p.x), y: round(p.y) };
        }),
        // The display of the rule; absent values are the chain defaults.
        ...(rule.terminator ? { terminator: rule.terminator } : {}),
        ...(rule.units ? { units: rule.units } : {}),
        ...(rule.textSize ? { textSize: rule.textSize } : {}),
        ...(rule.extension ? { extension: rule.extension } : {}),
        auto: { side, chain: chain.chain },
      });
    });
  }
  return { dimensions, oblique };
}

export type AutoDimensionOptions = {
  /** One storey; without it every storey of the building. */
  storeyId?: string | undefined;
  rule?: AutoDimensionRule | undefined;
};

export type AutoDimensionResult = {
  result: Project;
  summary: string;
  created: ElementTarget[];
  perStorey: { storeyId: string; name: string; chains: number; replaced: number }[];
  notes: string[];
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
  const storeys = project.storeys.map((storey) => {
    if (options.storeyId !== undefined && storey.id !== options.storeyId) return storey;
    const denominator =
      project.workingViews?.find((v) => v.storeyId === storey.id)?.denominator ??
      DEFAULT_OUTPUT_SCALE;
    const auto = autoStoreyDimensions(storey, denominator, rule);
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
    const { dimensions: _previous, ...rest } = storey;
    return dimensions.length ? { ...rest, dimensions } : rest;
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
  const summary = `${scope} bemaßen: ${chains} ${chains === 1 ? "Maßkette" : "Maßketten"}${
    replaced ? `, ersetzt ${replaced} automatische` : ""
  }. Von Hand gezeichnete Maßketten bleiben.`;
  return { result, summary, created, perStorey, notes };
}
