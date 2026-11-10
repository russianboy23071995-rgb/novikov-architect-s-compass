import type { Project } from "../../domain/project/schema.ts";
import type { RecoveryCheckpointV2, RecoverySnapshotV2 } from "./recovery-v2.ts";

/**
 * Staggered recovery states (docs/DATEISICHERHEIT.md, S4/S3): besides the current state and its
 * immediate predecessor, a project keeps up to ten older states – one per 15 minutes of work and
 * one before each risky step – so a valid but wrong model (mass delete, wrong file opened) does
 * not wipe out every way back within seconds.
 */
export const CHECKPOINT_INTERVAL_MS = 15 * 60_000;
export const CHECKPOINT_LIMIT = 10;
/** A drop of at least this many elements and this share counts as "deleting many elements". */
export const MASS_DELETE = { elements: 10, share: 0.2 } as const;

export type CheckpointReason = RecoveryCheckpointV2["reason"];
export const CHECKPOINT_REASON_TEXT: Record<CheckpointReason, string> = {
  interval: "Zwischenstand",
  "before-replace": "vor Öffnen oder Wiederherstellen",
  "before-delete": "vor dem Löschen vieler Elemente",
};

/** Elements of all storeys: every array of a storey counts its entries. */
export function projectElementCount(project: Pick<Project, "storeys">): number {
  let count = 0;
  for (const storey of project.storeys)
    for (const value of Object.values(storey)) if (Array.isArray(value)) count += value.length;
  return count;
}

export function isMassDelete(before: number, after: number): boolean {
  const removed = before - after;
  return removed >= MASS_DELETE.elements && removed >= before * MASS_DELETE.share;
}

/**
 * The checkpoints after publishing `current`. `replaced` is the stored state this save replaces;
 * it is kept when `replacing` (first save after opening a file, restoring, or a new session) or
 * when the save removes many elements. An interval checkpoint keeps the new state itself once the
 * newest checkpoint is 15 minutes old. Oldest first; at most ten.
 */
export function nextCheckpoints(
  existing: readonly RecoveryCheckpointV2[],
  current: RecoverySnapshotV2,
  replaced: RecoverySnapshotV2 | undefined,
  why: { replacing: boolean; massDelete: boolean },
): RecoveryCheckpointV2[] {
  const list = [...existing];
  const has = (snapshot: RecoverySnapshotV2) => list.some((c) => c.savedAt === snapshot.savedAt);
  if (replaced && (why.replacing || why.massDelete) && !has(replaced))
    list.push({ ...replaced, reason: why.replacing ? "before-replace" : "before-delete" });
  const newest = list.at(-1);
  if (
    !has(current) &&
    (!newest || Date.parse(current.savedAt) - Date.parse(newest.savedAt) >= CHECKPOINT_INTERVAL_MS)
  )
    list.push({ ...current, reason: "interval" });
  return list.slice(-CHECKPOINT_LIMIT);
}
