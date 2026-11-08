import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { maxOf, minOf } from "./extent.ts";

// docs/GROSSE_MODELLE.md, S1: extremes of long lists without spreading them into a call.
test("extent: same results as Math.min/Math.max, for any length", () => {
  assert.equal(minOf([3, -1, 2]), -1);
  assert.equal(maxOf([3, -1, 2]), 3);
  assert.equal(minOf([]), Infinity);
  assert.equal(maxOf([]), -Infinity);
  assert.ok(Number.isNaN(minOf([1, NaN, 0])));
  assert.ok(Object.is(minOf([0, -0]), -0));
  assert.ok(Object.is(maxOf([-0, 0]), 0));
  assert.equal(minOf(new Float32Array([2, 1])), 1);
  // Math.min(...values) throws "Maximum call stack size exceeded" for lists like this one.
  const many = Array.from({ length: 1_000_000 }, (_, i) => (i * 7919) % 1_000_003);
  assert.throws(() => Math.min(...many), RangeError);
  assert.equal(minOf(many), 0);
  assert.equal(maxOf(many), Math.max(...many.slice(0, 50_000), maxOf(many.slice(50_000))));
});

test("extent: no Math.min/Math.max over a spread list in the production code", () => {
  const offenders: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.tsx?$/.test(name) && !/\.test\./.test(name)) {
        const lines = readFileSync(path, "utf8").split("\n");
        lines.forEach((line, i) => {
          if (/Math\.(min|max)\(\.\.\./.test(line) && !/^\s*(\*|\/\/)/.test(line))
            offenders.push(`${path}:${i + 1}`);
        });
      }
    }
  };
  walk("src");
  assert.deepEqual(offenders, []);
});
