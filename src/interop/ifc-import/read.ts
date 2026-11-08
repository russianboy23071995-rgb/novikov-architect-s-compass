import {
  IFCBUILDINGSTOREY,
  IFCCONVERSIONBASEDUNIT,
  IFCDOOR,
  IFCRELAGGREGATES,
  IFCRELCONTAINEDINSPATIALSTRUCTURE,
  IFCRELDEFINESBYPROPERTIES,
  IFCRELDEFINESBYTYPE,
  IFCRELFILLSELEMENT,
  IFCRELVOIDSELEMENT,
  IFCWINDOW,
  IFCSIUNIT,
  IFCUNITASSIGNMENT,
  type IfcAPI,
} from "web-ifc";

/**
 * An IFC file read for a reference (docs/IFC_REFERENZ.md, I0+I1): every element with geometry
 * as triangles in metres, IFC axes (x east, y north, z up), grouped by element and colour, with
 * the storey it belongs to. Openings are already cut by web-ifc.
 */

/** Largest IFC file read (I0). 512 MiB since the file is read in a worker that gives its memory
 * back afterwards (docs/GROSSE_MODELLE.md, S6; before 256 MiB). */
export const IFC_FILE_LIMIT = 512 * 1024 * 1024;
/** The same limit for messages. */
export const IFC_FILE_LIMIT_TEXT = `${IFC_FILE_LIMIT / 1024 / 1024} MiB`;
/** Most triangles read; a larger model is refused, not cut silently. 6 million since heavy
 * groups are simplified before they enter the project (S5, S6; before 2 million). */
export const IFC_MAX_TRIANGLES = 6_000_000;

export type IfcStorey = { name: string; elevation: number };

/** Triangles of one element in one colour. Positions relative to `IfcContent.origin`. */
export type IfcPart = {
  /** GlobalId of the element. */
  guid: string;
  /** IFC class, e.g. "IfcWall". */
  type: string;
  /** Index into `IfcContent.storeys`; null when the element belongs to no storey. */
  storey: number | null;
  color: string;
  opacity: number;
  positions: Float32Array;
  indices: Uint32Array;
  /**
   * The element this one is a part of, e.g. a slab whose layers come as parts or a stair whose
   * treads do (docs/IFC_IMPORT.md, K3); null for an element on its own.
   */
  whole?: { guid: string; type: string; name: string } | null;
  /** Name of the element in the file, e.g. "Treppe-003" (K4). */
  name?: string;
};

/** A window or door with its sizes and the wall it sits in (docs/IFC_IMPORT.md, K2). */
export type IfcOpening = {
  guid: string;
  kind: "window" | "door";
  /** Overall width and height in metres, when the file states them. */
  width: number | null;
  height: number | null;
  /** GlobalId of the wall the opening is cut into; null when the file names none. */
  hostGuid: string | null;
  /**
   * A door's leaf (docs/IFC_IMPORT.md, N1): hinges on the left or right seen along the door's
   * local +y, the side it opens to; "double" for two leaves; null when the file says nothing.
   */
  swing?: "left" | "right" | "double" | null;
  /** Plan directions of the door's local x and y axes (N1). */
  axes?: { x: { x: number; y: number }; y: { x: number; y: number } } | null;
};

export type IfcContent = {
  schema: string;
  /** Metres per length unit of the file, for the report. */
  unitMetres: number;
  storeys: IfcStorey[];
  parts: IfcPart[];
  /**
   * Where the positions' zero lies in the file's own coordinates (metres). Far coordinates
   * (e.g. 500 km east) are moved near zero so that 32-bit positions stay exact to a millimetre.
   */
  origin: { x: number; y: number; z: number };
  triangles: number;
  /** Elements per IFC class, for the report. */
  types: Record<string, number>;
  /** Windows and doors with sizes and host wall (K2). */
  openings?: IfcOpening[];
  /** `IsExternal` of elements that state it, by GlobalId (N2). */
  external?: Record<string, boolean>;
};

const SI_PREFIX: Record<string, number> = {
  EXA: 1e18,
  PETA: 1e15,
  TERA: 1e12,
  GIGA: 1e9,
  MEGA: 1e6,
  KILO: 1e3,
  HECTO: 1e2,
  DECA: 1e1,
  DECI: 1e-1,
  CENTI: 1e-2,
  MILLI: 1e-3,
  MICRO: 1e-6,
  NANO: 1e-9,
};

type Line = Record<string, unknown> & { expressID: number };
const value = (v: unknown): unknown =>
  v && typeof v === "object" && "value" in v ? (v as { value: unknown }).value : v;
