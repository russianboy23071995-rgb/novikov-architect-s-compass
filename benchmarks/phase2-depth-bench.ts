// node --experimental-strip-types benchmarks/phase2-depth-bench.ts
// Phase 2, L4 (docs/performance/PHASE2_LEISTUNG.md): anchor visibility for 3D snapping after a
// camera change – first query (index build) and 200 further queries, Schulmodell x (5 storeys).
import { schoolFixture } from "./school-fixture.ts";
import { buildBuildingSolid } from "../src/rendering/viewport/building-solid.ts";
import { createProjectionFrame } from "../src/geometry/projections/orthographic.ts";
import {
  createProjectionState,
  backbufferSize,
} from "../src/rendering/viewport/projection-state.ts";
import { lazyAnchorVisibility } from "../src/rendering/viewport/anchor-visibility.ts";
import { initialCamera } from "../src/lib/bim/geometry.ts";
import type { Vector3 } from "../src/geometry/projections/orthographic.ts";

const solid = buildBuildingSolid(schoolFixture(20000));
const coldStart = performance.now();
lazyAnchorVisibility(
  solid,
  createProjectionState(
    createProjectionFrame(solid),
    initialCamera,
    { left: 0, top: 0, width: 1400, height: 900 },
    backbufferSize(1400, 900, 1),
  )!,
)(solid.faces[0]!.vertices[0]!);
const coldMs = Math.round((performance.now() - coldStart) * 10) / 10;
const frame = createProjectionFrame(solid);
const anchors: Vector3[] = solid.faces
  .filter((_, i) => i % Math.max(1, Math.floor(solid.faces.length / 200)) === 0)
  .slice(0, 200)
  .map((f) => f.vertices[0]!);
const median = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1]!;
const first: number[] = [],
  rest: number[] = [];
const results: string[] = [];
for (let turn = 0; turn < 9; turn++) {
  // A new camera pose, as after each orbit step.
  const camera = { ...initialCamera, yaw: initialCamera.yaw + turn * 0.21, pitch: 0.5 };
  const projection = createProjectionState(
    frame,
    camera,
    { left: 0, top: 0, width: 1400, height: 900 },
    backbufferSize(1400, 900, 1),
  )!;
  const classify = lazyAnchorVisibility(solid, projection);
  let t = performance.now();
  results.push(classify(anchors[0]!));
  first.push(performance.now() - t);
  t = performance.now();
  for (const a of anchors.slice(1)) results.push(classify(a));
  rest.push(performance.now() - t);
}
const counts = results.reduce<Record<string, number>>((m, r) => ((m[r] = (m[r] ?? 0) + 1), m), {});
console.log(
  JSON.stringify(
    {
      faces: solid.faces.length,
      firstQueryForModelMs: coldMs,
      firstQueryAfterCameraMs: Math.round(median(first) * 10) / 10,
      next199QueriesMs: Math.round(median(rest) * 10) / 10,
      counts,
    },
    null,
    1,
  ),
);
