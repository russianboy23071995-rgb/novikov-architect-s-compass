// Example building for the room list as Excel (docs/RAUMLISTE.md, R2): rooms of every kind the
// sheet has to carry. EG: right-angled rooms, an L, a room with a sloping wall, a terrace, a
// room that is no living area. OG: a room under a 45° roof whose underside starts 0,50 m above
// the floor, so parts lie under 1 m, between 1 m and 2 m, and above. Rooms need no walls for
// their area; built through the normal actions.
import { createStandardProject } from "../src/application/projects/create.ts";
import { addRoof } from "../src/application/roofs/actions.ts";
import { addRoom } from "../src/application/rooms/actions.ts";
import { selectWorkingStorey } from "../src/application/storeys/working-storey.ts";
import type { Project } from "../src/domain/project/schema.ts";

const ring = (...points: [number, number][]) => points.map(([x, y]) => ({ x, y }));
const rect = (x: number, y: number, w: number, h: number) =>
  ring([x, y], [x + w, y], [x + w, y + h], [x, y + h]);

export function raumlisteBeispielProject(): Project {
  let p: Project = createStandardProject("NOVIKOV-Raumliste-Beispiel", "eg", "og");
  const room = (
    number: string,
    name: string,
    points: { x: number; y: number }[],
    livingArea?: object,
  ) => {
    p = addRoom(p, {
      id: `raum-${number}`,
      number,
      name,
      points,
      ...(livingArea ? { livingArea } : {}),
    } as Parameters<typeof addRoom>[1]);
  };
  room("R-001", "Heizraum", rect(0, 0, 1.62, 4.42), { use: "none" });
  room(
    "R-002",
    "Wohnen / Essen",
    ring([2, 0], [6.1, 0], [6.1, 4.51], [5.83, 4.51], [5.83, 4.74], [2, 4.74]),
  );
  room("R-003", "Küche", rect(6.5, 0, 2.85, 3.2));
  room("R-004", "Erker", ring([10, 0], [14, 0], [14, 3], [10, 2]));
  room("R-005", "Flur", rect(0, 5, 1.2, 2.44));
  room("R-006", "Terrasse", rect(6.5, 4, 2.53, 4.03), { use: "outdoor" });
  p = selectWorkingStorey(p, p, "og");
  room("R-007", "Schlafen", rect(0, 0, 4, 5));
  room("R-008", "Bad", rect(4.5, 0, 2.1, 3));
  return addRoof(p, {
    id: "og-dach",
    points: rect(-1, -1, 10, 8),
    // The underside is 0,50 m above the floor on the line y = 0 and rises with y.
    referenceLine: { start: { x: -1, y: 0 }, end: { x: 9, y: 0 } },
    rise: "left",
    referenceHeight: 0.5,
    pitch: 45,
    thickness: 0.24,
    eaveCut: "horizontal",
    topCut: "perpendicular",
  });
}
