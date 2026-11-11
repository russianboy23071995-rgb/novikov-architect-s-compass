import {
  previewCalibration,
  parseCalibrationLength,
  type CalibrationContext,
} from "../references/calibration.ts";
import { previewOffsetCommand } from "../drawing/offset-command.ts";
import { previewDoorCommand } from "../doors/command.ts";
import { previewSlabCommand } from "../slabs/command.ts";
import { previewWindowCommand } from "../windows/command.ts";
import { previewWallCommand } from "../walls/command.ts";
import { previewOverlapHint } from "../openings/overlap-hint.ts";
import type { Project } from "../../domain/project/schema.ts";
import { isOwnedProjectSnapshot } from "../../domain/project/owned-snapshot.ts";
import { eligibleSelection, singleTarget, type SelectionSet } from "../selection/state.ts";
import { sameTargets } from "../selection/move.ts";
import { resolvePolarInput } from "../../constraints/input/polar.ts";
import type { LayerVisibilityPolicy } from "../layers/visibility.ts";
import { noIds, runCommand } from "./run.ts";

export type SelectionCommandPreview = {
  calibration?: CalibrationContext | undefined;
  base: Project;
  targets: SelectionSet;
  visibility: LayerVisibilityPolicy;
  text: string;
  summary: string;
  result: Project;
};
/** Bounded local grammar. Translation is an adapter to the mouse action, not model logic. */
export function previewSelectionCommand(
  project: Project,
  targets: SelectionSet,
  visibility: LayerVisibilityPolicy,
  text: string,
  calibration?: CalibrationContext,
): SelectionCommandPreview {
  if (!targets.length || !sameTargets(targets, eligibleSelection(project, visibility, targets)))
    throw new Error("Bitte eine sichtbare, aktuelle Auswahl festlegen.");
  const move =
    /^auswahl\s+um\s+(\d+(?:[.,]\d+)?)\s*(mm|cm|m)\s+bei\s+(\d+(?:[.,]\d+)?)\s*(grad|°)\s+verschieben$/iu.exec(
      text.trim(),
    );
  let result: Project, summary: string;
  if (/^referenz\b/iu.test(text.trim())) {
    const match = /^referenz\s+auf\s+(.+?)\s+kalibrieren$/iu.exec(text.trim());
    if (!match) throw new Error("Befehl: Referenz auf 5 m kalibrieren.");
    if (!calibration)
      throw new Error(
        "Zuerst die Bildreferenz auswählen und zwei Messpunkte über Zweipunkt-Kalibrierung aufnehmen.",
      );
    if (calibration.visibility !== visibility)
      throw new Error("Sichtbarkeit geändert. Messpunkte erneut aufnehmen.");
    const metres = parseCalibrationLength(match[1]!);
    result = previewCalibration(
      calibration.base,
      project,
      targets,
      {
        projectId: calibration.base.id,
        referenceId: calibration.referenceId,
        first: calibration.first,
        second: calibration.second,
        metres,
      },
      visibility,
    );
    summary = `Bildreferenz ${calibration.referenceId}: Messstrecke auf ${metres.toLocaleString("de-DE")} m kalibrieren. Erster Messpunkt bleibt fest; gleichmäßige Skalierung.`;
  } else if (move) {
    const length =
      Number(move[1]!.replace(",", ".")) / { m: 1, cm: 100, mm: 1000 }[move[2]!.toLowerCase()]!;
    const angle = Number(move[3]!.replace(",", "."));
    if (!Number.isFinite(length) || length <= 0)
      throw new Error("Bewegungslänge muss endlich und größer als null sein.");
    // A pure translation needs a vector, not an inferred element origin.
    const origin = { x: 0, y: 0 };
    const value = resolvePolarInput(origin, null, angle, length);
    // Through the command layer (docs/BEFEHLSSCHICHT.md, PR-B3): the same shared move.
    result = runCommand(
      { project, revision: 0 },
      { command: "selection.move", params: { targets, dx: value.point.x, dy: value.point.y } },
      { visibility, newId: noIds },
    ).result;
    const detached =
      project.storeys.flatMap((s) => s.wallJoins).length +
      project.storeys.flatMap((s) => s.wallTJunctions).length -
      result.storeys.flatMap((s) => s.wallJoins).length -
      result.storeys.flatMap((s) => s.wallTJunctions).length;
    const hosts = new Set(targets.filter((t) => t.kind === "wall").map((t) => t.id));
    const windows = project.storeys
      .flatMap((s) => s.windows)
      .filter((w) => hosts.has(w.wallId)).length;
    summary = `${targets.length} Elemente um ${length.toLocaleString("de-DE", { maximumFractionDigits: 10 })} m bei ${value.degrees.toLocaleString("de-DE")}° verschieben (0° = +X, 90° = +Y). ${windows} Fenster ${windows === 1 ? "folgt seiner Wand" : "folgen ihren Wänden"}; ${detached} externe Wandanschlüsse werden gelöst.`;
  } else if (/^auswahl\s+(?:löschen|entfernen)$/iu.test(text.trim())) {
    ({ result, summary } = runCommand(
      { project, revision: 0 },
      { command: "selection.delete", params: { targets } },
      { visibility, newId: noIds },
    ));
  } else {
    if (/^auswahl\b/iu.test(text.trim()))
      throw new Error(
        "Befehle: Auswahl um 2 m bei 90 Grad verschieben (Winkel 0 bis 360 Grad; Länge in m, cm oder mm) · Auswahl löschen.",
      );
    const target = singleTarget(targets);
    if (!target)
      throw new Error(
        "Dieser Befehl benötigt genau ein Element. Gruppenbefehl: Auswahl um 2 m bei 90 Grad verschieben.",
      );
    const element =
      previewDoorCommand(project, target, text) ??
      previewSlabCommand(project, target, text) ??
      previewWindowCommand(project, target, text) ??
      previewWallCommand(project, target, text);
    // The offset command runs here directly; it no longer serializes the project for a
    // comparison text (docs/performance/OFFSET_COMMAND.md).
    const command = element ?? previewOffsetCommand(project, target, text);
    if (!command)
      throw new Error("Unbekannter Befehl. Beispiel: Wandlänge auf 6 m oder Fenster zentrieren.");
    result = command.result;
    summary = command.summary;
  }
  const hint = previewOverlapHint(project, result);
  if (hint) summary = `${summary} · ${hint}`;
  const preview = {
    calibration,
    base: project,
    targets: targets.map((t) => ({ ...t })),
    visibility,
    text,
    result,
    summary,
  };
  issued.set(preview, { text, result });
  return preview;
}
// Previews this module produced, with the text and result it produced them for.
const issued = new WeakMap<SelectionCommandPreview, { text: string; result: Project }>();
export function selectionCommandIsCurrent(
  project: Project,
  targets: SelectionSet,
  visibility: LayerVisibilityPolicy,
  preview: SelectionCommandPreview,
  calibration?: CalibrationContext,
): boolean {
  return (
    calibration === preview.calibration &&
    project === preview.base &&
    visibility === preview.visibility &&
    sameTargets(targets, preview.targets) &&
    sameTargets(targets, eligibleSelection(project, visibility, targets))
  );
}
/** A preview is never trusted as an editable model, except the factory-owned, fully validated
 * result this module produced for exactly this text, base, selection, visibility and
 * calibration; anything else re-runs the validated action (docs/performance/EDIT_CYCLE.md).
 */
export function applySelectionCommand(
  project: Project,
  targets: SelectionSet,
  visibility: LayerVisibilityPolicy,
  preview: SelectionCommandPreview,
  calibration?: CalibrationContext,
): Project {
  if (!selectionCommandIsCurrent(project, targets, visibility, preview, calibration))
    throw new Error("Modell, Auswahl oder Sichtbarkeit geändert. Bitte Befehl erneut prüfen.");
  const own = issued.get(preview);
  if (
    own &&
    own.text === preview.text &&
    own.result === preview.result &&
    isOwnedProjectSnapshot(own.result)
  )
    return own.result;
  return previewSelectionCommand(project, targets, visibility, preview.text, calibration).result;
}
