// Archicad acceptance of the filler at oblique wall nodes (docs/WALL_JUNCTIONS.md, F3).
// Left: a Y node at (4, 0) – wall A to the west, B up to the right, C down to the right – with
// walls D and E closing a room between A and C. Wall B carries the filler as a second body.
// Right, for comparison: a right-angled node at (16, 0) without a filler.
// Built through the normal actions.
import { createStandardProject } from "../src/application/projects/create.ts";
import { addRoom } from "../src/application/rooms/actions.ts";
import { enclosedRoomOutline } from "../src/application/rooms/enclosure.ts";
import { addWall } from "../src/application/walls/actions.ts";
import type { Project } from "../src/domain/project/schema.ts";

const wall = (id: string, a: [number, number], b: [number, number]) => ({
  id,
  start: { x: a[0], y: a[1] },
  end: { x: b[0], y: b[1] },
  thickness: 0.3,
  height: 2.8,
});

export function nodeAcceptanceProject(): Project {
  let p = createStandardProject("NOVIKOV-Wandknoten-Test", "eg", "og");
  for (const w of [
    wall("y-a", [4, 0], [0, 0]),
    wall("y-b", [4, 0], [6, 3.464]),
    wall("y-c", [4, 0], [6, -3.464]),
    wall("y-d", [0, 0], [0, -3.464]),
    wall("y-e", [0, -3.464], [6, -3.464]),
    wall("r-a", [16, 0], [12, 0]),
    wall("r-b", [16, 0], [16, 3]),
    wall("r-c", [16, 0], [20, 0]),
  ])
    p = addWall(p, w);
  return addRoom(p, {
    id: "raum-am-knoten",
    points: enclosedRoomOutline(p, { x: 2, y: -1.5 }),
    name: "Raum am Knoten",
  });
}
