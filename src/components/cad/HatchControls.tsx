import { patternSize, changeHatchSizeMode } from "@/application/hatches/pattern-size";
import { projectScaleContext } from "@/application/views/project-scale";
import type { HatchPatternSize } from "@/domain/elements/hatch/model";
import type { ScaleContext } from "@/domain/views/scale";
import { ColorField } from "./PenColors";
import { PropertyForm } from "./PropertyForm";
import { useHatchPatterns } from "./useHatchPatterns";
import type { HatchPatternDefinition } from "@/domain/elements/hatch/pattern";
import { useState } from "react";
import { previewHatch } from "@/application/hatches/actions";
import {
  HATCH_DEDUCTION,
  HATCH_DEDUCTION_KINDS,
  HATCH_DEDUCTION_LABEL,
  type Hatch,
  type HatchDeductionKind,
} from "@/domain/elements/hatch/model";
import type { Project } from "@/domain/project/schema";
import type { Selection } from "./bim-view";

export function HatchFillFields({
  value,
  onChange,
}: {
  value: Hatch["fill"];
  onChange: (fill: Hatch["fill"]) => void;
}) {
  return (
    <>
      <label className="text-xs">
        Füllfarbe
        <ColorField
          label="Schraffurfarbe"
          value={value.color}
          onChange={(color) => onChange({ ...value, color })}
        />
      </label>
      <label className="text-xs">
        Deckkraft (%)
        <input
          aria-label="Schraffurdeckkraft"
          type="number"
          min={0}
          max={100}
          step={1}
          required
          className="block h-8 w-24 rounded border bg-background px-2"
          value={Number.isNaN(value.opacity) ? "" : Math.round(value.opacity * 100)}
          onChange={(e) =>
            onChange({
              ...value,
              opacity: e.target.value === "" ? NaN : Number(e.target.value) / 100,
            })
          }
        />
      </label>
    </>
  );
}
export function HatchInspector({
  project,
  hatch,
  onChange,
}: {
  project: Project;
  hatch: Hatch;
  onChange: (p: Project, s: Selection) => void;
}) {
  const [definition, setDefinition] = useState<HatchPatternDefinition | null | undefined>(() =>
    hatch.pattern ? project.hatchPatterns.find((p) => p.id === hatch.pattern!.patternId) : null,
  );
  const [fill, setFill] = useState(hatch.fill);
  const [background, setBackground] = useState(hatch.background);
  const [contour, setContour] = useState(hatch.contour);
  const [deduction, setDeduction] = useState(hatch.areaDeduction);
  const [rotation, setRotation] = useState(hatch.pattern?.rotation ?? 0);
  const [size, setSize] = useState(() => patternSize(hatch.pattern));
  const [error, setError] = useState("");
  return (
    <PropertyForm
      aria-label="Schraffureigenschaften"
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        try {
          onChange(
            previewHatch(project, project, {
              projectId: project.id,
              kind: "update",
              patternDefinition: definition ?? null,
              patternRotation: definition ? rotation : undefined,
              patternSize: definition ? size : undefined,
              id: hatch.id,
              changes: { fill, background, contour, areaDeduction: deduction },
            }),
            { kind: "hatch", id: hatch.id },
          );
          setError("");
        } catch (error) {
          // A refused value names what is wrong, not the whole report of the check.
          const issues = (error as { issues?: { message: string }[] }).issues;
          setError(
            issues?.length ? issues.map((i) => i.message).join(" ") : (error as Error).message,
          );
        }
      }}
    >
      <span className="text-xs">Schraffur · {hatch.points.length} Eckpunkte</span>
      <HatchPatternFields project={project} value={definition} onChange={setDefinition} />
      <HatchRotationField value={rotation} onChange={setRotation} enabled={!!definition} />
      <HatchSizeFields
        definition={definition}
        value={size}
        onChange={setSize}
        context={projectScaleContext(project)}
      />
      <HatchFillFields value={fill} onChange={setFill} />
      <HatchPaintFields label="Hintergrund" value={background} onChange={setBackground} />
      <HatchPaintFields label="Kontur" value={contour} onChange={setContour} />
      <HatchDeductionFields value={deduction} onChange={setDeduction} />
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </PropertyForm>
  );
}

export function HatchRotationField({
  value,
  onChange,
  enabled,
}: {
  value: number;
  onChange: (value: number) => void;
  enabled: boolean;
}) {
  return (
    <label
      className="text-xs"
      title="Dreht nur das Muster um seinen Ursprung; positive Winkel gegen den Uhrzeigersinn."
    >
      Musterwinkel (°)
      <input
        aria-label="Schraffur Musterwinkel"
        type="number"
        min={0}
        max={360}
        step="any"
        required
        disabled={!enabled}
        className="block h-8 w-24 rounded border bg-background px-2"
        value={Number.isNaN(value) ? "" : value}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
    </label>
  );
}

export function HatchPaintFields({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Hatch["background"];
  onChange: (value: Hatch["background"]) => void;
}) {
  return (
    <fieldset
      className="flex items-end gap-2"
      title={
        label === "Hintergrund"
          ? "Hinter der Füllung; bei 100 % Fülldeckkraft verdeckt."
          : "Durchgezogene Kontur; Linienarten folgen später."
      }
    >
      <label className="text-xs flex h-8 items-center gap-1">
        <input
          type="checkbox"
          aria-label={`Schraffur ${label} anzeigen`}
          checked={value.visible}
          onChange={(e) => onChange({ ...value, visible: e.target.checked })}
        />
        {label}
      </label>
      <label className="text-xs">
        Farbe
        <ColorField
          label={`Schraffur ${label}farbe`}
          value={value.color}
          disabled={!value.visible}
          onChange={(color) => onChange({ ...value, color })}
        />
      </label>
    </fieldset>
  );
}

