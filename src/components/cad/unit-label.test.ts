import assert from "node:assert/strict";
import test from "node:test";
import { splitUnit } from "./unit-label.ts";

test("labels lose a plain unit, which moves behind the field", () => {
  assert.deepEqual(splitUnit("Wandhöhe (m)"), { label: "Wandhöhe", unit: "m" });
  assert.deepEqual(splitUnit("  Z-Versatz zum Geschoss (m) "), {
    label: "  Z-Versatz zum Geschoss",
    unit: "m",
  });
  assert.deepEqual(splitUnit("Drehung (°)"), { label: "Drehung", unit: "°" });
  assert.deepEqual(splitUnit("Deckkraft (%)"), { label: "Deckkraft", unit: "%" });
});

test("anything else stays as written", () => {
  assert.equal(splitUnit("Achslage"), null);
  assert.equal(splitUnit("Körperversatz (±0.18 m)"), null);
  assert.equal(splitUnit("(m)"), null);
  assert.equal(splitUnit("Höhe (m) bis"), null);
});
