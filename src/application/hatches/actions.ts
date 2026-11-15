import { minOf } from "../../geometry/primitives/extent.ts";
import { sameProjectContent } from "../../domain/project/model-equality.ts";
import { storeyOf, replaceStorey } from "../../domain/storeys/access.ts";
import { patternSize } from "./pattern-size.ts";
import { samePattern } from "../../domain/elements/hatch/revision.ts";
import {
  validateHatchPattern,
  type HatchPatternDefinition,
} from "../../domain/elements/hatch/pattern.ts";
import {
  defaultHatchAppearance,
  patternRotationSchema,
  hatchPatternSizeSchema,
  type HatchPatternSize,
} from "../../domain/elements/hatch/model.ts";
import { validateLike, validatedInput } from "../../domain/project/owned-snapshot.ts";
import type { Project } from "../../domain/project/schema.ts";
import type { Hatch } from "../../domain/elements/hatch/model.ts";
import { commitProject } from "../history/project-history.ts";
import type { ProjectHistory } from "../history/project-history.ts";

export type HatchRequest = {
  projectId: string;
  patternDefinition?: HatchPatternDefinition | null | undefined;
  patternRotation?: number | undefined;
  patternSize?: HatchPatternSize | undefined;
} & (
  | {
      kind: "create";
      hatch: Omit<Hatch, "kind" | "layerId" | "background" | "contour"> &
        Partial<Pick<Hatch, "background" | "contour">> & { layerId?: string };
    }
  | {
      kind: "update";
      id: string;
      changes: Partial<
        Pick<
          Hatch,
          "points" | "fill" | "layerId" | "background" | "contour" | "pattern" | "areaDeduction"
        >
      >;
    }
);

/** UI and future text/voice adapters share this snapshot-bound preview/commit boundary. */
export function previewHatch(base: Project, current: Project, request: HatchRequest): Project {
  if (base !== current || request.projectId !== current.id)
    throw new Error("Das Projekt wurde geändert. Schraffurvorgang erneut beginnen.");
  const project = validatedInput(current);
  const hatches = storeyOf(project).hatches;
  if (request.kind === "update" && !hatches.some((h) => h.id === request.id))
    throw new Error("Die Schraffur existiert nicht mehr.");
  const definition = request.patternDefinition
    ? validateHatchPattern(request.patternDefinition)
    : null;
  const existing = definition && project.hatchPatterns.find((p) => p.id === definition.id);
  if (existing && !samePattern(existing, definition))
    throw new Error("Muster-ID hat eine andere Definition.");
  const source =
    request.kind === "create" ? request.hatch : hatches.find((h) => h.id === request.id)!;
  const assignment: { pattern?: Hatch["pattern"] } =
    request.patternDefinition === undefined
      ? {}
      : {
          pattern: definition
            ? {
                patternId: definition.id,
                ...patternSize(source.pattern),
                ...(source.pattern?.rotation === undefined
                  ? {}
                  : { rotation: source.pattern.rotation }),
                origin:
                  source.pattern?.patternId === definition.id
                    ? source.pattern.origin
                    : {
                        x: minOf(source.points.map((p) => p.x)),
                        y: minOf(source.points.map((p) => p.y)),
                      },
              }
            : null,
        };
  if (request.patternSize !== undefined) {
    const pattern =
      request.patternDefinition !== undefined
        ? assignment.pattern
        : request.kind === "update" && request.changes.pattern !== undefined
          ? request.changes.pattern
          : source.pattern;
    if (!pattern) throw new Error("Zuerst ein Schraffurmuster wählen.");
    const size = hatchPatternSizeSchema.parse(request.patternSize);
    assignment.pattern = {
      patternId: pattern.patternId,
      origin: pattern.origin,
      ...(pattern.rotation === undefined ? {} : { rotation: pattern.rotation }),
      ...size,
    };
  }
  if (request.patternRotation !== undefined) {
    const pattern =
      assignment.pattern !== undefined
        ? assignment.pattern
        : request.kind === "update" && request.changes.pattern !== undefined
          ? request.changes.pattern
          : source.pattern;
    if (!pattern) throw new Error("Zuerst ein Schraffurmuster wählen.");
    if (!patternRotationSchema.safeParse(request.patternRotation).success)
      throw new Error("Musterwinkel muss zwischen 0 und 360 Grad liegen.");
    const rotation = request.patternRotation % 360;
    const { rotation: _previous, ...unrotated } = pattern;
    assignment.pattern = rotation === 0 ? unrotated : { ...pattern, rotation };
  }
  const next = validateLike(current, {
    ...replaceStorey(project, {
      ...storeyOf(project),
      hatches:
        request.kind === "create"
          ? [
              ...hatches,
              {
                ...defaultHatchAppearance,
                layerId: project.defaultLayerIds.line,
                ...request.hatch,
                ...assignment,
                kind: "hatch",
              },
            ]
          : hatches.map((h) => {
              if (h.id !== request.id) return h;
              const next = { ...h, ...request.changes, ...assignment, id: h.id, kind: h.kind };
              // Absent means no deduction; an explicit undefined removes it (R6).
              if ("areaDeduction" in request.changes && !request.changes.areaDeduction)
                delete next.areaDeduction;
              return next;
            }),
    }),
    hatchPatterns:
      definition && !existing ? [...project.hatchPatterns, definition] : project.hatchPatterns,
  });
  return sameProjectContent(next, project) ? current : next;
}

export function commitHatch(
  history: ProjectHistory,
  base: Project,
  request: HatchRequest,
): ProjectHistory {
  return commitProject(history, previewHatch(base, history.present, request));
}
