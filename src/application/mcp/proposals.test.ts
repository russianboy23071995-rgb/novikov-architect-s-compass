import test from "node:test";
import assert from "node:assert/strict";
import {
  canonicalParams,
  openProposal,
  proposalAfterApply,
  proposalAfterPreview,
  proposalReply,
  supersedeProposal,
} from "./proposals.ts";
import { MCP_TOOLS, runMcpTool } from "./tools.ts";
import { createStandardProject } from "../projects/create.ts";
import { addWall } from "../walls/actions.ts";
import { addWindow } from "../windows/actions.ts";
import { addRoom } from "../rooms/actions.ts";
import { enclosedRoomOutline } from "../rooms/enclosure.ts";
import { createHistory } from "../history/project-history.ts";
import { applyCommand, runCommand } from "../commands/run.ts";
import { storeyOf } from "../../domain/storeys/access.ts";
import type { Project } from "../../domain/project/schema.ts";

// MCP connection, part 2 (docs/MCP.md): a proposal of the AI is applied by the user's click only.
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
  return createHistory(p).present;
};
let n = 0;
const context = { newId: (kind: string) => `${kind}-p-${++n}` };
const REQUEST = { command: "dimension.auto", params: { storey: "eg" } };
const propose = (project: Project, args: unknown = REQUEST) =>
  runMcpTool("novikov_propose_command", args, { project, revision: 7 }, context);
const open = (project: Project) => {
  const outcome = propose(project).propose!;
  return openProposal(
    "v-1",
    { command: outcome.request.command, params: outcome.checked },
    outcome.title,
    project,
  );
};
const shown = (project: Project) =>
  proposalAfterPreview(
    open(project),
    { command: "dimension.auto", params: { storey: "eg" } },
    project,
  );

test("five tools; proposing checks the command and changes nothing", () => {
  assert.deepEqual(
    MCP_TOOLS.map((tool) => tool.name),
    [
      "novikov_list_commands",
      "novikov_model_summary",
      "novikov_preview_command",
      "novikov_propose_command",
      "novikov_proposal_status",
    ],
  );
  const p = house();
  const outcome = propose(p);
  assert.equal(outcome.isError, false);
  assert.equal(outcome.show, undefined);
  assert.deepEqual(outcome.propose!.request, REQUEST);
  assert.equal(outcome.propose!.title, "Gebäude bemaßen");
  assert.deepEqual(outcome.propose!.checked, { storey: "eg" });
  assert.match(outcome.propose!.info["ergebnis"] as string, /Maßketten/);
  assert.equal(storeyOf(p).dimensions, undefined);
  // A command that cannot run is refused at once, with its code: nothing to wait for.
  const bad = propose(p, { command: "dimension.auto", params: { storey: "keller" } });
  assert.equal(bad.isError, true);
  assert.equal(bad.propose, undefined);
  assert.equal(JSON.parse(bad.text).fehler.code, "ZIEL_FEHLT");
  assert.equal(
    JSON.parse(propose(p, { command: "dimension.auto", revision: 3 }).text).fehler.code,
    "VERALTET",
  );
  // The status tool hands the ticket to the workspace, which knows the answer.
  const status = runMcpTool(
    "novikov_proposal_status",
    { ticket: "v-1" },
    { project: p, revision: 7 },
    context,
  );
  assert.deepEqual(status.status, { ticket: "v-1" });
  assert.equal(
    JSON.parse(runMcpTool("novikov_proposal_status", {}, { project: p, revision: 7 }, context).text)
      .fehler.code,
    "PARAMETER_FEHLT",
  );
});

