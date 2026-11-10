import test from "node:test";
import assert from "node:assert/strict";
import { storeyOf, replaceStorey } from "../../domain/storeys/access.ts";
import { createExampleProject } from "../../components/cad/bim-view.ts";
import {
  createAutosaveController,
  TAB_LOCK_RETRY_MS,
  type AutosaveState,
  type RecoveryTimer,
  type TabLock,
} from "./autosave.ts";
import type { RecoveryCatalog } from "./recovery-catalog.ts";
import { ensureDocumentFolder } from "../views/documents.ts";
import {
  describeRecoveryError,
  OTHER_TAB_MESSAGE,
  projectFileName,
  RECOVERY_RETRY_DELAYS_MS,
} from "./save-state.ts";
import { hasUnsavedChanges } from "./unsaved-changes.ts";

const project = ensureDocumentFolder(createExampleProject());
const changed = (height: number) =>
  replaceStorey(project, {
    ...storeyOf(project),
    walls: storeyOf(project).walls.map((w) => ({ ...w, height })),
  });
async function flush() {
  for (let i = 0; i < 80; i++) await Promise.resolve();
}

test("file name: project name, date and time; forbidden characters removed (S2)", () => {
  const now = new Date(2026, 10, 10, 9, 5);
  assert.equal(projectFileName({}, now), "Projekt_2026-11-10_0905.json");
  assert.equal(
    projectFileName({ projectInfo: { name: "Rauchstraße 60 Hamburg" } }, now),
    "Rauchstraße 60 Hamburg_2026-11-10_0905.json",
  );
  assert.equal(
    projectFileName({ projectInfo: { name: 'Haus: "A/B" <neu>?.. ' } }, now),
    "Haus A B neu_2026-11-10_0905.json",
  );
  assert.equal(projectFileName({ projectInfo: { name: "x".repeat(200) } }, now).length, 80 + 21);
});

test("unsaved: content differs from the saved model; undo back counts as saved (S1)", () => {
  assert.equal(hasUnsavedChanges(project, project), false);
  assert.equal(hasUnsavedChanges(project, changed(3.5)), true);
  // A structurally equal copy is the same content.
  assert.equal(hasUnsavedChanges(project, structuredClone(project)), false);
});

test("recovery errors read in German; storage full names the figures (S6)", () => {
  const quota = Object.assign(new Error("The quota has been exceeded."), {
    name: "QuotaExceededError",
  });
  assert.match(
    describeRecoveryError(quota, { usage: 300 * 1048576, quota: 320 * 1048576 }),
    /Speicher voll.*belegt 300 MB von 320 MB/,
  );
  assert.match(describeRecoveryError(new Error("Recovery revision conflict")), /anderer Tab/);
  assert.equal(describeRecoveryError(new Error("Etwas anderes")), "Etwas anderes");
});

// --- Autosave with retry and tab lock --------------------------------------------------
function clock() {
  const jobs = new Map<() => void, number>();
  const port: RecoveryTimer = {
    schedule(callback, delay) {
      jobs.set(callback, delay);
      return () => {
        jobs.delete(callback);
      };
    },
  };
  return {
    port,
    jobs,
    delays: () => [...jobs.values()],
    async fire() {
      const work = [...jobs.keys()];
      jobs.clear();
      work.forEach((f) => f());
      await flush();
    },
  };
}
function memory() {
  const records = new Map<string, string>();
  let writes = 0;
  let failure: Error | null = null;
  const catalog: RecoveryCatalog = {
    legacy: {
      read: async () => null,
      replace: async () => {
        throw new Error("unused");
      },
    },
    list: async () => [],
    project: (id) => ({
      read: async () => records.get(id) ?? null,
      replace: async (expected, next) => {
        if (failure) throw failure;
        if ((records.get(id) ?? null) !== expected) throw new Error("another writer");
        records.set(id, next);
        writes++;
      },
    }),
  };
  return {
    catalog,
    writes: () => writes,
    failWith(error: Error | null) {
      failure = error;
    },
  };
}
function lock(free: { value: boolean }) {
  let held = 0;
  const port: TabLock = {
    acquire: async () => {
      if (!free.value) return null;
      held++;
      return {
        release() {
          held--;
        },
      };
    },
  };
  return { port, held: () => held };
}

test("a failed automatic save retries after 5 s, 30 s, then every 2 min (S6)", async () => {
  const store = memory(),
    timer = clock(),
    states: AutosaveState[] = [];
  const controller = createAutosaveController(
    store.catalog,
    (s) => states.push(s),
    timer.port,
    true,
    undefined,
    { retryDelays: RECOVERY_RETRY_DELAYS_MS },
  );
  controller.update(project, 0);
  await flush();
  store.failWith(Object.assign(new Error("quota exceeded"), { name: "QuotaExceededError" }));
  controller.update(changed(4), 0);
  await timer.fire(); // the regular 2 s save fails
  assert.match(states.at(-1)!.error!, /Speicher voll/);
  assert.deepEqual(timer.delays(), [5_000]);
  await timer.fire();
  assert.deepEqual(timer.delays(), [30_000]);
  await timer.fire();
  assert.deepEqual(timer.delays(), [120_000]);
  await timer.fire();
  assert.deepEqual(timer.delays(), [120_000]);
  // Space freed: the next retry writes and clears the error.
  store.failWith(null);
  await timer.fire();
  assert.equal(store.writes(), 1);
  assert.equal(states.at(-1)!.error, null);
  assert.equal(timer.jobs.size, 0);
  controller.dispose();
});

test("a revision conflict is never retried on its own (S5)", async () => {
  const store = memory(),
    timer = clock(),
    states: AutosaveState[] = [];
  const controller = createAutosaveController(
    store.catalog,
    (s) => states.push(s),
    timer.port,
    true,
    undefined,
    { retryDelays: RECOVERY_RETRY_DELAYS_MS },
  );
  controller.update(project, 0);
  await flush();
  store.failWith(new Error("Recovery revision conflict"));
  controller.update(changed(4), 0);
  await timer.fire();
  assert.match(states.at(-1)!.error!, /anderer Tab/);
  assert.equal(timer.jobs.size, 0);
  controller.dispose();
});

test("another tab holds the project: no write, wait, then continue once it is free (S5)", async () => {
  const store = memory(),
    timer = clock(),
    states: AutosaveState[] = [],
    free = { value: false },
    tabs = lock(free);
  const controller = createAutosaveController(
    store.catalog,
    (s) => states.push(s),
    timer.port,
    true,
    undefined,
    { lock: tabs.port, retryDelays: RECOVERY_RETRY_DELAYS_MS },
  );
  controller.update(project, 0);
  await flush();
  controller.update(changed(4), 0);
  await timer.fire();
  assert.equal(states.at(-1)!.error, OTHER_TAB_MESSAGE);
  assert.equal(store.writes(), 0);
  assert.deepEqual(timer.delays(), [TAB_LOCK_RETRY_MS]);
  await assert.rejects(() => controller.saveNow(), /anderen Tab/);
  // The other tab closes.
  free.value = true;
  await timer.fire();
  assert.equal(store.writes(), 1);
  assert.equal(states.at(-1)!.error, null);
  assert.equal(tabs.held(), 1);
  // Switching off or closing releases the project for other tabs.
  controller.setEnabled(false);
  assert.equal(tabs.held(), 0);
  controller.setEnabled(true);
  controller.update(changed(5), 0);
  await timer.fire();
  assert.equal(tabs.held(), 1);
  controller.dispose();
  assert.equal(tabs.held(), 0);
});
