// Moved from lib/bim/geometry.ts without behaviour change (27.10.2026, Stage B0 of
// docs/plans/WALLWISE_REBUILD_CHANGE_MAP.md); camera helpers stay there.
import { stairBody } from "../../domain/elements/stair/body.ts";
import { isOwnedProjectSnapshot } from "../../domain/project/owned-snapshot.ts";
import { sameProjectModel } from "../../domain/project/model-equality.ts";
import { wallBase } from "../../domain/elements/wall/heights.ts";
import type { ModelGeometry } from "../../domain/project/geometry-scope.ts";
import { workingStoreyElevation } from "../../domain/storeys/elevation.ts";
import { storeyOf } from "../../domain/storeys/access.ts";
import { connectedWallSolids } from "../../domain/elements/wall/connections.ts";
import { wallContourSolid } from "../../domain/elements/wall/contour-solid.ts";
import { wallNodeFillerBody, wallNodeFillers } from "../../domain/elements/wall/node-fillers.ts";
import { storeyOpenings, type WallOpening } from "../../domain/elements/wall/openings.ts";
import { wallBody } from "../../domain/elements/wall/body.ts";
import { validateProject, wallLength } from "../../domain/project/schema.ts";
import type { Project } from "../../domain/project/schema.ts";
import { slabBody } from "./slab-solid.ts";
import { slabOpeningOutline } from "../../domain/elements/slab/opening.ts";
import { roofBody } from "./roof-solid.ts";
import { columnBody } from "./column-solid.ts";
import { railingBody } from "./railing-solid.ts";
import { objectBody } from "./object-solid.ts";
import { terrainBody } from "./terrain-solid.ts";
import { freeElementBody } from "./free-element-solid.ts";
import { roofWindowSolid } from "./roof-solid.ts";
import { openingInsertBodies } from "./opening-insert-solid.ts";

export type Vec3 = [number, number, number];
/** wallId names the element; slab faces carry `slab` (docs/SLAB_ELEMENT.md, Teil B),
 * roof faces `roof` (docs/ROOF_ELEMENT.md, D2). */
export type Face = {
  wallId: string;
  vertices: Vec3[];
  normal: Vec3;
  slab?: true;
  roof?: true;
  /** Column face (docs/STUETZEN.md). */
  column?: true;
  /** Stair face (docs/TREPPE.md). */
  stair?: true;
  /** Railing face (docs/GELAENDER.md). */
  railing?: true;
  /** Roof window face (docs/DACHFLAECHENFENSTER.md). */
  roofWindow?: true;
  /** Placed object face (docs/OBJEKTBIBLIOTHEK.md). */
  object?: true;
  terrain?: true;
  /** Free element face (docs/FREIES_BAUTEIL.md). */
  freeElement?: true;
  /** Own colour, red green blue 0–1 (docs/OBJEKTBIBLIOTHEK.md, M2). */
  color?: Vec3;
  /** Facet of a curved surface (round slab opening): no drawn edge to a smooth neighbour. */
  smooth?: true;
  /** Face of a window or door element in an opening (docs/FENSTER_TUEREN.md, FT2). */
  opening?: "window" | "door";
  /** Glass pane of a window element. */
  glass?: true;
  /** Opening symbol of a sash on this pane face (FL3): lines in world coordinates. */
  marks?: { segments: [Vec3, Vec3][]; dashed: boolean };
};
export type Solid = { faces: Face[]; volume: number; min: Vec3; max: Vec3 };

/** Partition the wall plane at opening edges, then extrude only occupied cells.
 * Emit boundary faces only: openings pass through the entire wall thickness.
 * Overlapping openings are subtracted as a union, not counted twice.
 */
export function buildSolid(input: Project): Solid {
  const project = validateProject(input);
  return buildPreviewSolid(project, workingStoreyElevation(project));
}

