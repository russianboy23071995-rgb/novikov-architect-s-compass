import { z } from "zod";
import { isCanonicalBase64 } from "../reference/base64.ts";

/**
 * An IFC file as a reference (docs/IFC_REFERENZ.md, I2): triangles of the foreign model, not
 * editable, shown in 3D and cut in the plan. The triangles are stored once as a frozen mesh
 * handle (base64 of little-endian 32-bit numbers), so that edits, undo and saving share them
 * instead of copying or checking them again.
 */

const id = z.string().trim().min(1);
const finite = z.number().finite();
const point3 = z.object({ x: finite, y: finite, z: finite }).strict();

/** Most triangles of one reference (I2): about 96 MB of drawing data in 3D. */
export const IFC_REFERENCE_MAX_TRIANGLES = 1_000_000;
/** Least opacity of a reference; fainter would hide it. */
export const MIN_IFC_OPACITY = 0.05;

const base64Bytes = (value: string) =>
  (value.length / 4) * 3 - (value.endsWith("==") ? 2 : value.endsWith("=") ? 1 : 0);

const partSchema = z
  .object({
    /** GlobalId of the element. */
    guid: z.string().min(1).max(64),
    /** IFC class, e.g. "IfcWall". */
    type: z.string().min(1).max(64),
    /** Index into the reference's storeys; null when the element belongs to none. */
    storey: z.number().int().min(0).nullable(),
    color: z.string().regex(/^#[0-9a-f]{6}$/),
    opacity: z.number().min(MIN_IFC_OPACITY).max(1),
    /** First index and count in the mesh's index list; whole triangles. */
    start: z.number().int().min(0),
    count: z.number().int().min(3),
  })
  .strict();

const meshStorageSchema = z
  .object({
    /** Float32 x, y, z per vertex, metres, relative to the reference's origin. */
    positions: z
      .string()
      .max(64 * 1024 * 1024)
      .refine(isCanonicalBase64, "Invalid canonical base64"),
    /** Uint32 vertex indices, three per triangle. */
    indices: z
      .string()
      .max(32 * 1024 * 1024)
      .refine(isCanonicalBase64, "Invalid canonical base64"),
    parts: z.array(partSchema).min(1).max(500_000),
  })
  .strict()
  .superRefine((mesh, ctx) => {
    const positionBytes = base64Bytes(mesh.positions),
      indexBytes = base64Bytes(mesh.indices);
    const fail = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message });
    if (positionBytes % 12 !== 0) return fail("IFC-Punkte unvollständig.");
    if (indexBytes % 12 !== 0) return fail("IFC-Dreiecke unvollständig.");
    const indexCount = indexBytes / 4;
    if (indexCount / 3 > IFC_REFERENCE_MAX_TRIANGLES)
      return fail("Zu viele Dreiecke in der IFC-Referenz.");
    for (const part of mesh.parts)
      if (part.start % 3 !== 0 || part.count % 3 !== 0 || part.start + part.count > indexCount)
        return fail("IFC-Teil außerhalb der Dreiecke.");
  });

export type IfcMesh = z.infer<typeof meshStorageSchema>;
export type IfcMeshPart = z.infer<typeof partSchema>;

const verifiedMeshes = new WeakSet<object>();
const decoded = new WeakMap<object, { positions: Float32Array; indices: Uint32Array }>();

/**
 * Own, check and freeze a mesh once: storage form, and every index within the vertices. The
 * decoded arrays are kept for drawing (ifcMeshArrays).
 */
export function createIfcMeshHandle(value: unknown): IfcMesh {
  if (typeof value === "object" && value !== null && verifiedMeshes.has(value))
    return value as IfcMesh;
  const parsed = meshStorageSchema.parse(value);
  const arrays = {
    positions: new Float32Array(base64ToBytes(parsed.positions).buffer),
    indices: new Uint32Array(base64ToBytes(parsed.indices).buffer),
  };
  const vertices = arrays.positions.length / 3;
  for (const i of arrays.indices)
    if (i >= vertices) throw new Error("IFC-Dreieck verweist auf einen fehlenden Punkt.");
  if (!arrays.positions.every(Number.isFinite)) throw new Error("IFC-Punkt nicht endlich.");
  const mesh = Object.freeze({
    ...parsed,
    parts: Object.freeze(parsed.parts.map((p) => Object.freeze(p))),
  }) as IfcMesh;
  verifiedMeshes.add(mesh);
  decoded.set(mesh, arrays);
  return mesh;
}

/** Checked meshes pass as they are; anything else is checked into a new handle. */
export const ifcMeshSchema = z.union([
  z.custom<IfcMesh>((v) => typeof v === "object" && v !== null && verifiedMeshes.has(v)),
  meshStorageSchema.transform((m, ctx) => {
    try {
      return createIfcMeshHandle(m);
    } catch (e) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: (e as Error).message });
      return z.NEVER;
    }
  }),
]);

/** Positions and indices of a checked mesh. */
export function ifcMeshArrays(mesh: IfcMesh) {
  const arrays = decoded.get(mesh);
  if (!arrays) throw new Error("Unchecked IFC mesh");
  return arrays;
}

export const ifcReferenceSchema = z
  .object({
    id,
    kind: z.literal("ifc-reference"),
    layerId: id,
    /** File name, shown in lists. */
    name: z.string().trim().min(1).max(200),
    /** IFC schema of the file, e.g. "IFC4". */
    schema: z.string().max(32),
    /** Where the mesh's zero lies in the file's own coordinates (metres). */
    origin: point3,
    /** Model point where the mesh's zero lies. */
    placement: point3,
    opacity: z.number().min(MIN_IFC_OPACITY).max(1),
    storeys: z.array(z.object({ name: z.string().max(200), elevation: finite }).strict()).max(1000),
    mesh: ifcMeshSchema,
  })
  .strict();
export type IfcReference = z.infer<typeof ifcReferenceSchema>;

/** Characters of stored triangle data, for the file size (docs/IFC_REFERENZ.md, I2). */
export function ifcMeshStorageLength(mesh: IfcMesh): number {
  return mesh.positions.length + mesh.indices.length;
}

// --- base64 of binary data --------------------------------------------------------------
const CHUNK = 0x8000;
export function bytesToBase64(bytes: Uint8Array): string {
  let text = "";
  for (let i = 0; i < bytes.length; i += CHUNK)
    text += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  return btoa(text);
}
export function base64ToBytes(value: string): Uint8Array {
  const text = atob(value);
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return bytes;
}