const refs = (v: unknown): number[] =>
  (Array.isArray(v) ? v : v === null || v === undefined ? [] : [v])
    .map((r) => value(r))
    .filter((r): r is number => typeof r === "number");
const ids = (vector: { size(): number; get(i: number): number }) =>
  Array.from({ length: vector.size() }, (_, i) => vector.get(i));

/** Metres per length unit of the project (IfcUnitAssignment). */
function lengthUnit(api: IfcAPI, model: number): number {
  for (const id of ids(api.GetLineIDsWithType(model, IFCUNITASSIGNMENT))) {
    const assignment = api.GetLine(model, id) as Line;
    for (const unitId of refs(assignment["Units"])) {
      const unit = api.GetLine(model, unitId) as Line;
      if (value(unit["UnitType"]) !== "LENGTHUNIT") continue;
      if (unit["type"] === IFCSIUNIT) {
        const prefix = value(unit["Prefix"]);
        return typeof prefix === "string" ? (SI_PREFIX[prefix] ?? 1) : 1;
      }
      if (unit["type"] === IFCCONVERSIONBASEDUNIT) {
        const measure = api.GetLine(model, refs(unit["ConversionFactor"])[0]!) as Line;
        const factor = value(measure["ValueComponent"]);
        const base = refs(measure["UnitComponent"])[0];
        const baseUnit = base ? (api.GetLine(model, base) as Line) : null;
        const prefix = baseUnit ? value(baseUnit["Prefix"]) : null;
        if (typeof factor === "number")
          return factor * (typeof prefix === "string" ? (SI_PREFIX[prefix] ?? 1) : 1);
      }
    }
  }
  return 1;
}

/**
 * Storey of every element: the storey it is contained in, also through a space (Archicad with
 * "Space containment: On" puts elements into the space they stand in) or as part of a whole
 * (assembly, stair, curtain wall, a space of the storey), however deep.
 */
function storeyOfElements(api: IfcAPI, model: number, storeyIds: number[]) {
  const index = new Map(storeyIds.map((id, i) => [id, i]));
  const parent = new Map<number, number>();
  for (const id of ids(api.GetLineIDsWithType(model, IFCRELCONTAINEDINSPATIALSTRUCTURE))) {
    const rel = api.GetLine(model, id) as Line;
    const structure = refs(rel["RelatingStructure"])[0];
    if (structure === undefined) continue;
    for (const element of refs(rel["RelatedElements"])) parent.set(element, structure);
  }
  for (const id of ids(api.GetLineIDsWithType(model, IFCRELAGGREGATES))) {
    const rel = api.GetLine(model, id) as Line;
    const whole = refs(rel["RelatingObject"])[0];
    if (whole === undefined) continue;
    for (const part of refs(rel["RelatedObjects"])) if (!parent.has(part)) parent.set(part, whole);
  }
  const resolved = new Map<number, number | null>();
  const storeyOf = (id: number): number | null => {
    const chain: number[] = [];
    let at: number | undefined = id,
      found: number | null = null;
    // A cycle in a broken file ends the walk: at most as many steps as there are links.
    for (let step = 0; at !== undefined && step <= parent.size; step++) {
      const known = resolved.get(at);
      if (known !== undefined) {
        found = known;
        break;
      }
      const storey = index.get(at);
      if (storey !== undefined) {
        found = storey;
        break;
      }
      chain.push(at);
      at = parent.get(at);
    }
    for (const link of chain) resolved.set(link, found);
    return found;
  };
  return storeyOf;
}

type M3 = [number, number, number, number, number, number, number, number, number];
const unit3 = (v: number[]) => {
  const l = Math.hypot(v[0]!, v[1]!, v[2]!) || 1;
  return [v[0]! / l, v[1]! / l, v[2]! / l];
};
/**
 * Plan directions of an element's local x and y axes (N1): the rotations of its local
 * placement and of every placement it is relative to. Columns of the matrices are the axes.
 */
