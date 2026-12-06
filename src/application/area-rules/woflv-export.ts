import { z } from "zod";
import type { Project } from "../../domain/project/schema.ts";
import { PROJECT_SCHEMA_VERSION } from "../../domain/project/format.ts";
import { resolveStoreyLevels } from "../../domain/storeys/heights.ts";
import { OUTDOOR_SHARE, type Room } from "../../domain/elements/room/model.ts";
import type { Point2 } from "../../geometry/primitives/point.ts";
import { AREA_DEDUCTION_KINDS, type AreaPart } from "./area-sheet.ts";
import { roomAreaTable, type AreaTableMode } from "./area-table.ts";
import { areaUseOf } from "./woflv.ts";
import { angleText, nearRightEdges, squaredOutline } from "./right-angles.ts";

/**
 * The file `.woflv.json` for the WoFlV program of the user (docs/WOFLV_SCHNITTSTELLE.md, WS5,
 * format version 1): every room with its outline, its parts and its deductions as shapes in the
 * frame of the room, so that the program can draw the sketch of each room. The figures are the
 * ones of the room list and the Excel sheet; the program computes again and checks against them.
 * No user interface, no file access: the caller writes the text.
 */

export const WOFLV_FORMAT = "novikov.woflv";
export const WOFLV_FORMAT_VERSION = 1;
/** The program has no version number yet (package.json carries none); the file says so. */
export const NOVIKOV_APP_VERSION = "0.0.0";

/** Four decimals as a number; never „-0“. */
const round4 = (value: number) => Math.round(value * 10000) / 10000 + 0;
const point = (p: Point2): [number, number] => [round4(p.x), round4(p.y)];

const number = z.number().finite();
const polygonSchema = z.array(z.tuple([number, number])).min(3);
const pieceSchema = z
  .object({
    index: z.number().int().min(1),
    shape: z.enum(["rect", "triangle"]),
    a: number.nonnegative(),
    b: number.nonnegative(),
    area: number.nonnegative(),
    polygon: polygonSchema.nullable(),
  })
  .strict();
const deductionSchema = z
  .object({
    letter: z.string().regex(/^[A-Z]+$/),
    kind: z.enum(AREA_DEDUCTION_KINDS),
    label: z.string().min(1),
    percent: number.min(0).max(100),
    area: number.nonnegative(),
    deducted: number.nonnegative(),
    pieces: z.array(pieceSchema).min(1),
  })
  .strict();
const roomSchema = z
  .object({
    id: z.string().min(1),
    number: z.string(),
    name: z.string(),
    floorId: z.string().min(1),
    included: z.boolean(),
    problem: z.string().nullable(),
    areaKind: z.enum(["living", "usable", "none"]),
    roomFactor: number.min(0).max(1),
    frameAngleDeg: number.min(-45).max(45),
    outline: polygonSchema,
    parts: z.array(pieceSchema),
    netArea: number,
    roundingCorrection: number,
    deductions: z.array(deductionSchema),
    deductionSum: number.nonnegative(),
    result: number.nonnegative(),
    notes: z.array(z.string()),
  })
  .strict();
export const woflvExportSchema = z
  .object({
    format: z.literal(WOFLV_FORMAT),
    version: z.literal(WOFLV_FORMAT_VERSION),
    generator: z
      .object({
        app: z.literal("NOVIKOV CAD"),
        appVersion: z.string().min(1),
        projectSchema: z.number().int(),
      })
      .strict(),
    exportedAt: z.string().datetime(),
    calculation: z.enum(["woflv", "simple"]),
    project: z
      .object({
        name: z.string().optional(),
        address: z.string().optional(),
        client: z.string().optional(),
        author: z.string().optional(),
        surveyKind: z.enum(["onSite", "fromPlans"]).optional(),
        surveyDate: z.string().optional(),
      })
      .strict(),
    floors: z.array(
      z
        .object({
          id: z.string().min(1),
          name: z.string(),
          order: z.number().int().min(0),
          elevation: number.nullable(),
        })
        .strict(),
    ),
    rooms: z.array(roomSchema),
    totals: z.object({ living: number, usable: number }).strict(),
  })
  .strict();
export type WoflvExport = z.infer<typeof woflvExportSchema>;
type Piece = z.infer<typeof pieceSchema>;

const piece = (part: AreaPart): Piece => ({
  index: part.index,
  shape: part.shape,
  a: part.a,
  b: part.b,
  area: part.area,
  polygon: part.polygon && part.polygon.map(point),
});

/**
 * Living or usable area of a room and the share it counts with in this calculation (WS8): a
 * room that is no living area (cellar, garage) is usable area; a balcony, terrace or unheated
 * room is living area at its share. The simplified list does not know shares: 1.
 */
function areaKindOf(
  livingArea: Room["livingArea"],
  mode: AreaTableMode,
): { areaKind: "living" | "usable"; roomFactor: number } {
  const use = areaUseOf(livingArea);
  if (use === "none") return { areaKind: "usable", roomFactor: 1 };
  if (mode === "simple" || use === "living") return { areaKind: "living", roomFactor: 1 };
  return {
    areaKind: "living",
    roomFactor: use === "unheated" ? 0.5 : (livingArea?.outdoorShare ?? OUTDOOR_SHARE),
  };
}

