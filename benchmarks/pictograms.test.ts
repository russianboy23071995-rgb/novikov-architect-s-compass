import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { LINE_PICTOGRAMS, PACKAGE_FALLBACK } from "../src/components/cad/line-pictograms.ts";

// docs/WERKZEUGLEISTE.md, WL3: every pictogram the rail, the constructions and the navigator name
// exists in both states, as plain SVG without scripts, with the masks the active state needs.
const read = (path: string) => readFileSync(path, "utf8");
const named = (path: string, pattern: RegExp) =>
  [...read(path).matchAll(pattern)].map((m) => m[1]!);

test("pictograms: every one in use exists inactive and active, without scripts", () => {
  const tools = named("src/components/cad/rail-tools.ts", /pictogram(?:Icon\()?: ?"([a-z-]+)"/g);
  const constructions = named(
    "src/components/cad/ConstructionPicker.tsx",
    /: "([a-z-]+)",\n/g,
  ).filter((n) => ["polygon", "rechteck", "kreis"].includes(n));
  const navigator = named("src/components/cad/ProjectNavigator.tsx", /pictogram: "([a-z-]+)"/g);
  assert.ok(tools.length >= 20, "rail pictograms");
  assert.deepEqual([...new Set(constructions)].sort(), ["kreis", "polygon", "rechteck"]);
  // Storeys pick dach / erdgeschoss / untergeschoss / grundriss by name and level (P2).
  assert.deepEqual([...new Set(navigator)].sort(), ["ansicht", "gesamtuebersicht", "schnitt"]);
  const uses = [
    ...[...tools, ...constructions].map((n) => ["werkzeuge", n] as const),
    ...navigator.map((n) => ["navigator", n] as const),
  ];
  for (const [group, name] of uses)
    for (const state of ["inaktiv", "aktiv"]) {
      const file = `src/assets/piktogramme/${state}/${group}/${name}.svg`;
      assert.ok(existsSync(file), file);
      const svg = read(file);
      assert.match(svg, /^<svg [^>]*viewBox="0 0 24 24" width="24" height="24"/, file);
      assert.doesNotMatch(svg, /<script|on[a-z]+=|javascript:|href="http/i, file);
      // An active mask is referenced by its own id (made unique per instance in Pictogram.tsx).
      for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g))
        assert.ok(svg.includes(`id="${id}"`), `${file}: ${id}`);
    }
});

// docs/OBERFLAECHE_MILCHGLAS.md, P1/P2: every pictogram in use has a line form, and every line-only
// name falls back to a package file when the package style is chosen.
test("line pictograms: every tool and navigator name has one, fallbacks exist", () => {
  const tools = named("src/components/cad/rail-tools.ts", /pictogram(?:Icon\()?: ?"([a-z-]+)"/g);
  const navigator = [
    ...named("src/components/cad/ProjectNavigator.tsx", /pictogram: "([a-z-]+)"/g),
    "grundriss",
    "dach",
    "erdgeschoss",
    "untergeschoss",
    "layout",
    "masterlayout",
    "plankopf",
  ];
  for (const name of new Set(tools)) assert.ok(LINE_PICTOGRAMS[`werkzeuge/${name}`], name);
  for (const name of new Set(navigator)) assert.ok(LINE_PICTOGRAMS[`navigator/${name}`], name);
  for (const [key, d] of Object.entries(LINE_PICTOGRAMS))
    assert.match(d, /^M[\d\s.,MLHVCSQTAZmlhvcsqtaz-]+$/, key);
  for (const [key, fallback] of Object.entries(PACKAGE_FALLBACK)) {
    const group = key.split("/")[0]!;
    for (const state of ["inaktiv", "aktiv"])
      assert.ok(existsSync(`src/assets/piktogramme/${state}/${group}/${fallback}.svg`), key);
  }
});
