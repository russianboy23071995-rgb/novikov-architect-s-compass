import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../projects/create.ts";
import { addWall } from "../walls/actions.ts";
import { createBoundedRecoveryCodec } from "../../interop/project-file/recovery-codec.ts";
import {
  CHECKPOINT_LIMIT,
  isMassDelete,
  nextCheckpoints,
  projectElementCount,
} from "./checkpoints.ts";
import {
  listRecoveryCheckpoints,
  readRecoveryCheckpoint,
  type RecoveryCatalog,
} from "./recovery-catalog.ts";
import { prepareRecoveryV2Writer } from "./recovery-v2-writer.ts";
import type { RecoveryRecordV2, RecoverySnapshotV2 } from "./recovery-v2.ts";
import type { Project } from "../../domain/project/schema.ts";
import { storeyOf } from "../../domain/storeys/access.ts";

const snap = (minutes: number): RecoverySnapshotV2 => ({
  savedAt: new Date(Date.UTC(2026, 10, 10, 8, minutes)).toISOString(),
  document: { model: {} as RecoverySnapshotV2["document"]["model"], blobs: {} },
});

test("policy: interval every 15 min, before replace and mass delete, at most ten (S4)", () => {
  // First save: the state itself is the first checkpoint.
  let list = nextCheckpoints([], snap(0), undefined, { replacing: false, massDelete: false });
  assert.deepEqual(
    list.map((c) => c.reason),
    ["interval"],
  );
  // 10 min later: nothing; 15 min after the newest: the next interval state.
  list = nextCheckpoints(list, snap(10), snap(0), { replacing: false, massDelete: false });
  assert.equal(list.length, 1);
  list = nextCheckpoints(list, snap(15), snap(10), { replacing: false, massDelete: false });
  assert.deepEqual(
    list.map((c) => c.savedAt),
    [snap(0).savedAt, snap(15).savedAt],
  );
  // Opening a file or restoring keeps the replaced state, once.
  list = nextCheckpoints(list, snap(17), snap(16), { replacing: true, massDelete: false });
  assert.equal(list.at(-1)!.reason, "before-replace");
  assert.equal(list.at(-1)!.savedAt, snap(16).savedAt);
  list = nextCheckpoints(list, snap(18), snap(16), { replacing: true, massDelete: false });
  assert.equal(list.length, 3);
  list = nextCheckpoints(list, snap(19), snap(18), { replacing: false, massDelete: true });
  assert.equal(list.at(-1)!.reason, "before-delete");
  // Never more than ten; the oldest go first.
  for (let i = 0; i < 20; i++)
    list = nextCheckpoints(list, snap(40 + i * 15), undefined, {
      replacing: false,
      massDelete: false,
    });
  assert.equal(list.length, CHECKPOINT_LIMIT);
  assert.equal(list.at(-1)!.savedAt, snap(40 + 19 * 15).savedAt);
});

test("mass delete: at least ten elements and a fifth of the model", () => {
  assert.equal(isMassDelete(100, 80), true);
  assert.equal(isMassDelete(100, 85), false);
  assert.equal(isMassDelete(20, 11), false);
  assert.equal(isMassDelete(30, 15), true);
});

// --- writer and catalog with an in-memory store ----------------------------------------
function setup() {
  const records = new Map<string, RecoveryRecordV2>();
  const codec = createBoundedRecoveryCodec({
    modelBytes: 4 * 1024 * 1024,
    payloadBytes: 1024 * 1024,
    pixels: 1000,
  });
  const port = (id: string) => ({
    read: async () => ({ legacy: null, record: records.get(id) ?? null }),
    publish: async (_expected: unknown, next: RecoveryRecordV2) => {
      records.set(id, next);
    },
  });
  const catalog: RecoveryCatalog = {
    legacy: { read: async () => null, replace: async () => {} },
    list: async () => [],
    project: () => ({ read: async () => null, replace: async () => {} }),
    v2: { codec, project: port },
  };
  return { records, codec, port, catalog };
}
function walls(count: number): Project {
  let p = createProject("cp", "s0");
  for (let i = 0; i < count; i++)
    p = addWall(p, {
      id: `w${i}`,
      start: { x: i * 5, y: 0 },
      end: { x: i * 5 + 4, y: 0 },
      thickness: 0.3,
      height: 3,
    });
  return p;
}
const at = (minutes: number) => new Date(Date.UTC(2026, 10, 10, 8, minutes));

test("writer keeps older states; a new writer keeps the state it replaces (S4/S3)", async () => {
  const s = setup();
  const first = await prepareRecoveryV2Writer(s.port("cp"), "cp", s.codec);
  await first.save(walls(12), () => true, undefined, at(0));
  await first.save(walls(13), () => true, undefined, at(5));
  assert.deepEqual(
    s.records.get("cp")!.checkpoints!.map((c) => c.reason),
    ["interval"],
  );
  await first.save(walls(14), () => true, undefined, at(20));
  assert.equal(s.records.get("cp")!.checkpoints!.length, 2);
  // A mass delete keeps the state before it (an already kept state is not stored twice).
  await first.save(walls(15), () => true, undefined, at(24));
  await first.save(walls(2), () => true, undefined, at(25));
  assert.equal(s.records.get("cp")!.checkpoints!.at(-1)!.reason, "before-delete");
  // Opening a file (new writer, e.g. a new lease after loading) keeps the replaced state.
  const second = await prepareRecoveryV2Writer(s.port("cp"), "cp", s.codec);
  await second.save(walls(1), () => true, undefined, at(26));
  const record = s.records.get("cp")!;
  assert.equal(record.checkpoints!.at(-1)!.reason, "before-replace");
  assert.equal(record.checkpoints!.at(-1)!.savedAt, at(25).toISOString());
  assert.equal(record.checkpoints!.at(-2)!.savedAt, at(24).toISOString());
  // Listed newest first; each restores in full.
  const listed = await listRecoveryCheckpoints(s.catalog, "cp");
  assert.equal(listed[0]!.reason, "before-replace");
  assert.equal(listed.at(-1)!.savedAt, at(0).toISOString());
  const oldest = await readRecoveryCheckpoint(s.catalog, "cp", at(0).toISOString());
  assert.equal(storeyOf(oldest.project).walls.length, 12);
  assert.equal(projectElementCount(oldest.project) >= 12, true);
  await assert.rejects(
    () => readRecoveryCheckpoint(s.catalog, "cp", at(59).toISOString()),
    /nicht mehr vorhanden/,
  );
});
