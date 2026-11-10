// node --experimental-strip-types benchmarks/phase2-draw-bench.ts
// Phase 2, L2 (docs/performance/PHASE2_LEISTUNG.md): what one pointer move while drawing a wall
// costs in the school plan model l – the prepared wall evaluation (local and full path) and the
// plan scene of the shown preview project.
import { schoolPlanFixture } from "./school-plan-fixture.ts";
import { selectWorkingStorey } from "../src/application/storeys/working-storey.ts";
import { prepareWallDrawing } from "../src/application/drawing/prepared-wall.ts";
import { derivePlanScene } from "../src/rendering/viewport/plan-scene.ts";
import { storeyOf } from "../src/domain/storeys/access.ts";

const median = (values: number[]) => [...values].sort((a, b) => a - b)[values.length >> 1]!;
function time(run: (i: number) => void, repeat = 15) {
  const ms: number[] = [];
  for (let i = 0; i < repeat; i++) {
    const t = performance.now();
    run(i);
    ms.push(performance.now() - t);
  }
  return Math.round(median(ms) * 10) / 10;
}
const plan = schoolPlanFixture({ wings: 3, desksPerRoom: 50 });
const project = selectWorkingStorey(plan, plan, plan.storeys[0]!.id);
const s = storeyOf(project);
const origin = { x: 3.33, y: 7.77 };
const prepared = prepareWallDrawing(project, origin, "draft-wall");
const at = (i: number) => ({ x: origin.x + 2 + i * 0.137, y: origin.y + 1 + i * 0.071 });
const local = time((i) => prepared.evaluate(at(i)));
const fakeCandidate = { kind: "endpoint", point: at(0), entityId: "x" } as never;
const full = time((i) => prepared.evaluate(at(i), fakeCandidate));
const allow = () => true;
const scene = time((i) =>
  derivePlanScene(prepared.evaluate(at(i)).project, allow, project.hatchPatterns),
);
const baseScene = time(() => derivePlanScene(project, allow, project.hatchPatterns), 7);
console.log(
  JSON.stringify(
    {
      model: `Schulmodell l EG: ${s.walls.length} Wände, ${(s.lines ?? []).length} Linien, ${s.hatches.length} Schraffuren`,
      evaluateLocalMs: local,
      evaluateFullMs: full,
      evaluatePlusSceneMs: scene,
      sceneOfModelMs: baseScene,
    },
    null,
    1,
  ),
);
