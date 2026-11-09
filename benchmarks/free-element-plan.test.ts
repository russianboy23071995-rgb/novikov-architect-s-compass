import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// docs/GROSSE_MODELLE.md, F1/F2: an imported model with 5,162 free elements in one storey made
// every zoom, pointer move and 3D turn rebuild all of them (260–670 ms per frame). Free elements
// are drawn through a memoised element that gets plain values only.
const source = readFileSync("src/components/cad/PlanSceneRun.tsx", "utf8");

test("free elements in the plan: one memoised element each, on plain values", () => {
  assert.match(source, /const PlanFreeElement = memo\(function PlanFreeElement\(/);
  const use = /plan\.freeElements\.map\(\(element\) => \(\s*<PlanFreeElement([\s\S]*?)\/>/.exec(
    source,
  );
  assert.ok(use, "free elements go through PlanFreeElement");
  const props = [...use[1]!.matchAll(/(\w+)=\{/g)].map((m) => m[1]).sort();
  // Neither the zoom, nor the whole selection, nor the scene: those change on every move.
  assert.deepEqual(props, ["drawing", "handlers", "id", "key", "placement", "selected", "view"]);
});

test("free elements in the plan: two SVG nodes each, no wrapper group", () => {
  const body = source.slice(
    source.indexOf("const PlanFreeElement = memo("),
    source.indexOf("type PlanWallScene"),
  );
  assert.ok(!/<g[\s>]/.test(body));
  assert.equal((body.match(/<polygon\b/g) ?? []).length, 1);
  assert.equal((body.match(/<path\b/g) ?? []).length, 1);
});
