// node --experimental-strip-types benchmarks/phase2-bench.ts
// Phase 2 Leistung (docs/performance/PHASE2_LEISTUNG.md): Node timings without a browser.
// L1: wall contours and wall solids of a storey with many walls, windows and doors (cold, i.e.
// a fresh snapshot as after every commit). L6: the history byte count on commit.
import { schoolFixture } from "./school-fixture.ts";
import { schoolPlanFixture } from "./school-plan-fixture.ts";
import { selectWorkingStorey } from "../src/application/storeys/working-storey.ts";
import { storeyOf, replaceStorey } from "../src/domain/storeys/access.ts";
import { connectedWallContours } from "../src/domain/elements/wall/connections.ts";
import { buildSolid } from "../src/rendering/viewport/storey-solid.ts";
import { createHistory, historyModelBytes } from "../src/application/history/project-history.ts";
import type { Project } from "../src/domain/project/schema.ts";

const median = (values: number[]) => [...values].sort((a, b) => a - b)[values.length >> 1]!;
function time(run: () => void, repeat = 7) {
  const ms: number[] = [];
  for (let i = 0; i < repeat; i++) {
    const t = performance.now();
    run();
    ms.push(performance.now() - t);
  }
  return Math.round(median(ms) * 10) / 10;
}
// A fresh storey object each run: derived caches are keyed by snapshot, as after a commit.
const fresh = (p: Project) => replaceStorey(p, { ...storeyOf(p) });

const school = schoolFixture(20000);
const storey = selectWorkingStorey(school, school, school.storeys[0]!.id);
const s = storeyOf(storey);
const counts = `${s.walls.length} Wände, ${s.windows.length} Fenster, ${(s.doors ?? []).length} Türen`;
const contours = time(() => connectedWallContours(fresh(storey)));
const solid = time(() => buildSolid(fresh(storey)));
// The plan model l has doors: there the opening list was rebuilt for every wall.
const plan = schoolPlanFixture({ wings: 3, desksPerRoom: 50 });
const planStorey = selectWorkingStorey(plan, plan, plan.storeys[0]!.id);
const ps = storeyOf(planStorey);
const planCounts = `${ps.walls.length} Wände, ${ps.windows.length} Fenster, ${(ps.doors ?? []).length} Türen`;
const planContours = time(() => connectedWallContours(fresh(planStorey)));
const planSolid = time(() => buildSolid(fresh(planStorey)));

// History: 100 steps, each changing one storey, as a long session does.
// Committed storeys are frozen snapshots; their byte size is cached (as in the app).
const frozen: Project = { ...school, storeys: school.storeys.map((x) => Object.freeze({ ...x })) };
let history = createHistory(frozen);
const steps: Project[] = [frozen];
for (let i = 0; i < 100; i++) {
  const last = steps.at(-1)!;
  const target = last.storeys[i % last.storeys.length]!;
  steps.push({
    ...last,
    storeys: last.storeys.map((x) => (x === target ? Object.freeze({ ...x }) : x)),
  });
}
history = { ...history, present: steps.at(-1)!, past: steps.slice(0, -1) };
const bytes = time(() => historyModelBytes(history), 15);

console.log(
  JSON.stringify(
    {
      model: `Schulmodell x (20 000 Elemente), EG: ${counts}`,
      contoursMs: contours,
      storeySolidMs: solid,
      planModel: `Schulmodell l, EG: ${planCounts}`,
      planContoursMs: planContours,
      planStoreySolidMs: planSolid,
      historyBytesMs: bytes,
    },
    null,
    1,
  ),
);