function planAxes(api: IfcAPI, model: number, placement: number | undefined) {
  if (placement === undefined) return null;
  const direction = (id: number | undefined, fallback: number[]) => {
    if (id === undefined) return fallback;
    const ratios = (api.GetLine(model, id) as Line)["DirectionRatios"];
    const list = Array.isArray(ratios) ? ratios.map((r) => Number(value(r))) : [];
    return list.length >= 2 ? unit3([list[0]!, list[1]!, list[2] ?? 0]) : fallback;
  };
  let m: M3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  for (let at: number | undefined = placement, guard = 0; at !== undefined && guard < 64; guard++) {
    const local = api.GetLine(model, at) as Line;
    const rel = refs(local["RelativePlacement"])[0];
    if (rel !== undefined) {
      const axis = api.GetLine(model, rel) as Line;
      const z = direction(refs(axis["Axis"])[0], [0, 0, 1]);
      let x = direction(refs(axis["RefDirection"])[0], [1, 0, 0]);
      // x made square to z, then y = z × x.
      const d = x[0]! * z[0]! + x[1]! * z[1]! + x[2]! * z[2]!;
      x = unit3([x[0]! - d * z[0]!, x[1]! - d * z[1]!, x[2]! - d * z[2]!]);
      const y = [
        z[1]! * x[2]! - z[2]! * x[1]!,
        z[2]! * x[0]! - z[0]! * x[2]!,
        z[0]! * x[1]! - z[1]! * x[0]!,
      ];
      // Parent rotation times this one (column-major: x, y, z columns).
      const r = [x, y, z];
      const next: number[] = [];
      for (let col = 0; col < 3; col++)
        for (let row = 0; row < 3; row++)
          next.push(m[row]! * r[col]![0]! + m[3 + row]! * r[col]![1]! + m[6 + row]! * r[col]![2]!);
      m = next as M3;
    }
    at = refs(local["PlacementRelTo"])[0];
  }
  return { x: { x: m[0], y: m[1] }, y: { x: m[3], y: m[4] } };
}

/** `IsExternal` from the property sets of elements (and of their types), by GlobalId (N2). */
function readExternal(
  api: IfcAPI,
  model: number,
  guidOf: (id: number) => string,
): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  const flagOf = (setId: number) => {
    const set = api.GetLine(model, setId) as Line;
    for (const p of refs(set["HasProperties"])) {
      const prop = api.GetLine(model, p) as Line;
      if (value(prop["Name"]) !== "IsExternal") continue;
      const v = value(prop["NominalValue"]);
      if (v === "T" || v === true || v === ".T.") return true;
      if (v === "F" || v === false || v === ".F.") return false;
    }
    return undefined;
  };
  for (const id of ids(api.GetLineIDsWithType(model, IFCRELDEFINESBYPROPERTIES))) {
    const rel = api.GetLine(model, id) as Line;
    const set = refs(rel["RelatingPropertyDefinition"])[0];
    if (set === undefined) continue;
    let flag: boolean | undefined;
    try {
      flag = flagOf(set);
    } catch {
      flag = undefined;
    }
    if (flag === undefined) continue;
    for (const e of refs(rel["RelatedObjects"])) out[guidOf(e)] = flag;
  }
  return out;
}

/** Windows and doors: overall sizes, and the wall through opening → element (K2). */
function readOpenings(
  api: IfcAPI,
  model: number,
  unitMetres: number,
  guidOf: (id: number) => string,
): IfcOpening[] {
  const wallOfOpening = new Map<number, number>();
  for (const id of ids(api.GetLineIDsWithType(model, IFCRELVOIDSELEMENT))) {
    const rel = api.GetLine(model, id) as Line;
    const wall = refs(rel["RelatingBuildingElement"])[0],
      opening = refs(rel["RelatedOpeningElement"])[0];
    if (wall !== undefined && opening !== undefined) wallOfOpening.set(opening, wall);
  }
  const hostOf = new Map<number, number>();
  for (const id of ids(api.GetLineIDsWithType(model, IFCRELFILLSELEMENT))) {
    const rel = api.GetLine(model, id) as Line;
    const opening = refs(rel["RelatingOpeningElement"])[0],
      element = refs(rel["RelatedBuildingElement"])[0];
    const wall = opening === undefined ? undefined : wallOfOpening.get(opening);
    if (element !== undefined && wall !== undefined) hostOf.set(element, wall);
  }
  const size = (v: unknown) => {
    const n = value(v);
    return typeof n === "number" && n > 0 ? n * unitMetres : null;
  };
  // The operation of a door: its own, or its type's (IfcDoorType / IfcDoorStyle).
  const typeOf = new Map<number, number>();
  for (const id of ids(api.GetLineIDsWithType(model, IFCRELDEFINESBYTYPE))) {
    const rel = api.GetLine(model, id) as Line;
    const type = refs(rel["RelatingType"])[0];
    if (type !== undefined) for (const e of refs(rel["RelatedObjects"])) typeOf.set(e, type);
  }
  const operation = (line: Line, id: number) => {
    const own = value(line["OperationType"]);
    if (typeof own === "string" && own !== "NOTDEFINED" && own !== "USERDEFINED") return own;
    const type = typeOf.get(id);
    const t =
      type === undefined ? null : value((api.GetLine(model, type) as Line)["OperationType"]);
    return typeof t === "string" ? t : null;
  };
  const swingOf = (op: string | null): "left" | "right" | "double" | null =>
    !op
      ? null
      : op.startsWith("DOUBLE") || op.includes("DOUBLE")
        ? "double"
        : op.endsWith("_LEFT")
          ? "left"
          : op.endsWith("_RIGHT")
            ? "right"
            : null;
  const list: IfcOpening[] = [];
  for (const [kind, code] of [
    ["window", IFCWINDOW],
    ["door", IFCDOOR],
  ] as const)
    for (const id of ids(api.GetLineIDsWithType(model, code, true))) {
      const line = api.GetLine(model, id) as Line;
      const host = hostOf.get(id);
      list.push({
        guid: guidOf(id),
        kind,
        width: size(line["OverallWidth"]),
        height: size(line["OverallHeight"]),
        hostGuid: host === undefined ? null : guidOf(host),
        ...(kind === "door"
          ? {
              swing: swingOf(operation(line, id)),
              axes: planAxes(api, model, refs(line["ObjectPlacement"])[0]),
            }
          : {}),
      });
    }
  return list;
}

