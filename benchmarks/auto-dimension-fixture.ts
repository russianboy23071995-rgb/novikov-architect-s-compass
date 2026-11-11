import { createProject } from "../src/application/projects/create.ts";
import { addWall } from "../src/application/walls/actions.ts";
import { addWindow } from "../src/application/windows/actions.ts";
import { addDoor } from "../src/application/doors/actions.ts";
import { storeyOf } from "../src/domain/storeys/access.ts";
import { DOOR_DEFAULTS } from "../src/domain/elements/door/model.ts";
import { validateProject, type Project } from "../src/domain/project/schema.ts";

/**
 * Test building for the automatic dimensioning (docs/AUTO_BEMASSUNG.md, PR-M3): a school in the
 * shape of an E, 60 × 36 m, five storeys. Main bar with a corridor and eight classrooms, three
 * wings with three rooms each; windows in every outer wall, doors to the corridor.
 */

const OUTER = 0.365;
const INNER = 0.175;
const PARTITION = 0.115;

/** Outline of the E, axes of the outer walls, counter-clockwise from the lower left. */
const OUTLINE: [number, number][] = [
  [0, 0],
  [60, 0],
  [60, 36],
  [48, 36],
  [48, 12],
  [36, 12],
  [36, 36],
  [24, 36],
  [24, 12],
  [12, 12],
  [12, 36],
  [0, 36],
];

function storeyModel(prefix: string): Project {
  let p = createProject("school", prefix);
  let n = 0;
  const wall = (a: [number, number], b: [number, number], thickness: number) => {
    const id = `${prefix}-w${++n}`;
    p = addWall(p, {
      id,
      start: { x: a[0], y: a[1] },
      end: { x: b[0], y: b[1] },
      thickness,
      height: 3.2,
    });
    return id;
  };
  /** Windows of the given width at even distances along a wall of the given length. */
  const windows = (wallId: string, length: number, count: number, width: number) => {
    for (let i = 0; i < count; i++)
      p = addWindow(p, {
        id: `${wallId}-f${i + 1}`,
        wallId,
        width,
        height: 1.76,
        sillHeight: 0.9,
        position: (i + 0.5) / count,
      });
  };
  const outer = OUTLINE.map((a, i) => {
    const b = OUTLINE[(i + 1) % OUTLINE.length]!;
    const id = wall(a, b, OUTER);
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // About one 2,01 m window every 3,75 m; the short wing ends get two.
    windows(id, length, Math.max(2, Math.round(length / 3.75)), 2.01);
    return id;
  });
  // Corridor wall of the main bar with a door to every classroom.
  const corridor = wall([0, 8], [60, 8], INNER);
  for (let i = 0; i < 8; i++)
    p = addDoor(p, {
      id: `${corridor}-t${i + 1}`,
      wallId: corridor,
      position: (i + 0.5) / 8,
      ...DOOR_DEFAULTS,
    });
  // Classroom partitions of the main bar, from the outer wall to the corridor wall.
  for (let x = 7.5; x < 60; x += 7.5) wall([x, 0], [x, 8], PARTITION);
  // Room partitions of the three wings.
  for (const x of [0, 24, 48]) for (const y of [20, 28]) wall([x, y], [x + 12, y], PARTITION);
  void outer;
  return p;
}

const NAMES = [
  "Erdgeschoss",
  "1. Obergeschoss",
  "2. Obergeschoss",
  "3. Obergeschoss",
  "4. Obergeschoss",
];

/** The school: five identical storeys of 3,50 m, every element id prefixed with its storey. */
export function schoolProject(storeys = NAMES.length): Project {
  const ground = storeyModel("s0");
  const template = storeyOf(ground);
  const text = JSON.stringify({ ...template, height: 3.5 });
  return validateProject({
    ...ground,
    storeys: NAMES.slice(0, storeys).map((name, i) => ({
      ...(JSON.parse(text.replaceAll('"s0', `"s${i}`)) as typeof template),
      name,
    })),
  });
}
