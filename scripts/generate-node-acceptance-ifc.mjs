// node --experimental-strip-types scripts/generate-node-acceptance-ifc.mjs <output-directory>
// Archicad acceptance of the filler at oblique wall nodes (docs/WALL_JUNCTIONS.md, F3): a Y node
// whose wall B carries the filler as a second body, a room at the node, and a right-angled node
// for comparison, exported through the regular IFC export.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { exportIfc } from "../src/lib/bim/ifc.ts";
import { nodeAcceptanceProject } from "../benchmarks/node-ifc-acceptance.ts";

const directory = process.argv[2];
if (!directory) throw new Error("Output directory required");
await mkdir(directory, { recursive: true });
const file = join(directory, "NOVIKOV-Wandknoten-Test.ifc");
await writeFile(file, await exportIfc(nodeAcceptanceProject(), new Date("2026-11-13T12:00:00Z")));
process.stdout.write(file + "\n");
