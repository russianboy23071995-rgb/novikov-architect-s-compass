import type { Project } from "../../domain/project/schema.ts";
import {
  migrateLegacyRecovery,
  prepareCatalogV2Writer,
  type RecoveryCatalog,
} from "./recovery-catalog.ts";
import { prepareRecoveryWriter } from "./recovery.ts";
import { sameRecoveryContent } from "./recovery-status.ts";
import { describeRecoveryError, isRecoveryConflict, OTHER_TAB_MESSAGE } from "./save-state.ts";

export const AUTOSAVE_DELAY_MS = 2000;
export type AutosaveState = {
  enabled: boolean;
  busy: boolean;
  error: string | null;
  startupPending?: boolean;
};
export interface RecoveryTimer {
  schedule(callback: () => void, delay: number): () => void;
}
/**
 * One writer per project across browser tabs (docs/DATEISICHERHEIT.md, S5). `acquire` resolves
 * null while another tab holds the project; the holder keeps it until `release`.
 */
export interface TabLock {
  acquire(projectId: string): Promise<{ release(): void } | null>;
}
export type AutosaveOptions = {
  lock?: TabLock;
  /** Automatic retry after a failed save (S6); without it a failure pauses until a manual save. */
  retryDelays?: readonly number[];
  /** Used storage and quota for a readable "storage full" message. */
  storageEstimate?: () => Promise<{ usage?: number; quota?: number } | null>;
};
/** While another tab holds the project, check again this often whether it was closed. */
export const TAB_LOCK_RETRY_MS = 10_000;
class OtherTabError extends Error {}
const timer: RecoveryTimer = {
  schedule(callback, delay) {
    const id = setTimeout(callback, delay);
    return () => clearTimeout(id);
  },
};

/** Holds an optimistic revision from activation, not from just before each write. */
async function prepareLease(catalog: RecoveryCatalog, id: string) {
  if (catalog.v2) return prepareCatalogV2Writer(catalog, id);
  await migrateLegacyRecovery(catalog);
  return prepareRecoveryWriter(catalog.project(id), id);
}

