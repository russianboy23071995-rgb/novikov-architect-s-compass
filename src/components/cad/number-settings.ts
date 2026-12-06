import { LENGTH_STEPS, type LengthStep } from "@/application/snapping/length-rounding";
import { LENGTH_DISPLAYS, type LengthDisplay } from "@/application/measurement/length-format";
import {
  RIGHT_ANGLE_TOLERANCES,
  type RightAngleTolerance,
} from "@/application/snapping/right-angle";

/** Program setting „Zahlen und Rundung“ (docs/ZAHLEN_RUNDUNG.md); never part of a project. */
export type NumberSettings = Readonly<{
  lengthStep: LengthStep;
  lengthDisplay: LengthDisplay;
  /** Catch of almost right angles while drawing, in degrees (ZR4); 0: off. */
  rightAngle: RightAngleTolerance;
}>;
export const DEFAULT_NUMBER_SETTINGS: NumberSettings = Object.freeze({
  lengthStep: 0,
  lengthDisplay: "m3",
  rightAngle: 0.1,
});

export function parseNumberSettings(raw: unknown): NumberSettings {
  const value = (raw ?? {}) as Partial<Record<keyof NumberSettings, unknown>>;
  const step = LENGTH_STEPS.find((s) => s === value.lengthStep);
  const display = LENGTH_DISPLAYS.find((d) => d === value.lengthDisplay);
  const rightAngle = RIGHT_ANGLE_TOLERANCES.find((t) => t === value.rightAngle);
  return {
    lengthStep: step ?? DEFAULT_NUMBER_SETTINGS.lengthStep,
    lengthDisplay: display ?? DEFAULT_NUMBER_SETTINGS.lengthDisplay,
    rightAngle: rightAngle ?? DEFAULT_NUMBER_SETTINGS.rightAngle,
  };
}