test("the user's click decides: applied, closed, changed", () => {
  const p = house();
  // On its way into the bar the proposal stays open, whatever the bar still shows.
  assert.equal(proposalAfterPreview(open(p), null, p).status, "offen");
  assert.equal(
    proposalAfterPreview(open(p), { command: "wall.create", params: {} }, p).status,
    "offen",
  );
  const waiting = shown(p);
  assert.equal(waiting.status, "offen");
  assert.equal(waiting.shown, true);
  // „Übernehmen“ on exactly this command.
  const preview = runCommand({ project: p, revision: 7 }, REQUEST, context);
  const applied = proposalAfterApply(waiting, { command: preview.command, params: preview.params });
  assert.equal(applied.status, "uebernommen");
  const next = applyCommand({ project: p, revision: 7 }, preview, {});
  assert.ok(storeyOf(next).dimensions!.length > 0);
  // The model moving on afterwards does not touch a decided proposal.
  assert.equal(proposalAfterPreview(applied, null, next).status, "uebernommen");
  // „Abbrechen“: the preview is gone, the model is the same.
  assert.equal(proposalAfterPreview(waiting, null, p).status, "abgelehnt");
  // The user changed the hull in the preview, or ran something else, and applied that.
  const other = { command: "dimension.auto", params: { storey: "eg", hull: "reset" } };
  assert.equal(proposalAfterPreview(waiting, other, p).status, "geaendert");
  assert.equal(proposalAfterApply(waiting, other).status, "geaendert");
});

test("a proposal lapses when the model changes, and a newer one replaces it", () => {
  const p = house();
  const waiting = shown(p);
  const changed = createHistory(
    addWall(p, {
      id: "x",
      start: { x: 2, y: 2 },
      end: { x: 4, y: 2 },
      thickness: 0.2,
      height: 2.8,
    }),
  ).present;
  assert.equal(proposalAfterPreview(waiting, null, changed).status, "veraltet");
  // Also before it was shown.
  assert.equal(proposalAfterPreview(open(p), null, changed).status, "veraltet");
  assert.equal(supersedeProposal(waiting).status, "ersetzt");
  // Decided is decided.
  const declined = proposalAfterPreview(waiting, null, p);
  assert.equal(supersedeProposal(declined).status, "abgelehnt");
  assert.equal(proposalAfterApply(declined, REQUEST).status, "abgelehnt");
});

test("the AI is told the status in plain words, with the model state to go on from", () => {
  const p = house();
  const waiting = shown(p);
  const reply = proposalReply(waiting, 7);
  assert.deepEqual(
    { ticket: reply.ticket, befehl: reply.befehl, status: reply.status, revision: reply.revision },
    { ticket: "v-1", befehl: "Gebäude bemaßen", status: "offen", revision: 7 },
  );
  assert.match(reply.meldung, /novikov_proposal_status/);
  assert.match(proposalReply(proposalAfterApply(waiting, REQUEST), 8).meldung, /übernommen/);
  assert.match(
    proposalReply(proposalAfterPreview(waiting, null, p), 7).meldung,
    /Nichts wurde geändert/,
  );
  // Equal parameters in another key order are the same command.
  assert.equal(
    canonicalParams({ b: 1, a: [{ y: 2, x: 1 }] }),
    canonicalParams({ a: [{ x: 1, y: 2 }], b: 1 }),
  );
  assert.equal(canonicalParams(undefined), "{}");
});

test("the summary of a storey lists windows, doors and rooms as targets for commands", () => {
  let p = house();
  p = addWindow(p, {
    id: "f1",
    wallId: "w1",
    width: 1.2,
    height: 1.35,
    sillHeight: 0.9,
    position: 0.5,
  });
  p = addRoom(p, { id: "r1", name: "Wohnen", points: enclosedRoomOutline(p, { x: 4, y: 3 }) });
  const data = JSON.parse(
    runMcpTool(
      "novikov_model_summary",
      { storey: "eg" },
      { project: createHistory(p).present, revision: 9 },
      context,
    ).text,
  );
  assert.equal(data.fenster.length, 1);
  assert.deepEqual(
    { id: data.fenster[0].id, wand: data.fenster[0].wand, breite: data.fenster[0].breite },
    { id: "f1", wand: "w1", breite: 1.2 },
  );
  assert.equal(data.fenster[0].bruestung, 0.9);
  assert.deepEqual(data.tueren, []);
  assert.deepEqual(data.raeume, [{ id: "r1", name: "Wohnen", flaeche: 43.89 }]);
  // Without a storey the summary stays short.
  const short = JSON.parse(
    runMcpTool(
      "novikov_model_summary",
      {},
      { project: createHistory(p).present, revision: 9 },
      context,
    ).text,
  );
  assert.equal(short.fenster, undefined);
});
