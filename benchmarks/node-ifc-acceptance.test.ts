import test from "node:test";
import assert from "node:assert/strict";
import { nodeAcceptanceProject } from "./node-ifc-acceptance.ts";
import { exportIfc } from "../src/lib/bim/ifc.ts";
import { wallNodeFillers } from "../src/domain/elements/wall/node-fillers.ts";
import { quantitySchedule } from "../src/application/quantities/schedule.ts";
import { ringArea } from "../src/geometry/polygons/overlap.ts";
import { storeyOf } from "../src/domain/storeys/access.ts";
import { previewDeleteSelection } from "../src/application/elements/delete.ts";

// Füllstück in the IFC export (docs/WALL_JUNCTIONS.md, PR-F3).
const lines = async () =>
  new Map(
    (await exportIfc(nodeAcceptanceProject(), new Date(0))).split("\n").flatMap((line) => {
      const match = /^(#\d+)=([A-Z0-9]+)\((.*)\);$/.exec(line.trim());
      return match ? [[match[1]!, { type: match[2]!, args: match[3]! }] as const] : [];
    }),
  );
type Lines = Awaited<ReturnType<typeof lines>>;
const refs = (text: string) => text.match(/#\d+/g) ?? [];
/** The extruded solids of a wall's body, each with its profile ring and height. */
function wallSolids(ifc: Lines, id: string) {
  const wall = [...ifc.values()].find((l) => l.type === "IFCWALL" && l.args.includes(`'${id}'`))!;
  const shape = ifc.get(refs(wall.args).at(-1)!)!;
  assert.equal(shape.type, "IFCPRODUCTDEFINITIONSHAPE");
  const representation = ifc.get(refs(shape.args)[0]!)!;
  assert.match(representation.args, /'Body','SweptSolid'/);
  const items = /\(([^()]*)\)$/.exec(representation.args)![1]!;
  return refs(items).map((ref) => {
    const solid = ifc.get(ref)!;
    assert.equal(solid.type, "IFCEXTRUDEDAREASOLID");
    const profile = ifc.get(refs(solid.args)[0]!)!;
    const curve = ifc.get(refs(profile.args)[0]!)!;
    const points = refs(curve.args)
      .slice(0, -1)
      .map((ref) => {
        const [x, y] = /\(([^()]*)\)/.exec(ifc.get(ref)!.args)![1]!.split(",").map(Number);
        return { x: x!, y: y! };
      });
    return { points, height: Number(solid.args.split(",").at(-1)) };
  });
}

test("IFC: the wall at an oblique node carries its filler as a second body", async () => {
  const ifc = await lines();
  const p = nodeAcceptanceProject();
  const [filler] = wallNodeFillers(p);
  assert.equal(filler!.wallId, "y-b");
  const solids = wallSolids(ifc, "y-b");
  assert.equal(solids.length, 2);
  // The filler: a triangle of the size of the gap, in the frame of the wall, to the wall's top.
  const [, second] = solids;
  assert.equal(second!.points.length, 3);
  assert.ok(Math.abs(ringArea(second!.points) - ringArea(filler!.points)) < 1e-6);
  assert.ok(Math.abs(ringArea(second!.points) - 0.013) < 1e-4);
  assert.equal(second!.height, 2.8);
  // It lies at the start of the wall (the node), next to the wall's own profile.
  assert.ok(second!.points.every((q) => Math.abs(q.x) < 0.4 && Math.abs(q.y) < 0.4));
  // Every other wall has one body, also at the right-angled node.
  for (const id of ["y-a", "y-c", "y-d", "y-e", "r-a", "r-b", "r-c"])
    assert.equal(wallSolids(ifc, id).length, 1, id);
  // One IfcWall per wall: the filler is no element of its own.
  assert.equal([...ifc.values()].filter((l) => l.type === "IFCWALL").length, 8);
});

test("IFC: without an oblique node the export is what it was", async () => {
  const p = nodeAcceptanceProject();
  const without = previewDeleteSelection(p, [{ kind: "wall", id: "y-c" }], undefined).result;
  assert.deepEqual(wallNodeFillers(without), []);
  const text = await exportIfc(without, new Date(0));
  assert.ok(!/'Body','SweptSolid',\(#\d+,#\d+\)/.test(text));
});

test("quantities: the wall list measures along the axis and needs no filler", () => {
  // The wall list is length × height × thickness along the axis, corners and joins not cut
  // against each other (docs/MENGEN.md): the gap at a node never was in it.
  const p = nodeAcceptanceProject();
  const row = quantitySchedule(p)
    .walls.groups.flatMap((g) => g.rows)
    .find((r) => r.elementId === "y-b")!;
  const wall = storeyOf(p).walls.find((w) => w.id === "y-b")!;
  const length = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
  assert.ok(Math.abs((row.cells["volume"] as number) - length * 2.8 * 0.3) < 1e-9);
});
