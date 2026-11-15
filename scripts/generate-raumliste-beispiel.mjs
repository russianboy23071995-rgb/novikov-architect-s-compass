// node --experimental-strip-types scripts/generate-raumliste-beispiel.mjs <output-directory>
// Example of the room list as Excel (docs/RAUMLISTE.md, R2) for the user's WoFlV program: the
// example building, written like the export of the room list will write it.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { raumlisteBeispielProject } from "../benchmarks/raumliste-beispiel.ts";
import { AREA_TABLE_WIDTHS, roomAreaTable } from "../src/application/area-rules/area-table.ts";
import { writeXlsx } from "../src/interop/xlsx/writer.ts";

const directory = process.argv[2];
if (!directory) throw new Error("Output directory required");
await mkdir(directory, { recursive: true });
const table = roomAreaTable(raumlisteBeispielProject());
const file = join(directory, "NOVIKOV-Raumliste-Beispiel.xlsx");
await writeFile(file, writeXlsx({ name: "WoFlV", rows: table.rows, widths: AREA_TABLE_WIDTHS }));
process.stdout.write(file + "\n");
