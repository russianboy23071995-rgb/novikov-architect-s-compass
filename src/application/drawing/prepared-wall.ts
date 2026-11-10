import { storeyOf, replaceStorey } from "../../domain/storeys/access.ts";
import type { WallDefaults } from "../tools/pickup.ts";
/** Owned prepared scope for the first free wall segment only. */
import type { Project, Point } from "../../domain/project/schema.ts";
import { createDrawing, defaultDrawingWall } from "./actions.ts";
import { automaticTHost, connectWallAtTAxis } from "../walls/t-axis-snap.ts";
import type { SnapCandidate } from "../../constraints/snapping/engine.ts";
import { pointsCompatible } from "../../geometry/tolerances/model.ts";
import { createProjectSnapshot } from "../../domain/project/owned-snapshot.ts";
function freeze<T>(v: T): T {
  if (v && typeof v === "object" && !Object.isFrozen(v)) {
    for (const x of Object.values(v)) freeze(x);
    Object.freeze(v);
  }
  return v;
}
export function prepareWallDrawing(
  source: Project,
  origin: Point,
  id: string,
  defaults?: WallDefaults,
) {
  const settings = freeze({ ...(defaults ?? defaultDrawingWall) });
  // Owned snapshots (Phase 2, L2, docs/performance/PHASE2_LEISTUNG.md): each pointer move then
  // validates only the changed working storey and reuses the other, already checked storeys,
  // instead of checking the whole building again.
  const base = createProjectSnapshot(source);
  const start = freeze({ ...origin });
  const s = storeyOf(base);
  const ids = new Set(
    [
      base,
      s,
      ...base.layers,
      ...base.assets,
      ...s.walls,
      ...s.windows,
      ...(s.doors ?? []),
      ...(s.lines ?? []),
      ...s.hatches,
      ...s.references,
    ].map((e) => e.id),
  );
  const endpoints = s.walls.flatMap((w) => [w.start, w.end]);
  const empty = createProjectSnapshot({
    ...replaceStorey(base, {
      ...s,
      walls: [],
      windows: [],
      doors: [],
      lines: [],
      hatches: [],
      references: [],
      wallJoins: [],
      wallTJunctions: [],
    }),
    assets: [],
  });
  const full = (point: Point, candidate?: SnapCandidate | null) =>
    connectWallAtTAxis(
      createDrawing(base, base, id, { kind: "wall", start, end: point, ...settings }),
      id,
      1,
      point,
      candidate,
    );
  return {
    evaluate(
      point: Point,
      candidate?: SnapCandidate | null,
    ): { project: Project; path: "local" | "full" } {
      if (
        candidate ||
        ids.has(id.trim()) ||
        endpoints.some((p) => pointsCompatible(p, start) || pointsCompatible(p, point)) ||
        // An end exactly on another wall's axis becomes an automatic T.
        automaticTHost(s.walls, id, start, point) ||
        automaticTHost(s.walls, id, point, start)
      )
        return { project: full(point, candidate), path: "full" };
      const added = storeyOf(
        createDrawing(empty, empty, id, {
          kind: "wall",
          start,
          end: point,
          ...settings,
        }),
      ).walls;
      return {
        path: "local",
        project: freeze({ ...replaceStorey(base, { ...s, walls: [...s.walls, ...added] }) }),
      };
    },
    confirm: full,
  };
}
