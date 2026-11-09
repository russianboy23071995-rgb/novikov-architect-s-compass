import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// docs/GROSSE_MODELLE.md, F1/F2 and Z1: an imported model with 5,162 free elements in one storey
// made every zoom, pointer move and 3D turn rebuild all of them (260–670 ms per frame). Free
// elements are drawn in memoised blocks of 256 that get plain values only, as plan lines are.
const source = readFileSync("src/components/cad/PlanSceneRun.tsx", "utf8");

test("free elements in the plan: memoised blocks of 256 on plain values", () => {
  assert.match(source, /const FREE_CHUNK = 256;/);
  assert.match(source, /const PlanFreeElementChunk = memo\(function PlanFreeElementChunk\(/);
  assert.match(source, /\}, sameFreeChunk\);/);
  const use =
    /freeChunks\(plan\.freeElements\.map\(\(e\) => e\.id\)\)\.map\(\(ids\) => \(\s*<PlanFreeElementChunk([\s\S]*?)\/>/.exec(
      source,
    );
  assert.ok(use, "free elements go through PlanFreeElementChunk");
  const props = [...use[1]!.matchAll(/(\w+)=\{/g)].map((m) => m[1]).sort();
  // Neither the zoom nor the scene: those change on every move.
  assert.deepEqual(props, [
    "drawing",
    "handlers",
    "ids",
    "key",
    "placement",
    "selectedIds",
    "views",
  ]);
});

test("free elements in the plan: a block is a few SVG nodes, a selected element its own", () => {
  const block = source.slice(
    source.indexOf("const PlanFreeElementChunk = memo("),
    source.indexOf("}, sameFreeChunk);"),
  );
  // One outline path that also picks, one cut path, and the selected elements on their own.
  assert.equal((block.match(/<path\b/g) ?? []).length, 2);
  assert.match(block, /data-kind="freeElement"/);
  assert.match(block, /<PlanFreeElement\b/);
  const single = source.slice(
    source.indexOf("const PlanFreeElement = memo("),
    source.indexOf("/** Free elements per block of the plan"),
  );
  assert.ok(!/<g[\s>]/.test(single));
  assert.equal((single.match(/<polygon\b/g) ?? []).length, 1);
  assert.equal((single.match(/<path\b/g) ?? []).length, 1);
});
