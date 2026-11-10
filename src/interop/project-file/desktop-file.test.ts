import test from "node:test";
import assert from "node:assert/strict";
import { desktopFilePort } from "./desktop-file.ts";
import { writeProjectFile } from "../../application/project-files/operations.ts";
import { createProject } from "../../application/projects/create.ts";
import type { DesktopBridge } from "../desktop/bridge.ts";

// Desktop PR-D2 (docs/DESKTOP.md): "Speichern" writes to the open file, otherwise "Speichern unter".
function fakeBridge(answer: { save?: unknown; saveAs?: unknown }) {
  const calls: string[] = [];
  const bridge = {
    files: {
      save: async (_text: string, file: string) => {
        calls.push(`save ${file}`);
        return answer.save;
      },
      saveAs: async (_text: string, name: string) => {
        calls.push(`saveAs ${name}`);
        return answer.saveAs;
      },
    },
  } as unknown as DesktopBridge;
  return { bridge, calls };
}

test("desktop file port: open file, save as, cancelled, error", async () => {
  const base = createProject("p1", "s1");
  const project = {
    ...base,
    projectInfo: { ...base.projectInfo, name: "Schule Nord" },
  } as typeof base;
  const now = new Date("2026-11-10T14:05:00");
  const one = fakeBridge({ save: { ok: true, value: { path: "C:/p/a.json" } } });
  const written = await writeProjectFile(project, desktopFilePort(one.bridge, "C:/p/a.json"), now);
  assert.deepEqual(one.calls, ["save C:/p/a.json"]);
  assert.equal(written.status, "written");

  const two = fakeBridge({ saveAs: { ok: true, value: null } });
  const cancelled = await writeProjectFile(project, desktopFilePort(two.bridge, null), now);
  assert.equal(cancelled.status, "cancelled");
  assert.match(two.calls[0]!, /^saveAs Schule Nord_2026-11-10_1405\.json$/);

  const three = fakeBridge({ save: { ok: false, error: "Der Datenträger ist voll." } });
  await assert.rejects(
    writeProjectFile(project, desktopFilePort(three.bridge, "C:/p/a.json"), now),
    /Datenträger ist voll/,
  );
});
