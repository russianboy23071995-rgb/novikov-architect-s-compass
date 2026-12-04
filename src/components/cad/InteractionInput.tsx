import { PrecisionInput } from "./PrecisionInput";
import type { useToolInteraction } from "./useToolInteraction";
import type { Point2 } from "@/geometry/primitives/point";
import { evaluateInteraction } from "@/application/tools/interaction";
import { useAim } from "./usePrecisionDraft";
import { useNumberSettings } from "./useNumberSettings";
import { formatLength } from "@/application/measurement/length-format";
export function InteractionInput({
  interaction,
  position,
  onPosition,
  onResetPosition,
}: {
  interaction: ReturnType<typeof useToolInteraction>;
  position: Point2;
  onPosition: (point: Point2) => void;
  onResetPosition?: (() => void) | undefined;
}) {
  const { adapter, draft } = interaction;
  // Only this window follows the mouse aim (Phase 2, L2); typed input is evaluated by its owner.
  const aim = useAim(draft.aims);
  const { lengthDisplay } = useNumberSettings().numbers;
  const preview = draft.hasInput
    ? interaction.preview
    : evaluateInteraction(adapter, draft.angle, draft.length, aim);
  if (!adapter || interaction.suspended) return null;
  if (!adapter.input)
    return (
      <div
        role="status"
        className="absolute left-3 top-20 z-30 rounded bg-popover px-3 py-2 text-xs shadow"
      >
        Vorschau · Zielpunkt anklicken · Esc bricht ab{" "}
        <button onClick={interaction.cancel}>Abbrechen</button>
        {interaction.error && <p role="alert">{interaction.error}</p>}
      </div>
    );
  const degrees = adapter.input.degrees ?? preview.value?.degrees;
  return (
    <PrecisionInput
      focusLengthToken={draft.focus}
      position={position}
      onPosition={onPosition}
      onResetPosition={onResetPosition}
      angle={draft.angle}
      length={draft.length}
      angleHint={degrees === undefined ? "Maus" : String(Number(degrees.toFixed(2)))}
      lengthHint={
        preview.value
          ? // Shown as set (docs/ZAHLEN_RUNDUNG.md, ZR2); a typed length is read in metres.
            formatLength(preview.value.metres, lengthDisplay === "cm" ? "m3" : lengthDisplay)
          : "Maus"
      }
      axisLabel={preview.value?.notice ?? adapter.input.axisLabel}
      scalar={!!adapter.axisConstraint}
      angleOnly={!!adapter.input.angleOnly}
      {...(adapter.input.angleLabel ? { angleLabel: adapter.input.angleLabel } : {})}
      mouseHint={
        adapter.input.angleOnly
          ? `Mausrichtung · Tab: ${adapter.input.angleLabel ?? "Drehwinkel"}`
          : adapter.click === "direction"
            ? "Mausrichtung · Tab: Länge ↔ Winkel"
            : "Mausziel · Tab: Länge ↔ Winkel"
      }
      error={interaction.error}
      canConfirm={!!preview.value}
      onChange={draft.change}
      onCaptureDirection={interaction.captureDirection}
      onConfirm={() => interaction.confirm()}
      onCancel={interaction.cancel}
    />
  );
}
