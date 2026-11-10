import type { TabLock } from "../../application/project-files/autosave.ts";

/**
 * Browser adapter for the per-project writer lock (docs/DATEISICHERHEIT.md, S5): Web Locks are
 * shared by all tabs of this origin and released by the browser when a tab closes or crashes.
 * Without Web Locks every tab may write as before (no lock, no false "other tab" message).
 */
export function browserTabLock(
  locks: LockManager | undefined = globalThis.navigator?.locks,
): TabLock {
  return {
    acquire(projectId) {
      if (!locks) return Promise.resolve({ release() {} });
      return new Promise((resolve, reject) => {
        void locks
          .request(`novikov-recovery-${projectId}`, { ifAvailable: true }, (lock) => {
            if (!lock) {
              resolve(null);
              return undefined;
            }
            // Held until release(): the promise returned here keeps the lock.
            return new Promise<void>((release) => resolve({ release: () => release() }));
          })
          .catch(reject);
      });
    },
  };
}

/** Ask the browser to keep the recovery store when space runs short (S6); false if refused. */
export async function requestPersistentStorage(
  storage: StorageManager | undefined = globalThis.navigator?.storage,
): Promise<boolean> {
  try {
    if (!storage?.persist) return false;
    if (await storage.persisted?.()) return true;
    return await storage.persist();
  } catch {
    return false;
  }
}

/** Used and available bytes of this origin, when the browser tells (S6). */
export async function browserStorageEstimate(
  storage: StorageManager | undefined = globalThis.navigator?.storage,
): Promise<{ usage?: number; quota?: number } | null> {
  try {
    return storage?.estimate ? await storage.estimate() : null;
  } catch {
    return null;
  }
}
