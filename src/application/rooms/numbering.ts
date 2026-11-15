import { validateLike } from "../../domain/project/owned-snapshot.ts";
import type { Project } from "../../domain/project/schema.ts";
import { ROOM_NUMBER } from "../../domain/elements/room/model.ts";

/**
 * Fixed room numbers (docs/RAUMLISTE.md, R5; user decision 15.11.2026): a room number is always
 * R-001, R-002 … and given by the program. Deleting a room leaves a gap; „Räume neu nummerieren“
 * closes the gaps on request.
 */

export const ROOM_NUMBER_RULE =
  "Raumnummern haben die Form R-001 und werden vom Programm vergeben.";

const format = (index: number) => `R-${String(index).padStart(3, "0")}`;

/** R-007 for „ r-007 “; null for a number in another form. */
export function fixedRoomNumber(number: string): string | null {
  const canonical = number.trim().toUpperCase();
  return ROOM_NUMBER.test(canonical) ? canonical : null;
}

export type RenamedRoom = { storeyName: string; name: string; from: string; to: string };

/**
 * A project from before R5: every room whose number has another form gets the next free R-number
 * after the highest one in the project. Rooms that have an R-number keep it.
 */
export function fixRoomNumbers(project: Project): { project: Project; renamed: RenamedRoom[] } {
  let highest = 0;
  for (const storey of project.storeys)
    for (const room of storey.rooms ?? []) {
      const fixed = fixedRoomNumber(room.number);
      if (fixed) highest = Math.max(highest, Number(ROOM_NUMBER.exec(fixed)![1]));
    }
  const renamed: RenamedRoom[] = [];
  let changed = false;
  const storeys = project.storeys.map((storey) => {
    if (!storey.rooms?.length) return storey;
    const rooms = storey.rooms.map((room) => {
      const fixed = fixedRoomNumber(room.number);
      if (fixed === room.number) return room;
      changed = true;
      if (fixed) return { ...room, number: fixed };
      const to = format(++highest);
      renamed.push({ storeyName: storey.name, name: room.name, from: room.number, to });
      return { ...room, number: to };
    });
    return { ...storey, rooms };
  });
  return changed ? { project: { ...project, storeys }, renamed } : { project, renamed };
}

/**
 * Numbers every room anew without gaps: storey by storey from the lowest, within a storey in the
 * order of the present numbers. Returns the project itself when nothing changes.
 */
export function renumberRooms(project: Project): Project {
  let next = 0,
    changed = false;
  const storeys = project.storeys.map((storey) => {
    if (!storey.rooms?.length) return storey;
    const order = [...storey.rooms].sort((a, b) =>
      a.number.localeCompare(b.number, "de", { numeric: true }),
    );
    const numbers = new Map(order.map((room) => [room.id, format(++next)]));
    return {
      ...storey,
      rooms: storey.rooms.map((room) => {
        const number = numbers.get(room.id)!;
        if (number === room.number) return room;
        changed = true;
        return { ...room, number };
      }),
    };
  });
  return changed ? validateLike(project, { ...project, storeys }) : project;
}
