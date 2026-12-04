import { useMemo, useRef, useState } from "react";
import type { Project, Point } from "@/domain/project/schema";
import type { SelectionSet } from "@/application/selection/state";
import type { LayerVisibilityPolicy } from "@/application/layers/visibility";
import {
  createCalibrationContext,
  parseCalibrationField,
  previewAlignment,
  previewCalibration,
  alignmentTurn,
} from "@/application/references/calibration";
import {
  importLayerOf,
  previewLayerAlignment,
  previewLayerCalibration,
} from "@/application/references/import-layer";
import type { ElementTarget } from "@/application/selection/target";
import type { ToolInteraction } from "@/application/tools/interaction";
import { drawingSnapPolicy } from "@/application/tools/snapping";
import { querySnap } from "@/constraints/snapping/engine";

/** Kalibrieren (two points, a length) or An Linie ausrichten (two points), docs/BILDUNTERLAGE.md. */
export type CalibrationMode = "scale" | "align";
/** What a calibration did, for the notice: the factor of the scale, or the turn in degrees. */
export type CalibrationResult = { factor: number; turnDegrees: number };

/**
 * What is calibrated: a selected underlay, or the whole layer of a PDF or DXF import when one of
 * its lines or texts is selected (docs/PDF_VEKTORIMPORT.md, PV3).
 */
function calibrationTarget(project: Project, targets: SelectionSet) {
  if (targets.length !== 1) return null;
  const target = targets[0]!;
  if (target.kind === "reference") return { target, layerId: null };
  const layer = importLayerOf(project, target);
  return layer ? { target, layerId: layer.id } : null;
}

export function useReferenceCalibration(
  project: Project,
  targets: SelectionSet,
  visibility: LayerVisibilityPolicy,
  commit: (
    p: Project,
    target: ElementTarget,
    mode: CalibrationMode,
    result: CalibrationResult,
  ) => void,
) {
  const [session, setSession] = useState<{
    base: Project;
    visibility: LayerVisibilityPolicy;
    id: string;
    target: ElementTarget;
    /** The import layer calibrated as a whole; null for an underlay. */
    layerId: string | null;
    mode: CalibrationMode;
    points: Point[];
  } | null>(null);
  const [length, setLength] = useState("");
  const [error, setError] = useState("");
  const active =
    session?.base === project &&
    session.visibility === visibility &&
    targets.length === 1 &&
    targets[0]?.kind === session.target.kind &&
    targets[0].id === session.id
      ? session
      : null;
  const commandContext = useMemo(
    () =>
      active?.mode === "scale" && active.points.length === 2 && !active.layerId
        ? createCalibrationContext(
            active.base,
            active.visibility,
            active.id,
            active.points[0]!,
            active.points[1]!,
          )
        : undefined,
    [active],
  );
  const latest = useRef({ project, targets, visibility, active, length, commit });
  latest.current = { project, targets, visibility, active, length, commit };
  const cancel = () => {
    setSession(null);
    setError("");
  };
  const begin = (mode: CalibrationMode = "scale") => {
    const found = calibrationTarget(project, targets);
    if (found) {
      setSession({
        base: project,
        visibility,
        id: found.target.id,
        target: found.target,
        layerId: found.layerId,
        mode,
        points: [],
      });
      setLength("");
      setError("");
    }
  };
  const preview = () => {
    const now = latest.current;
    const s = now.active;
    if (!s || s.points.length !== 2) throw new Error("Zuerst zwei Messpunkte wählen.");
    if (s.layerId)
      return previewLayerCalibration(s.base, now.project, {
        layerId: s.layerId,
        first: s.points[0]!,
        second: s.points[1]!,
        metres: parseCalibrationField(now.length),
      });
    return previewCalibration(
      s.base,
      now.project,
      now.targets,
      {
        projectId: s.base.id,
        referenceId: s.id,
        first: s.points[0]!,
        second: s.points[1]!,
        metres: parseCalibrationField(now.length),
      },
      now.visibility,
    );
  };
  const confirm = () => {
    try {
      const next = preview();
      const s = latest.current.active!;
      const measured = Math.hypot(s.points[1]!.x - s.points[0]!.x, s.points[1]!.y - s.points[0]!.y);
      latest.current.commit(next, s.target, "scale", {
        factor: parseCalibrationField(latest.current.length) / measured,
        turnDegrees: 0,
      });
      cancel();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Kalibrierung fehlgeschlagen.");
    }
  };
  const adapter = useMemo<ToolInteraction | null>(() => {
    if (!active) return null;
    const current = () => {
      if (latest.current.active !== active) throw new Error("Kalibrierung nicht mehr aktuell.");
    };
    const align = (s: NonNullable<typeof active>, second: Point) => {
      const now = latest.current;
      if (s.layerId)
        return previewLayerAlignment(s.base, now.project, {
          layerId: s.layerId,
          first: s.points[0]!,
          second,
        });
      return previewAlignment(
        s.base,
        now.project,
        now.targets,
        { projectId: s.base.id, referenceId: s.id, first: s.points[0]!, second },
        now.visibility,
      );
    };
    return {
      identity: active,
      origin: active.points[0] ?? { x: 0, y: 0 },
      input: null,
      click: "confirm",
      snapping: active.points[0]
        ? drawingSnapPolicy(active.points[0])
        : { origin: null, sources: (r) => [...r], resolve: querySnap },
      preview: () => {
        throw new Error("Länge im On-Demand-Menü eingeben.");
      },
      previewProject: (point) => {
        current();
        // Ausrichten: the image turns with the second point under the cursor (B3).
        if (active.mode === "align" && active.points.length === 1 && point)
          try {
            return align(active, point);
          } catch {
            return project;
          }
        if (active.points.length === 2 && latest.current.length.trim()) return preview();
        return project;
      },
      validate: (p) => {
        current();
        if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) throw new Error("Ungültiger Punkt.");
        if (
          active.points.length === 1 &&
          Math.hypot(p.x - active.points[0]!.x, p.y - active.points[0]!.y) <= 1e-9
        )
          throw new Error("Zweiten Punkt mit Abstand wählen.");
      },
      commit: (p) => {
        current();
        if (active.mode === "align" && active.points.length === 1) {
          latest.current.commit(align(active, p), active.target, "align", {
            factor: 1,
            turnDegrees: (alignmentTurn(active.points[0]!, p) * 180) / Math.PI,
          });
          cancel();
        } else if (active.points.length < 2)
          setSession({ ...active, points: [...active.points, { ...p }] });
      },
      cancel,
    };
  }, [active, project]);
  const points = active?.points ?? [];
  return {
    commandContext,
    begin,
    cancel,
    confirm,
    adapter,
    active: !!active,
    /** True while the layer of an import is calibrated, not an underlay. */
    layer: !!active?.layerId,
    mode: active?.mode ?? null,
    points: points.length,
    /** The measuring line in the plan (B4): the set points, the second follows the cursor. */
    measurement: active ? { start: points[0] ?? null, end: points[1] ?? null } : null,
    /** Length of the measured line as the image shows it now, in metres (B4). */
    measured:
      points.length === 2
        ? Math.hypot(points[1]!.x - points[0]!.x, points[1]!.y - points[0]!.y)
        : null,
    length,
    setLength,
    error,
  };
}
