import { z } from "zod";
import { validateSimplePolygon } from "../../../geometry/polygons/simple-polygon.ts";

export const MAX_HATCH_POINTS = 10000;

/** A model-space 2D filled contour; metres, no volume, holes or pattern definition yet. */
const hatchBaseSchema = z
  .object({
    id: z.string().trim().min(1),
    kind: z.literal("hatch"),
    layerId: z.string().trim().min(1),
    points: z
      .array(z.object({ x: z.number().finite(), y: z.number().finite() }).strict())
      .min(3)
      .max(MAX_HATCH_POINTS),
    fill: z
      .object({
        color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        opacity: z.number().finite().min(0).max(1),
      })
      .strict(),
  })
  .strict();

const validateContour = (hatch: { points: { x: number; y: number }[] }, ctx: z.RefinementCtx) => {
  const result = validateSimplePolygon(hatch.points);
  if (!result.valid)
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["points"],
      message: `Invalid hatch contour: ${result.reason} (${result.indices.join(", ")})`,
    });
};

export const legacyHatchSchema = hatchBaseSchema.superRefine(validateContour);
const paintSchema = z
  .object({ visible: z.boolean(), color: z.string().regex(/^#[0-9a-fA-F]{6}$/) })
  .strict();
export const defaultHatchAppearance = {
  background: { visible: false, color: "#ffffff" },
  contour: { visible: false, color: "#64748b" },
};
export const solidHatchSchema = hatchBaseSchema
  .extend({ background: paintSchema, contour: paintSchema })
  .superRefine(validateContour);
const legacyPatternApplicationSchema = z
  .object({
    patternId: z.string().trim().min(1),
    mode: z.literal("model"),
    origin: z.object({ x: z.number().finite(), y: z.number().finite() }).strict(),
  })
  .strict();
export const hatchV12Schema = hatchBaseSchema
  .extend({
    background: paintSchema,
    contour: paintSchema,
    pattern: legacyPatternApplicationSchema.nullable().optional(),
  })
  .superRefine(validateContour);
export const patternRotationSchema = z.number().finite().min(0).max(360);
export const hatchV15ApplicationSchema = legacyPatternApplicationSchema.extend({
  // Degrees counter-clockwise around the application origin; omission means 0.
  rotation: patternRotationSchema.optional(),
});
export const hatchV15Schema = hatchBaseSchema
  .extend({
    background: paintSchema,
    contour: paintSchema,
    pattern: hatchV15ApplicationSchema.nullable().optional(),
  })
  .superRefine(validateContour);
export type Hatch = z.infer<typeof hatchSchema>;

export const hatchPatternSizeSchema = z.discriminatedUnion("mode", [
  z
    .object({
      mode: z.literal("model"),
      modelWidthMetres: z.number().finite().positive().optional(),
    })
    .strict(),
  z.object({ mode: z.literal("paper"), paperWidthMetres: z.number().finite().positive() }).strict(),
]);
export type HatchPatternSize = z.infer<typeof hatchPatternSizeSchema>;
const commonApplication = hatchV15ApplicationSchema.omit({ mode: true });
export const hatchPatternApplicationSchema = z.union([
  commonApplication.extend({
    mode: z.literal("model"),
    modelWidthMetres: z.number().finite().positive().optional(),
  }),
  commonApplication.extend({
    mode: z.literal("paper"),
    paperWidthMetres: z.number().finite().positive(),
  }),
]);
/** Share of the covered room area a hatch takes off, in percent (docs/RAUMLISTE.md, R6). */
export const HATCH_DEDUCTION = { min: 1, max: 100, initial: 100 } as const;
/**
 * What a hatch takes off (docs/WOFLV_SCHNITTSTELLE.md, WS3, schema 75): its name in the list, its
 * short name in a schedule and the share it starts with. Absent kind = „Schraffurabzug“.
 */
export const HATCH_DEDUCTION_KINDS = [
  { id: "chimney", name: "Schornstein, Pfeiler, Säule", short: "Schornstein", percent: 100 },
  { id: "lining", name: "Vormauerung, Verkleidung", short: "Vormauerung", percent: 100 },
  { id: "niche", name: "Tür- oder Fensternische", short: "Nische", percent: 100 },
  { id: "stair", name: "Treppe (mehr als drei Steigungen)", short: "Treppe", percent: 100 },
  { id: "height_1_2", name: "Raumhöhe 1 m bis unter 2 m", short: "Höhe 1–2 m", percent: 50 },
  { id: "height_below_1", name: "Raumhöhe unter 1 m", short: "Höhe unter 1 m", percent: 100 },
  { id: "other", name: "Sonstige (mit Bezeichnung)", short: "Sonstiger Abzug", percent: 100 },
] as const;
export type HatchDeductionKind = (typeof HATCH_DEDUCTION_KINDS)[number]["id"];
/** The name of a deduction without a kind of its own (files before schema 75). */
export const HATCH_DEDUCTION_LABEL = "Schraffurabzug";
const HATCH_DEDUCTION_KIND_IDS = HATCH_DEDUCTION_KINDS.map((k) => k.id) as [
  HatchDeductionKind,
  ...HatchDeductionKind[],
];
export const hatchAreaDeductionSchema = z
  .object({
    percent: z.number().finite().min(HATCH_DEDUCTION.min).max(HATCH_DEDUCTION.max),
    kind: z.enum(HATCH_DEDUCTION_KIND_IDS).optional(),
    label: z.string().trim().min(1).max(120).optional(),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.kind === "other" && !value.label)
      context.addIssue({
        code: "custom",
        path: ["label"],
        message: "Ein sonstiger Abzug braucht eine Bezeichnung.",
      });
  });
/** The note on a selected deducting hatch: „Abzug · Schornstein · 100 %“. */
export function hatchDeductionHint(value: {
  percent: number;
  kind?: HatchDeductionKind | undefined;
  label?: string | undefined;
}): string {
  return `Abzug · ${hatchDeductionLabel(value)} · ${value.percent.toLocaleString("de-DE")} %`;
}
/** How a deduction is named in the room list: its own label, else the short name of its kind. */
export function hatchDeductionLabel(value: {
  kind?: HatchDeductionKind | undefined;
  label?: string | undefined;
}): string {
  return (
    value.label ??
    HATCH_DEDUCTION_KINDS.find((k) => k.id === value.kind)?.short ??
    HATCH_DEDUCTION_LABEL
  );
}
const currentHatchObject = hatchBaseSchema.extend({
  background: paintSchema,
  contour: paintSchema,
  pattern: hatchPatternApplicationSchema.nullable().optional(),
  // Schema 74: „Abziehen von Raumfläche“ for the simplified room list; absent = no deduction.
  // Schema 75: with its kind and label (docs/WOFLV_SCHNITTSTELLE.md, WS3).
  areaDeduction: hatchAreaDeductionSchema.optional(),
});
export const hatchV18Schema = currentHatchObject.superRefine(validateContour);
export const hatchV19Schema = currentHatchObject
  .extend({ documentId: z.string().trim().min(1).optional() })
  .superRefine(validateContour);

export const hatchSchema = hatchV18Schema;