const hex = (c: number) =>
  Math.round(Math.min(1, Math.max(0, c)) * 255)
    .toString(16)
    .padStart(2, "0");

/**
 * Reads an IFC with an initialised web-ifc API (I0+I1). Throws with a German message for a
 * file that is too large, not IFC, or has too many triangles.
 */
export function readIfc(
  api: IfcAPI,
  bytes: Uint8Array,
  /** Progress for the import (docs/GROSSE_MODELLE.md, S4), e.g. "1.200 Bauteile gelesen". */
  progress?: (step: string) => void,
): IfcContent {
  if (bytes.length > IFC_FILE_LIMIT)
    throw new Error(`IFC zu groß (höchstens ${IFC_FILE_LIMIT_TEXT}).`);
  const head = new TextDecoder().decode(bytes.subarray(0, 64));
  if (!head.startsWith("ISO-10303-21"))
    throw new Error(
      "Keine IFC-Datei im Textformat (ISO-10303-21); IFC-ZIP und ifcXML bitte entpacken bzw. als .ifc speichern.",
    );
  const model = api.OpenModel(bytes, { COORDINATE_TO_ORIGIN: true });
  if (model < 0) throw new Error("IFC-Datei nicht lesbar.");
  progress?.("Geschosse und Beziehungen");
  try {
    const schema = api.GetModelSchema(model);
    const unitMetres = lengthUnit(api, model);
    const storeyIds = ids(api.GetLineIDsWithType(model, IFCBUILDINGSTOREY));
    const storeys = storeyIds.map((id) => {
      const s = api.GetLine(model, id) as Line;
      const name = value(s["Name"]),
        elevation = value(s["Elevation"]);
      return {
        name: typeof name === "string" && name ? name : `Geschoss ${id}`,
        elevation: typeof elevation === "number" ? elevation * unitMetres : 0,
      };
    });
    const storeyOf = storeyOfElements(api, model, storeyIds);
    const guidOf = (id: number) => {
      const g = value((api.GetLine(model, id) as Line)["GlobalId"]);
      return typeof g === "string" ? g : String(id);
    };
    const nameOf = (id: number) => {
      const n = value((api.GetLine(model, id) as Line)["Name"]);
      return typeof n === "string" ? n.slice(0, 200) : "";
    };
    const classOf = (id: number) => {
      const t = api.GetNameFromTypeCode(api.GetLineType(model, id));
      return pretty(t.startsWith("IFC") ? `Ifc${t.slice(3).toLowerCase()}` : t, t);
    };
    // Parts of a building element (not of a storey or space): their whole (K3).
    const spatial = new Set([
      "IfcBuildingStorey",
      "IfcSpace",
      "IfcBuilding",
      "IfcSite",
      "IfcProject",
    ]);
    const wholeOf = new Map<number, number>();
    for (const id of ids(api.GetLineIDsWithType(model, IFCRELAGGREGATES))) {
      const rel = api.GetLine(model, id) as Line;
      const whole = refs(rel["RelatingObject"])[0];
      if (whole === undefined || spatial.has(classOf(whole))) continue;
      for (const part of refs(rel["RelatedObjects"])) wholeOf.set(part, whole);
    }
    const openings = readOpenings(api, model, unitMetres, guidOf);
    const external = readExternal(api, model, guidOf);
    const parts: IfcPart[] = [];
    const types: Record<string, number> = {};
    let triangles = 0;
    let streamed = 0;
    api.StreamAllMeshes(model, (mesh) => {
      if (++streamed % 250 === 0)
        progress?.(`${streamed.toLocaleString("de-DE")} Bauteile gelesen`);
      const line = api.GetLine(model, mesh.expressID) as Line;
      const type = api.GetNameFromTypeCode(api.GetLineType(model, mesh.expressID));
      const name = type.startsWith("IFC") ? `Ifc${type.slice(3).toLowerCase()}` : type;
      const typeName = pretty(name, type);
      types[typeName] = (types[typeName] ?? 0) + 1;
      const guid = value(line["GlobalId"]);
      const storey = storeyOf(mesh.expressID);
      const byColour = new Map<string, { opacity: number; pos: number[]; idx: number[] }>();
      for (let g = 0; g < mesh.geometries.size(); g++) {
        const placed = mesh.geometries.get(g);
        const geometry = api.GetGeometry(model, placed.geometryExpressID);
        try {
          const v = api.GetVertexArray(geometry.GetVertexData(), geometry.GetVertexDataSize());
          const ix = api.GetIndexArray(geometry.GetIndexData(), geometry.GetIndexDataSize());
          triangles += ix.length / 3;
          if (triangles > IFC_MAX_TRIANGLES)
            throw new Error(
              `Zu viele Dreiecke (höchstens ${IFC_MAX_TRIANGLES.toLocaleString("de-DE")}).`,
            );
          const color = `#${hex(placed.color.x)}${hex(placed.color.y)}${hex(placed.color.z)}`;
          const opacity = Math.round(Math.min(1, Math.max(0.05, placed.color.w)) * 100) / 100;
          const key = `${color}|${opacity}`;
          let bucket = byColour.get(key);
          if (!bucket) byColour.set(key, (bucket = { opacity, pos: [], idx: [] }));
          const m = placed.flatTransformation;
          const base = bucket.pos.length / 3;
          for (let k = 0; k < v.length; k += 6) {
            const x = v[k]!,
              y = v[k + 1]!,
              z = v[k + 2]!;
            const wx = m[0]! * x + m[4]! * y + m[8]! * z + m[12]!;
            const wy = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!;
            const wz = m[2]! * x + m[6]! * y + m[10]! * z + m[14]!;
            bucket.pos.push(wx, -wz, wy);
          }
          for (const i of ix) bucket.idx.push(base + i);
        } finally {
          geometry.delete();
        }
      }
      for (const [key, bucket] of byColour)
        parts.push({
          guid: typeof guid === "string" ? guid : String(mesh.expressID),
          type: typeName,
          storey,
          color: key.split("|")[0]!,
          opacity: bucket.opacity,
          positions: Float32Array.from(bucket.pos),
          indices: Uint32Array.from(bucket.idx),
          name: nameOf(mesh.expressID),
          whole: wholeOf.has(mesh.expressID)
            ? {
                guid: guidOf(wholeOf.get(mesh.expressID)!),
                type: classOf(wholeOf.get(mesh.expressID)!),
                name: nameOf(wholeOf.get(mesh.expressID)!),
              }
            : null,
        });
    });
    // web-ifc turns the model to y up (x, z, -y) and, with COORDINATE_TO_ORIGIN, moves it by
    // the coordination matrix, known only once the geometry is read; the turn is undone above,
    // the move is kept as origin.
    const c = api.GetCoordinationMatrix(model);
    const origin = { x: -(c[12] ?? 0) + 0, y: (c[14] ?? 0) + 0, z: -(c[13] ?? 0) + 0 };
    return { schema, unitMetres, storeys, parts, origin, triangles, types, openings, external };
  } finally {
    api.CloseModel(model);
  }
}

/** "IFCWALLSTANDARDCASE" → "IfcWallStandardCase" for the classes users meet most. */
const CLASS_NAMES = [
  "WallStandardCase",
  "Wall",
  "Slab",
  "Roof",
  "Window",
  "Door",
  "Column",
  "Beam",
  "Stair",
  "StairFlight",
  "Railing",
  "Ramp",
  "RampFlight",
  "Covering",
  "CurtainWall",
  "Plate",
  "Member",
  "Footing",
  "Pile",
  "BuildingElementProxy",
  "FurnishingElement",
  "Furniture",
  "Space",
  "ElementAssembly",
  "FlowTerminal",
  "FlowSegment",
  "FlowFitting",
  "Site",
];
function pretty(fallback: string, upper: string) {
  const name = CLASS_NAMES.find((n) => `IFC${n.toUpperCase()}` === upper);
  return name ? `Ifc${name}` : fallback;
}
