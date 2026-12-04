import { LENGTH_STEPS, type LengthStep } from "@/application/snapping/length-rounding";
import { LENGTH_DISPLAYS, type LengthDisplay } from "@/application/measurement/length-format";

/** Program setting „Zahlen und Rundung“ (docs/ZAHLEN_RUNDUNG.md); never part of a project. */
export type NumberSettings = Readonly<{ lengthStep: LengthStep; lengthDisplay: LengthDisplay }>;
export const DEFAULT_NUMBER_SETTINGS: NumberSettings = Object.freeze({
  lengthStep: 0,
  lengthDisplay: "m3",
});

export function parseNumberSettings(raw: unknown): NumberSettings {
  const value = (raw ?? {}) as Partial<Record<keyof NumberSettings, unknown>>;
  const step = LENGTH_STEPS.find((s) => s === value.lengthStep);
  const display = LENGTH_DISPLAYS.find((d) => d === value.lengthDisplay);
  return {
    lengthStep: step ?? DEFAULT_NUMBER_SETTINGS.lengthStep,
    lengthDisplay: display ?? DEFAULT_NUMBER_SETTINGS.lengthDisplay,
  };
}