/**
 * The project as the file states it (W3): every room outline with its almost right angles
 * squared, so that a wall at 89,99° gives the same parts and area as one at 90°. The model
 * itself stays as drawn; the room list shows the exact figures.
 */
export function squaredProject(project: Project): { project: Project; squared: Set<string> } {
  const squared = new Set<string>();
  const storeys = project.storeys.map((storey) => {
    if (!storey.rooms?.length) return storey;
    let changed = false;
    const rooms = storey.rooms.map((room) => {
      const result = squaredOutline(room.points);
      if (!result.changed) return room;
      changed = true;
      squared.add(room.id);
      return { ...room, points: result.points };
    });
    return changed ? { ...storey, rooms } : storey;
  });
  return { project: squared.size ? { ...project, storeys } : project, squared };
}

const areaText = (value: number) =>
  `${value.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 4 })} m²`;

/**
 * The content of the file. `exportedAt` (ISO time) and `appVersion` come from the caller, so that
 * the same project gives the same bytes (tests set them fixed). Floors from the bottom up, rooms
 * on each floor by number, as in the Excel sheet.
 */
export function roomWoflvExport(
  project: Project,
  calculation: AreaTableMode,
  options: { exportedAt: string; appVersion: string },
): WoflvExport {
  const exact = roomAreaTable(project, calculation);
  const { project: square, squared } = squaredProject(project);
  const table = squared.size ? roomAreaTable(square, calculation) : exact;
  const exactArea = new Map(exact.rooms.map((entry) => [entry.roomId, entry.sheet.area]));
  const levels = new Map(
    resolveStoreyLevels(project.storeys, project.groundStoreyId, project.groundDatum).map(
      (level) => [level.storeyId, level.elevation],
    ),
  );
  const info = project.projectInfo;
  const projectPart: WoflvExport["project"] = {};
  for (const key of ["name", "address", "client", "author", "surveyKind", "surveyDate"] as const)
    if (info?.[key]) Object.assign(projectPart, { [key]: info[key] });
  const rooms = table.rooms.map((entry): WoflvExport["rooms"][number] => {
    const room = project.storeys
      .find((s) => s.id === entry.storeyId)!
      .rooms!.find((r) => r.id === entry.roomId)!;
    const { sheet } = entry;
    const deductions = sheet.deductions.map((d) => ({
      letter: d.letter,
      kind: d.kind,
      label: d.label,
      percent: d.percent,
      area: d.area,
      deducted: d.sum,
      pieces: d.parts.map(piece),
    }));
    return {
      id: entry.roomId,
      number: entry.number,
      name: entry.sheetName,
      floorId: entry.storeyId,
      included: entry.problem === null,
      problem: entry.problem,
      ...areaKindOf(room.livingArea, calculation),
      frameAngleDeg: round4(sheet.frame.angleDeg),
      outline: sheet.outline.map(point),
      parts: sheet.parts.map(piece),
      netArea: sheet.sum,
      roundingCorrection: sheet.correction,
      deductions,
      deductionSum: round4(deductions.reduce((sum, d) => sum + d.deducted, 0)),
      result: sheet.area,
      notes: [
        ...sheet.notes,
        ...rightAngleNotes(room, squared.has(room.id), sheet.area, exactArea.get(room.id)),
      ],
    };
  });
  const total = (kind: "living" | "usable") =>
    round4(
      rooms.filter((r) => r.included && r.areaKind === kind).reduce((sum, r) => sum + r.result, 0),
    );
  return woflvExportSchema.parse({
    format: WOFLV_FORMAT,
    version: WOFLV_FORMAT_VERSION,
    generator: {
      app: "NOVIKOV CAD",
      appVersion: options.appVersion,
      projectSchema: PROJECT_SCHEMA_VERSION,
    },
    exportedAt: options.exportedAt,
    calculation,
    project: projectPart,
    floors: project.storeys.map((storey, order) => ({
      id: storey.id,
      name: storey.name,
      order,
      elevation: levels.get(storey.id) ?? null,
    })),
    rooms,
    totals: { living: total("living"), usable: total("usable") },
  });
}

/**
 * W2/W3: an almost right angle left in the model is named, with whether the file squared it and
 * what the room list says where the area differs.
 */
function rightAngleNotes(
  room: Room,
  squared: boolean,
  area: number,
  exactArea: number | undefined,
): string[] {
  const notes = nearRightEdges(room.points).map(
    (edge) => `fast rechter Winkel: ${angleText(edge.angleDeg)}`,
  );
  if (squared) notes.push("Fast rechte Winkel sind in dieser Datei begradigt.");
  if (squared && exactArea !== undefined && Math.abs(exactArea - area) >= 0.00005)
    notes.push(`Fläche in der Raumliste der CAD (ohne Begradigen): ${areaText(exactArea)}`);
  return notes;
}

/** The text of the file: two spaces, UTF-8 without BOM, `\n` at the end. */
export const serializeWoflvExport = (data: WoflvExport) => `${JSON.stringify(data, null, 2)}\n`;
