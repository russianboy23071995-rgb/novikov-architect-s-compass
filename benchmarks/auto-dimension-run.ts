// Automatic dimensioning of the test school (docs/AUTO_BEMASSUNG.md, PR-M3): times and counts.
//   node --experimental-strip-types benchmarks/auto-dimension-run.ts [svg file]
// With a file name it also writes the ground storey with its chains as a plain SVG to look at.
import fs from "node:fs";
import { schoolProject } from "./auto-dimension-fixture.ts";
import { previewAutoDimensions } from "../src/application/dimensions/auto.ts";
import { createHistory } from "../src/application/history/project-history.ts";
import { connectedWallContours } from "../src/domain/elements/wall/connections.ts";
import { wallBody } from "../src/domain/elements/wall/body.ts";
import {
  dimensionExtensionStart,
  dimensionLayout,
  dimensionValues,
  formatDimension,
} from "../src/domain/elements/dimension/model.ts";

const build = performance.now();
const project = createHistory(schoolProject()).present;
const built = performance.now() - build;
let n = 0;
const newId = (kind: string) => `${kind}-${++n}`;
const times: number[] = [];
let last = previewAutoDimensions(project, {}, newId);
for (let i = 0; i < 5; i++) {
  const start = performance.now();
  last = previewAutoDimensions(project, {}, newId);
  times.push(performance.now() - start);
}
const again = performance.now();
const second = previewAutoDimensions(last.result, {}, newId);
const againMs = performance.now() - again;
const storey = last.result.storeys[0]!;
const dims = storey.dimensions ?? [];
const values = dims.flatMap((d) => dimensionValues(d));
console.log(
  JSON.stringify(
    {
      storeys: project.storeys.length,
      walls: project.storeys.reduce((s, x) => s + x.walls.length, 0),
      windows: project.storeys.reduce((s, x) => s + x.windows.length, 0),
      buildMs: Math.round(built),
      dimensionMs: times.map((t) => Math.round(t)),
      againMs: Math.round(againMs),
      chains: last.created.length,
      perStorey: last.perStorey.map((s) => `${s.name} ${s.chains}`),
      replacedAgain: second.perStorey.map((s) => s.replaced),
      notes: last.notes,
      smallest: Math.min(...values).toFixed(4),
      groundChains: dims.map(
        (d) => `${d.auto!.side}/${d.auto!.chain}: ${dimensionValues(d).length} Maße @ ${d.offset}`,
      ),
    },
    null,
    2,
  ),
);

const file = process.argv[2];
if (file) {
  const contours = connectedWallContours({ storey });
  const parts: string[] = [];
  for (const wall of storey.walls) {
    const ring = contours.get(wall.id) ?? wallBody(wall).corners;
    parts.push(
      `<polygon points="${ring.map((p) => `${p.x},${-p.y}`).join(" ")}" fill="#222" stroke="none"/>`,
    );
  }
  for (const d of dims) {
    const layout = dimensionLayout(d);
    const line = (a: { x: number; y: number }, b: { x: number; y: number }, w = 0.03) =>
      `<line x1="${a.x}" y1="${-a.y}" x2="${b.x}" y2="${-b.y}" stroke="#0369a1" stroke-width="${w}"/>`;
    parts.push(line(layout.line.start, layout.line.end));
    for (const e of layout.extensions) parts.push(line(dimensionExtensionStart(e, 0.4), e.end));
    for (const t of layout.ticks)
      parts.push(line({ x: t.x - 0.1, y: t.y - 0.1 }, { x: t.x + 0.1, y: t.y + 0.1 }));
    for (const s of layout.segments) {
      const vertical = d.orientation === "vertical";
      const x = s.centre.x - (vertical ? 0.1 : 0),
        y = -s.centre.y - (vertical ? 0 : 0.1);
      parts.push(
        `<text x="${x}" y="${y}" font-size="0.25" text-anchor="middle" fill="#0369a1"${
          vertical ? ` transform="rotate(-90 ${x} ${y})"` : ""
        }>${formatDimension(s.value)}</text>`,
      );
    }
  }
  fs.writeFileSync(
    file,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -42 72 48" font-family="sans-serif"><rect x="-6" y="-42" width="72" height="48" fill="white"/>${parts.join("")}</svg>`,
  );
  console.log("svg:", file);
}
