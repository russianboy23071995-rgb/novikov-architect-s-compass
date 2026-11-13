import test from "node:test";
import assert from "node:assert/strict";
import { MCP_TOOLS, runMcpTool } from "./tools.ts";
import { createStandardProject } from "../projects/create.ts";
import { addWall } from "../walls/actions.ts";
import { createHistory } from "../history/project-history.ts";
import { storeyOf } from "../../domain/storeys/access.ts";
import { previewAutoDimensions } from "../dimensions/auto.ts";
import type { Project } from "../../domain/project/schema.ts";

// MCP connection (docs/MCP.md, part 1): what a connected AI sees and may do.
const house = () => {
  let p: Project = createStandardProject("p", "eg", "og");
  const corners: [number, number][] = [
    [0, 0],
    [8, 0],
    [8, 6],
    [0, 6],
  ];
  corners.forEach((c, i) => {
    const next = corners[(i + 1) % 4]!;
    p = addWall(p, {
      id: `w${i + 1}`,
      start: { x: c[0], y: c[1] },
      end: { x: next[0], y: next[1] },
      thickness: 0.3,
      height: 2.8,
    });
  });
  return p;
};
let n = 0;
const context = { newId: (kind: string) => `${kind}-mcp-${++n}` };
const state = (p: Project, revision = 7) => ({ project: createHistory(p).present, revision });
const run = (name: string, args: unknown, s = state(house())) => {
  const outcome = runMcpTool(name, args, s, context);
  return { ...outcome, data: JSON.parse(outcome.text) };
};

test("tools: three tools with input schemas; none of them applies anything", () => {
  assert.deepEqual(
    MCP_TOOLS.map((tool) => tool.name),
    ["novikov_list_commands", "novikov_model_summary", "novikov_preview_command"],
  );
  for (const tool of MCP_TOOLS) {
    assert.ok(tool.description.length > 20);
    assert.equal((tool.inputSchema as { type: string }).type, "object");
  }
});

test("the catalogue lists the commands with parameters, without code", () => {
  const { data, isError } = run("novikov_list_commands", {});
  assert.equal(isError, false);
  const auto = data.befehle.find((c: { id: string }) => c.id === "dimension.auto");
  assert.equal(auto.title, "Gebäude bemaßen");
  assert.ok(auto.parameters.some((p: { name: string }) => p.name === "storey"));
  assert.equal(auto.run, undefined);
});

test("the summary names the model state, storeys and counts; a storey lists its walls", () => {
  const { data } = run("novikov_model_summary", {});
  assert.equal(data.revision, 7);
  assert.equal(data.einheit, "Meter");
  assert.deepEqual(
    data.geschosse.map((g: { id: string }) => g.id),
    ["eg", "og"],
  );
  assert.equal(data.geschosse[0].bauteile["Wände"], 4);
  assert.equal(data.geschosse[0].bemassungAktuell, null);
  assert.equal(data.waende, undefined);
  const detail = run("novikov_model_summary", { storey: "eg" }).data;
  assert.equal(detail.waende.length, 4);
  assert.deepEqual(detail.waende[0], {
    id: "w1",
    start: { x: 0, y: 0 },
    ende: { x: 8, y: 0 },
    staerke: 0.3,
    hoehe: 2.8,
    ebene: detail.waende[0].ebene,
  });
  assert.equal(typeof detail.waende[0].ebene, "string");
  // With automatic chains the summary says whether they still fit the model.
  const dimensioned = previewAutoDimensions(house(), { storeyId: "eg" }, context.newId).result;
  const after = run("novikov_model_summary", {}, state(dimensioned)).data.geschosse[0];
  assert.ok(after.masskettenAutomatisch > 0);
  assert.equal(after.bemassungAktuell, true);
  const unknown = run("novikov_model_summary", { storey: "keller" });
  assert.equal(unknown.isError, true);
  assert.equal(unknown.data.fehler.code, "ZIEL_FEHLT");
});

test("a command runs as a preview: the result is described, shown to the user, never applied", () => {
  const s = state(house());
  const preview = run(
    "novikov_preview_command",
    { command: "dimension.auto", params: { storey: "eg" } },
    s,
  );
  assert.equal(preview.isError, false);
  assert.equal(preview.data.vorschau, "Gebäude bemaßen");
  assert.match(preview.data.ergebnis, /Maßketten/);
  assert.ok(preview.data.neueBauteile > 0);
  assert.match(preview.data.status, /Übernehmen/);
  // The command bar gets the same request to show; the model is untouched.
  assert.deepEqual(preview.show, {
    request: { command: "dimension.auto", params: { storey: "eg" } },
    title: "Gebäude bemaßen",
  });
  assert.equal(storeyOf(s.project).dimensions, undefined);
});

test("errors come back with the code of the command layer, never as an exception", () => {
  const code = (args: unknown, name = "novikov_preview_command") => {
    const outcome = run(name, args);
    assert.equal(outcome.isError, true);
    assert.equal(outcome.show, undefined);
    return outcome.data.fehler.code;
  };
  assert.equal(code({}), "PARAMETER_FEHLT");
  assert.equal(code({ command: "gibt.es.nicht" }), "BEFEHL_UNBEKANNT");
  assert.equal(code({ command: "dimension.auto", params: { storey: "keller" } }), "ZIEL_FEHLT");
  assert.equal(code({ command: "dimension.auto", params: "eg" }), "WERT_UNGUELTIG");
  assert.equal(code({ command: "dimension.auto", params: { hull: "x" } }), "WERT_UNGUELTIG");
  // The model changed since the AI looked: refused, nothing shown.
  assert.equal(code({ command: "dimension.auto", revision: 3 }), "VERALTET");
  assert.equal(code({ command: "dimension.auto", revision: "7" }), "WERT_UNGUELTIG");
  assert.equal(code({}, "novikov_nix"), "BEFEHL_UNBEKANNT");
  assert.equal(code("kein objekt"), "PARAMETER_FEHLT");
});
