import {
  samePattern,
  validatePatternRevisions,
  type PatternRevision,
} from "../../domain/elements/hatch/revision.ts";
import { validateProject, type Project } from "../../domain/project/schema.ts";
import { assertValidatedProjectSize, ownedStoreyBytes } from "../../interop/project-file/size.ts";
import { isOwnedProjectSnapshot, validatedInput } from "../../domain/project/owned-snapshot.ts";
/** Compatibility action for callers with an explicit, validated revision context. */
export function resolveHatchPatternRevisions(
  base: Project,
  current: Project,
  embedded: readonly PatternRevision[],
  available: readonly PatternRevision[],
) {
  const result = resolve(base, current, validatePatternRevisions(embedded), available);
  return { ...result, records: result.records as PatternRevision[] };
}

/** File opening and project History share the same resolution, without writing the library. */
export function resolveProjectHatchPatterns(
  base: Project,
  current: Project,
  available: readonly PatternRevision[],
) {
  return resolve(
    base,
    current,
    current.hatchPatterns.map((definition) => ({
      definition,
      revision: definition.revision,
    })),
    available,
  );
}

function resolve(
  base: Project,
  current: Project,
  embedded: readonly { definition: PatternRevision["definition"]; revision?: number | undefined }[],
  available: readonly PatternRevision[],
) {
  if (base !== current) throw new Error("Projekt wurde geändert. Musterabgleich erneut beginnen.");
  // An owned snapshot is already validated and immutable; it is only read here.
  const project = validatedInput(current),
    records = embedded,
    catalog = new Map(validatePatternRevisions(available).map((r) => [r.definition.id, r]));
  if (
    records.length !== project.hatchPatterns.length ||
    records.some(
      (r) =>
        !project.hatchPatterns.some(
          (p) =>
            p.id === r.definition.id &&
            samePattern(p, r.definition) &&
            (p.revision === undefined || p.revision === r.revision),
        ),
    )
  )
    throw new Error("Musterversionen passen nicht zum Projekt.");
  const updatedIds: string[] = [],
    conflicts: string[] = [],
    missingIds: string[] = [];
  const resolved = records.map((r) => {
    const candidate = catalog.get(r.definition.id);
    if (!candidate) {
      missingIds.push(r.definition.id);
      return r;
    }
    if (r.revision !== undefined && candidate.revision < r.revision) return r;
    if (candidate.revision === r.revision) {
      if (!samePattern(candidate.definition, r.definition)) conflicts.push(r.definition.id);
      return r;
    }
    updatedIds.push(r.definition.id);
    return candidate;
  });
  const next = updatedIds.length
    ? validateProject({
        ...project,
        hatchPatterns: resolved.map((r) => ({
          ...r.definition,
          ...(r.revision === undefined ? {} : { revision: r.revision }),
        })),
      })
    : current;
  // Both branches have passed full validation; preserve no-op object identity. Storeys of an
  // owned snapshot are deeply frozen, so their cached byte lengths stay true (every edit runs
  // through here; re-encoding 20 000 lines cost ~0.2 s, docs/DXF_IMPORT.md).
  assertValidatedProjectSize(next, isOwnedProjectSnapshot(next) ? ownedStoreyBytes : undefined);
  return { project: next, records: resolved, updatedIds, conflicts, missingIds };
}