/** Derived geometry from a validated project or a validated prepared preview scope. */
export function buildPreviewSolid(project: ModelGeometry, elevation: number): Solid {
  const solid: Solid = {
    faces: [],
    volume: 0,
    min: [Infinity, Infinity, Infinity],
    max: [-Infinity, -Infinity, -Infinity],
  };
  const joined = new Map(connectedWallSolids(project).map((w) => [w.wallId, w]));
  // Derivation-local index: preserve window order and objects, never retain a
  // stale host assignment across model/preview changes.
  const windowsByHost = new Map<string, WallOpening[]>();
  for (const window of storeyOpenings(storeyOf(project))) {
    const group = windowsByHost.get(window.wallId);
    if (group) group.push(window);
    else windowsByHost.set(window.wallId, [window]);
  }
  for (const wall of storeyOf(project).walls) {
    // A free wall trimmed at a roof (L04b) uses the contour body with its plane cut.
    const connection =
      joined.get(wall.id) ??
      (wall.trimPlane
        ? wallContourSolid(wall, wallBody(wall).corners, storeyOpenings(storeyOf(project)))
        : undefined);
    if (connection) {
      solid.faces.push(...connection.faces);
      solid.volume += connection.volume;
      for (const face of connection.faces)
        for (const p of face.vertices)
          for (const axis of [0, 1, 2] as const) {
            solid.min[axis] = Math.min(solid.min[axis], p[axis]);
            solid.max[axis] = Math.max(solid.max[axis], p[axis]);
          }
      continue;
    }
    const length = wallLength(wall);
    const body = wallBody(wall);
    const ux = (wall.end.x - wall.start.x) / length;
    const uy = (wall.end.y - wall.start.y) / length;
    const openings = (windowsByHost.get(wall.id) ?? []).map((w) => ({
      left: w.position * length - w.width / 2,
      right: w.position * length + w.width / 2,
      bottom: w.sillHeight,
      top: w.sillHeight + w.height,
    }));
    const sorted = (values: number[]) => [...new Set(values)].sort((a, b) => a - b);
    const xs = sorted([0, length, ...openings.flatMap((w) => [w.left, w.right])]);
    const zs = sorted([0, wall.height, ...openings.flatMap((w) => [w.bottom, w.top])]);
    const occupied = xs.slice(1).map((right, i) =>
      zs.slice(1).map(
        (top, j) =>
          !openings.some((w) => {
            const x = (xs[i]! + right) / 2,
              z = (zs[j]! + top) / 2;
            return x > w.left && x < w.right && z > w.bottom && z < w.top;
          }),
      ),
    );
    const world = ([x, y, z]: Vec3): Vec3 => [
      body.start.x + ux * x - uy * y,
      body.start.y + uy * x + ux * y,
      z,
    ];
    const face = (points: [Vec3, Vec3, Vec3, Vec3], normal: Vec3) => {
      const vertices = points.map(world) as Face["vertices"];
      for (const p of vertices)
        for (const axis of [0, 1, 2] as const) {
          solid.min[axis] = Math.min(solid.min[axis], p[axis]);
          solid.max[axis] = Math.max(solid.max[axis], p[axis]);
        }
      solid.faces.push({
        wallId: wall.id,
        vertices,
        normal: [ux * normal[0] - uy * normal[1], uy * normal[0] + ux * normal[1], normal[2]],
      });
    };
    const a = -wall.thickness / 2,
      b = wall.thickness / 2;
    for (let i = 0; i < xs.length - 1; i++)
      for (let j = 0; j < zs.length - 1; j++) {
        if (!occupied[i]?.[j]) continue;
        const l = xs[i]!,
          r = xs[i + 1]!,
          d = zs[j]!,
          u = zs[j + 1]!;
        solid.volume += (r - l) * (u - d) * wall.thickness;
        face(
          [
            [l, a, d],
            [r, a, d],
            [r, a, u],
            [l, a, u],
          ],
          [0, -1, 0],
        );
        face(
          [
            [r, b, d],
            [l, b, d],
            [l, b, u],
            [r, b, u],
          ],
          [0, 1, 0],
        );
        if (!occupied[i - 1]?.[j])
          face(
            [
              [l, b, d],
              [l, a, d],
              [l, a, u],
              [l, b, u],
            ],
            [-1, 0, 0],
          );
        if (!occupied[i + 1]?.[j])
          face(
            [
              [r, a, d],
              [r, b, d],
              [r, b, u],
              [r, a, u],
            ],
            [1, 0, 0],
          );
        if (!occupied[i]?.[j - 1])
          face(
            [
              [l, b, d],
              [r, b, d],
              [r, a, d],
              [l, a, d],
            ],
            [0, 0, -1],
          );
        if (!occupied[i]?.[j + 1])
          face(
            [
              [l, a, u],
              [r, a, u],
              [r, b, u],
              [l, b, u],
            ],
            [0, 0, 1],
          );
      }
  }
  // Filler pieces at oblique wall nodes (docs/WALL_JUNCTIONS.md, F2): part of their wall in 3D,
  // in sections and in the building solid.
  const fillers = wallNodeFillers(project);
  if (fillers.length) {
    const heights = new Map(storeyOf(project).walls.map((w) => [w.id, w.height]));
    for (const filler of fillers) {
      const body = wallNodeFillerBody(filler, heights.get(filler.wallId)!);
      solid.faces.push(...body.faces);
      solid.volume += body.volume;
      for (const face of body.faces)
        for (const p of face.vertices)
          for (const axis of [0, 1, 2] as const) {
            solid.min[axis] = Math.min(solid.min[axis], p[axis]);
            solid.max[axis] = Math.max(solid.max[axis], p[axis]);
          }
    }
  }
  if (!solid.faces.length) {
    solid.min = [0, 0, 0];
    solid.max = [1, 1, 1];
  }
  const bases = new Map(storeyOf(project).walls.map((w) => [w.id, wallBase(w, elevation)]));
  if (solid.faces.length && [...bases.values()].some((z) => z !== 0)) {
    solid.faces = solid.faces.map((f) => ({
      ...f,
      vertices: f.vertices.map(([x, y, z]): Vec3 => [x, y, z + bases.get(f.wallId)!]),
    }));
    solid.min[2] = Infinity;
    solid.max[2] = -Infinity;
    for (const face of solid.faces)
      for (const p of face.vertices) {
        solid.min[2] = Math.min(solid.min[2], p[2]);
        solid.max[2] = Math.max(solid.max[2], p[2]);
      }
  }
  // Floor slabs of this storey: top on its own raw floor, the underside reaches into the
  // storey below (docs/SLAB_ELEMENT.md, schema 53). Only the elevation every storey cache keys on.
  const storey = storeyOf(project);
  const height = "height" in storey && typeof storey.height === "number" ? storey.height : null;
  const bodies: { faces: Face[]; volume: number }[] = (storey.slabs ?? []).flatMap((slab) => {
    const openings = ("slabOpenings" in storey ? (storey.slabOpenings ?? []) : []).filter(
      (o) => o.slabId === slab.id,
    );
    const body = slabBody(
      slab,
      elevation,
      openings.map(slabOpeningOutline),
      openings.map((o) => !!o.circle),
    );
    return body ? [body] : [];
  });
  // Roofs of this storey: relative to the storey floor only (docs/ROOF_ELEMENT.md, D2).
  // Roof windows cut their roof and stand in the opening (docs/DACHFLAECHENFENSTER.md).
  const roofWindows = "roofWindows" in storey ? (storey.roofWindows ?? []) : [];
  for (const roof of "roofs" in storey ? (storey.roofs ?? []) : []) {
    const own = roofWindows.filter((w) => w.roofId === roof.id);
    bodies.push(roofBody(roof, elevation, own));
    for (const window of own) bodies.push(roofWindowSolid(roof, window, elevation));
  }
  // Stairs of this storey (docs/TREPPE.md); a bound top needs the storey height.
  for (const stair of "stairs" in storey ? (storey.stairs ?? []) : []) {
    const body = stairBody(stair, elevation, height);
    if (body) bodies.push(body);
  }
  // Columns of this storey from foot to top (docs/STUETZEN.md); a bound top needs the height.
  for (const column of "columns" in storey ? (storey.columns ?? []) : []) {
    const body = columnBody(column, elevation, height);
    if (body) bodies.push(body);
  }
  // Railings of this storey (docs/GELAENDER.md): relative to the storey floor only.
  for (const railing of "railings" in storey ? (storey.railings ?? []) : [])
    bodies.push(railingBody(railing, elevation));
  // Placed objects (docs/OBJEKTBIBLIOTHEK.md): relative to the storey floor only.
  for (const object of "objects" in storey ? (storey.objects ?? []) : [])
    bodies.push(objectBody(object, elevation));
  // The terrain lies in the ground storey, its heights count from ±0,00 (docs/GELAENDE.md).
  for (const terrain of "terrains" in storey ? (storey.terrains ?? []) : [])
    bodies.push(terrainBody(terrain));
  // Free elements (docs/FREIES_BAUTEIL.md): relative to the storey floor.
  for (const element of "freeElements" in storey ? (storey.freeElements ?? []) : [])
    bodies.push(freeElementBody(element, elevation));
  // Window and door elements in their openings (docs/FENSTER_TUEREN.md, FT2).
  if ("walls" in storey) bodies.push(...openingInsertBodies(storey, elevation));
  if (bodies.length) {
    if (!solid.faces.length) {
      solid.min = [Infinity, Infinity, Infinity];
      solid.max = [-Infinity, -Infinity, -Infinity];
    }
    for (const body of bodies) {
      solid.volume += body.volume;
      for (const face of body.faces) {
        solid.faces.push(face);
        for (const p of face.vertices)
          for (const axis of [0, 1, 2] as const) {
            solid.min[axis] = Math.min(solid.min[axis], p[axis]);
            solid.max[axis] = Math.max(solid.max[axis], p[axis]);
          }
      }
    }
  }
  return solid;
}
