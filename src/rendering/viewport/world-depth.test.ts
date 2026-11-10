import test from "node:test";
import assert from "node:assert/strict";
import { schoolPlanFixture } from "../../../benchmarks/school-plan-fixture.ts";
import { buildBuildingSolid } from "./building-solid.ts";
import { createProjectionFrame } from "../../geometry/projections/orthographic.ts";
import { createProjectionState, backbufferSize } from "./projection-state.ts";
import { initialCamera } from "../../lib/bim/geometry.ts";
import { nearestWallSurface } from "./wall-depth.ts";
import { prepareWorldDepth } from "./world-depth.ts";

// Phase 2, L4 (docs/performance/PHASE2_LEISTUNG.md): the camera-independent index answers with
// exactly the nearest depth of the full scan over all faces, for several cameras and a filtered
// face list (a moving wall left out).
test("world depth: same nearest depth as the full scan, cameras and filtered lists", () => {
  const solid = buildBuildingSolid(schoolPlanFixture());
  const frame = createProjectionFrame(solid);
  const someWall = solid.faces.find((f) => !f.slab && !f.roof)!.wallId;
  const filtered = { ...solid, faces: solid.faces.filter((f) => f.wallId !== someWall) };
  let hits = 0;
  for (const [yaw, pitch] of [
    [initialCamera.yaw, initialCamera.pitch],
    [0.3, 0.9],
    [2.4, 0.2],
  ] as const) {
    const projection = createProjectionState(
      frame,
      { ...initialCamera, yaw, pitch },
      { left: 0, top: 0, width: 900, height: 700 },
      backbufferSize(900, 700, 1),
    )!;
    for (const source of [solid, filtered]) {
      const depthAt = prepareWorldDepth(source, projection.project);
      for (let i = 0; i < 15; i++)
        for (let j = 0; j < 15; j++) {
          const x = -0.95 + i * 0.135,
            y = -0.95 + j * 0.135;
          const expected = nearestWallSurface(source, projection.project, x, y)?.depth ?? null;
          assert.equal(depthAt(x, y), expected, `${yaw}/${pitch} at ${x},${y}`);
          if (expected !== null) hits++;
        }
    }
  }
  assert.ok(hits > 100, "the probe hits the model");
});