/** One serial writer for manual and automatic snapshots; no pointer/draft state enters here. */
export function createAutosaveController(
  catalog: RecoveryCatalog,
  notify: (state: AutosaveState) => void,
  clock: RecoveryTimer = timer,
  initialPreference?: boolean,
  onV2Committed?: () => void,
  options: AutosaveOptions = {},
) {
  let state: AutosaveState = { enabled: false, busy: false, error: null };
  let held: { projectId: string; handle: { release(): void } } | undefined;
  let cancelRetry: (() => void) | undefined;
  let retries = 0;
  let preference = initialPreference;
  let project: Project | undefined;
  let context: unknown;
  let generation = 0;
  let disposed = false;
  let cancelTimer: (() => void) | undefined;
  let lease: Promise<Awaited<ReturnType<typeof prepareLease>>> | undefined;
  function publish(patch: Partial<AutosaveState>) {
    state = { ...state, ...patch };
    if (!disposed) notify(state);
  }
  function cancel() {
    cancelTimer?.();
    cancelTimer = undefined;
  }
  function stopRetry() {
    cancelRetry?.();
    cancelRetry = undefined;
    retries = 0;
  }
  function releaseLock() {
    held?.handle.release();
    held = undefined;
  }
  /** True when this tab may write the project; a newly won lock also refreshes the lease. */
  async function ensureLock(id: string) {
    if (!options.lock) return true;
    if (held?.projectId === id) return true;
    releaseLock();
    const handle = await options.lock.acquire(id);
    if (!handle) return false;
    if (disposed || project?.id !== id) {
      handle.release();
      return false;
    }
    held = { projectId: id, handle };
    // Another tab may have written while this one waited: start from the stored revision.
    lease = acquire();
    return true;
  }
  function scheduleRetry(delay: number) {
    cancelRetry?.();
    cancelRetry = clock.schedule(() => {
      cancelRetry = undefined;
      if (disposed || !state.enabled || state.startupPending || !project) return;
      lease = held || !options.lock ? acquire() : lease;
      void save(false, true).catch(() => {});
    }, delay);
  }
  function schedule() {
    cancel();
    if (!state.enabled || state.busy || state.error || state.startupPending || !project || disposed)
      return;
    cancelTimer = clock.schedule(() => {
      cancelTimer = undefined;
      void save(false).catch(() => {});
    }, AUTOSAVE_DELAY_MS);
  }
  function acquire() {
    const result = prepareLease(catalog, project!.id);
    // Preparation may fail before the first timer fires; save() reports the failure without retry.
    void result.catch(() => {});
    return result;
  }
  async function save(manual: boolean, retry = false) {
    if (disposed || !project) throw new Error("Kein aktives Projekt.");
    if (state.startupPending)
      throw new Error(
        "Bitte zuerst den Wiederherstellungsstand wählen oder ausdrücklich weiterarbeiten.",
      );
    if (state.busy) throw new Error("Eine lokale Sicherung läuft bereits.");
    cancel();
    const captured = project,
      epoch = generation;
    const current = () => !disposed && epoch === generation;
    publish({ busy: true });
    try {
      if (!(await ensureLock(captured.id))) throw new OtherTabError(OTHER_TAB_MESSAGE);
      if (!current()) throw new Error("Projekt oder Autosicherung wurde gewechselt.");
      if (manual && state.error) lease = state.enabled ? acquire() : undefined;
      const active = await (lease ?? acquire());
      if (!current()) throw new Error("Projekt oder Autosicherung wurde gewechselt.");
      if (!manual && active.project && sameRecoveryContent(captured, active.project)) {
        if (retry && current()) {
          stopRetry();
          publish({ error: null });
        }
        return null;
      }
      const result = await active.save(captured, current);
      if (current()) {
        stopRetry();
        publish({ error: null });
        if (catalog.v2) {
          try {
            onV2Committed?.();
          } catch {
            /* Maintenance cannot invalidate a committed save. */
          }
        }
      }
      return result;
    } catch (error) {
      if (current()) {
        const quota =
          options.storageEstimate && /quota/i.test(String((error as Error)?.name ?? "") + error)
            ? await options.storageEstimate().catch(() => null)
            : null;
        publish({
          error:
            error instanceof OtherTabError ? error.message : describeRecoveryError(error, quota),
        });
        // S5/S6: wait for the other tab, otherwise retry after 5 s, 30 s, then every 2 min.
        // A revision conflict is never retried on its own: it could overwrite another writer.
        if (error instanceof OtherTabError) scheduleRetry(TAB_LOCK_RETRY_MS);
        else if (options.retryDelays?.length && !isRecoveryConflict(error) && current()) {
          const delays = options.retryDelays;
          scheduleRetry(delays[Math.min(retries, delays.length - 1)]!);
          retries++;
        }
      }
      throw error;
    } finally {
      publish({ busy: false });
      // A committed old-context write remains bound to its captured ID, never to the new project.
      // Requeue only changes made during this operation, not an unchanged snapshot forever.
      if (project !== captured || !current()) schedule();
    }
  }
  return {
    setStartupPending(pending: boolean) {
      if (disposed || !!state.startupPending === pending) return;
      generation++;
      cancel();
      if (pending) stopRetry();
      publish({ startupPending: pending });
      if (!pending) schedule();
    },
    update(next: Project, nextContext: unknown) {
      if (disposed) return;
      const switched = !project || next.id !== project.id || context !== nextContext;
      const changed = next !== project;
      project = next;
      context = nextContext;
      if (switched) {
        generation++;
        cancel();
        stopRetry();
        if (held && held.projectId !== next.id) releaseLock();
        lease = undefined;
        publish({ enabled: preference ?? false, error: null });
        if (state.enabled) {
          lease = acquire();
          schedule();
        }
      } else if (changed) schedule();
    },
    setEnabled(enabled: boolean) {
      if (disposed || !project) return;
      if (initialPreference !== undefined) preference = enabled;
      if (enabled === state.enabled) return;
      generation++;
      cancel();
      stopRetry();
      if (!enabled) releaseLock();
      lease = undefined;
      publish({ enabled, error: null });
      if (enabled) {
        lease = acquire();
        schedule();
      }
    },
    saveNow: () => save(true),
    dispose() {
      disposed = true;
      generation++;
      cancel();
      stopRetry();
      releaseLock();
    },
  };
}