export function HatchPatternFields({
  project,
  value,
  onChange,
}: {
  project: Project;
  value: HatchPatternDefinition | null | undefined;
  onChange: (value: HatchPatternDefinition | null) => void;
}) {
  const library = useHatchPatterns();
  const patterns = new Map(library.patterns.map((p) => [p.id, p]));
  for (const p of project.hatchPatterns) patterns.set(p.id, p);
  if (value && !patterns.has(value.id)) patterns.set(value.id, value);
  return (
    <label className="text-xs">
      Muster
      <select
        aria-label="Schraffurmuster"
        className="block h-8 rounded border bg-background max-w-48"
        value={value?.id ?? ""}
        onChange={(e) => onChange(patterns.get(e.target.value) ?? null)}
      >
        <option value="">Vollfläche</option>
        {[...patterns.values()].map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} · {p.width} × {p.height} m
          </option>
        ))}
      </select>
      {library.error && <span role="alert">{library.error}</span>}
    </label>
  );
}

/** Shared inspector/default controls; conversion lives in Application, not the workspace. */
export function HatchSizeFields({
  definition,
  value,
  onChange,
  context,
}: {
  definition: HatchPatternDefinition | null | undefined;
  value: HatchPatternSize;
  onChange: (value: HatchPatternSize) => void;
  context: ScaleContext;
}) {
  const [error, setError] = useState("");
  if (!definition) return null;
  return (
    <>
      <label className="text-xs">
        Mustermaß
        <select
          aria-label="Schraffur Maßbezug"
          className="block h-8 rounded border bg-background px-2"
          value={value.mode}
          onChange={(event) => {
            try {
              onChange(
                changeHatchSizeMode(
                  definition,
                  value,
                  event.target.value as "model" | "paper",
                  context,
                ),
              );
              setError("");
            } catch (cause) {
              setError((cause as Error).message);
            }
          }}
        >
          <option value="model">Modellmaß</option>
          <option value="paper">Papiermaß</option>
        </select>
      </label>
      <label
        className="text-xs"
        title="Breite der Wiederholungszelle; Kontur und Bibliotheksdefinition bleiben unverändert."
      >
        Zellbreite ({value.mode === "paper" ? "mm" : "m"})
        <input
          aria-label="Schraffur Zellbreite"
          className="block h-8 w-24 rounded border bg-background px-2"
          type="number"
          step="any"
          min={Number.MIN_VALUE}
          required
          value={
            Number.isNaN(value.mode === "paper" ? value.paperWidthMetres : value.modelWidthMetres)
              ? ""
              : value.mode === "paper"
                ? value.paperWidthMetres * 1000
                : (value.modelWidthMetres ?? definition.width)
          }
          onChange={(event) => {
            const number = event.target.valueAsNumber;
            onChange(
              value.mode === "paper"
                ? { mode: "paper", paperWidthMetres: number / 1000 }
                : { mode: "model", modelWidthMetres: number },
            );
          }}
        />
      </label>
      {error && (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      )}
    </>
  );
}

/**
 * „Abziehen von Raumfläche“ (docs/RAUMLISTE.md, R6): the hatch takes its share off every room it
 * covers in the simplified room list. Absent = no deduction. With its kind and label
 * (docs/WOFLV_SCHNITTSTELLE.md, WS3): choosing a kind sets the share to the one of the kind,
 * which stays free to change.
 */
export function HatchDeductionFields({
  value,
  onChange,
}: {
  value: Hatch["areaDeduction"];
  onChange: (value: Hatch["areaDeduction"]) => void;
}) {
  return (
    <fieldset className="flex items-end gap-2 text-xs">
      <label className="flex h-8 items-center gap-1">
        <input
          type="checkbox"
          aria-label="Abziehen von Raumfläche"
          checked={!!value}
          onChange={(e) =>
            onChange(e.target.checked ? { percent: HATCH_DEDUCTION.initial } : undefined)
          }
        />
        Abziehen von Raumfläche
      </label>
      {value && (
        <label>
          Abzugsart
          <select
            aria-label="Abzugsart"
            className="block h-8 rounded border bg-background px-1"
            value={value.kind ?? ""}
            onChange={(e) => {
              const kind = (e.target.value || undefined) as HatchDeductionKind | undefined;
              const { kind: _kind, ...rest } = value;
              const preset = HATCH_DEDUCTION_KINDS.find((k) => k.id === kind);
              onChange({
                ...rest,
                ...(kind ? { kind } : {}),
                percent: preset?.percent ?? rest.percent,
              });
            }}
          >
            <option value="">{HATCH_DEDUCTION_LABEL}</option>
            {HATCH_DEDUCTION_KINDS.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {value && (
        <label>
          Bezeichnung
          <input
            aria-label="Bezeichnung des Abzugs"
            className="block h-8 w-36 rounded border bg-background px-2"
            placeholder={value.kind === "other" ? "nötig" : "frei"}
            aria-invalid={value.kind === "other" && !value.label}
            value={value.label ?? ""}
            onChange={(e) => {
              const { label: _label, ...rest } = value;
              onChange(e.target.value.trim() ? { ...rest, label: e.target.value } : rest);
            }}
          />
        </label>
      )}
      {value && (
        <label>
          Abzugsfaktor %
          <input
            aria-label="Abzugsfaktor in Prozent"
            type="number"
            min={HATCH_DEDUCTION.min}
            max={HATCH_DEDUCTION.max}
            step="1"
            className="block h-8 w-20 rounded border bg-background px-2"
            value={Number.isFinite(value.percent) ? value.percent : ""}
            onChange={(e) => onChange({ ...value, percent: e.target.valueAsNumber })}
          />
        </label>
      )}
    </fieldset>
  );
}
