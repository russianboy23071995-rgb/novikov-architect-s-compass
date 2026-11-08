import test from "node:test";
import assert from "node:assert/strict";
import { IfcAPI } from "web-ifc";
import { createExampleProject } from "../../components/cad/bim-view.ts";
import { exportIfc } from "../../lib/bim/ifc.ts";
import { updateWall } from "../../application/walls/actions.ts";
import { addWindow } from "../../application/windows/actions.ts";
import { WINDOW_INSERT_DEFAULTS } from "../../domain/elements/window/insert.ts";
import { ifcFixture } from "./fixture.ts";
import { IFC_FILE_LIMIT, readIfc, type IfcContent, type IfcPart } from "./read.ts";
import { joinSegments, sectionSegments } from "../../geometry/solids/mesh-section.ts";

// docs/IFC_REFERENZ.md, I0+I1: an IFC read with web-ifc into parts in metres, and its plan cut.
const api = new IfcAPI();
const ready = api.Init();
const read = async (text: string) => {
  await ready;
  return readIfc(api, new TextEncoder().encode(text));
};
/** Bounds of a part in the file's own coordinates. */
const bounds = (content: IfcContent, part: IfcPart) => {
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity];
  const o = [content.origin.x, content.origin.y, content.origin.z];
  for (let i = 0; i < part.positions.length; i += 3)
    for (let a = 0; a < 3; a++) {
      const v = part.positions[i + a]! + o[a]!;
      min[a] = Math.min(min[a]!, v);
      max[a] = Math.max(max[a]!, v);
    }
  return { min, max };
};
const near = (a: number[], b: number[], eps = 1e-3) =>
  a.length === b.length && a.every((v, i) => Math.abs(v - b[i]!) < eps);

test("ifc reader: units, far coordinates, storeys, assemblies and colours", async () => {
  const content = await read(ifcFixture());
  assert.equal(content.schema, "IFC4");
  assert.equal(content.unitMetres, 0.001);
  assert.deepEqual(content.storeys, [
    { name: "EG", elevation: 0 },
    { name: "OG", elevation: 3 },
  ]);
  assert.deepEqual(content.types, { IfcWall: 1, IfcMember: 1, IfcColumn: 1 });
  const wall = content.parts.find((p) => p.type === "IfcWall")!;
  const member = content.parts.find((p) => p.type === "IfcMember")!;
  // Millimetres become metres; the site lies 500 km east, 5600 km north.
  const w = bounds(content, wall);
  assert.ok(near(w.min, [500001, 5600002, 0]) && near(w.max, [500005, 5600002.2, 2.5]));
  // Positions stay near zero, so 32-bit floats keep the millimetre.
  assert.ok(Math.abs(content.origin.x) > 4e5 && wall.positions.every((v) => Math.abs(v) < 10));
  assert.equal(wall.storey, 0);
  assert.equal(wall.color, "#ff0000");
  assert.equal(wall.opacity, 0.5);
  assert.equal(wall.guid, "0000000000000000000006");
  // The member hangs under an assembly on the upper floor.
  const m = bounds(content, member);
  assert.ok(near(m.min, [500000, 5600000, 3]) && near(m.max, [500000.1, 5600001, 3.1]));
  assert.equal(member.storey, 1);
  // The column stands in a room of the ground floor and belongs to it through the space.
  assert.equal(content.parts.find((p) => p.type === "IfcColumn")!.storey, 0);
  assert.equal(content.triangles, 36);
  // The door (docs/IFC_IMPORT.md, N1): sizes in metres, its type's swing, its turned axes.
  const door = content.openings!.find((o) => o.kind === "door")!;
  assert.ok(near([door.height!, door.width!], [2.01, 0.885], 1e-9));
  assert.equal(door.swing, "left");
  assert.ok(
    near([door.axes!.x.x, door.axes!.x.y, door.axes!.y.x, door.axes!.y.y], [0, 1, -1, 0], 1e-9),
  );
  // IsExternal of the wall (N2).
  assert.equal(content.external!["0000000000000000000006"], true);
});

test("ifc reader: the plan cut of the wall is its outline", async () => {
  const content = await read(ifcFixture());
  const wall = content.parts.find((p) => p.type === "IfcWall")!;
  const z = 1 - content.origin.z;
  const lines = joinSegments(sectionSegments(wall, z));
  assert.equal(lines.length, 1);
  const ring = lines[0]!;
  assert.ok(near([ring[0]!.x, ring[0]!.y], [ring.at(-1)!.x, ring.at(-1)!.y], 1e-5));
  // Shoelace area of the closed outline: 4 m × 0.2 m.
  let area = 0;
  for (let i = 0; i + 1 < ring.length; i++)
    area += ring[i]!.x * ring[i + 1]!.y - ring[i + 1]!.x * ring[i]!.y;
  assert.ok(Math.abs(Math.abs(area / 2) - 0.8) < 1e-4);
  // Above or below the wall nothing is cut.
  assert.equal(sectionSegments(wall, 3 - content.origin.z).length, 0);
});

test("ifc reader: our own export comes back with its wall and windows", async () => {
  // Example wall made 8 m long, a second window with frame and glass (docs/FENSTER_TUEREN.md).
  const project = addWindow(updateWall(createExampleProject(), "wall-1", { end: { x: 8, y: 0 } }), {
    id: "window-2",
    wallId: "wall-1",
    width: 1.2,
    height: 1.35,
    sillHeight: 0.9,
    position: 0.8,
    insert: WINDOW_INSERT_DEFAULTS,
  });
  const content = await read(await exportIfc(project, new Date("2026-11-07T12:00:00Z")));
  assert.equal(content.schema, "IFC4");
  assert.equal(content.types["IfcWall"], 1);
  assert.equal(content.types["IfcWindow"], 1);
  const wall = content.parts.filter((p) => p.type === "IfcWall");
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity];
  for (const part of wall) {
    const b = bounds(content, part);
    for (let a = 0; a < 3; a++) {
      min[a] = Math.min(min[a]!, b.min[a]!);
      max[a] = Math.max(max[a]!, b.max[a]!);
    }
  }
  assert.ok(near([max[0]! - min[0]!, max[1]! - min[1]!, max[2]! - min[2]!], [8, 0.36, 2.8], 0.01));
  // Both openings are cut: 0.5 m above the sills the wall comes in three pieces.
  const z = 1.4 - content.origin.z;
  const pieces = wall.flatMap((part) => joinSegments(sectionSegments(part, z)));
  assert.equal(pieces.length, 3);
});

test("ifc reader: refusals", async () => {
  await ready;
  assert.throws(() => readIfc(api, new TextEncoder().encode("PK\u0003\u0004")), /Textformat/);
  assert.throws(() => readIfc(api, { length: IFC_FILE_LIMIT + 1 } as Uint8Array), /zu groß/);
});
