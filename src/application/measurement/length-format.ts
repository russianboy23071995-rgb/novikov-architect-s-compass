/**
 * How lengths are shown (docs/ZAHLEN_RUNDUNG.md, ZR2): metres with three places, the architect's
 * format with a superscript 5 for half centimetres, or centimetres.
 */
export const LENGTH_DISPLAYS = ["m3", "architecture", "cm"] as const;
export type LengthDisplay = (typeof LENGTH_DISPLAYS)[number];
export const LENGTH_DISPLAY_LABELS: Record<LengthDisplay, string> = {
  m3: "Meter, 3 Stellen (3,885)",
  architecture: "Architektur (3,88⁵)",
  cm: "Zentimeter (388,5)",
};

const de = (value: number, min: number, max: number) =>
  value.toLocaleString("de-DE", { minimumFractionDigits: min, maximumFractionDigits: max });

/** The figure without unit, e.g. „3,885“, „3,88⁵“ or „388,5“. */
export function formatLength(metres: number, display: LengthDisplay = "m3"): string {
  if (!Number.isFinite(metres)) return "–";
  if (display === "cm") return de(Math.round(metres * 1000) / 10, 0, 1);
  if (display === "architecture") {
    const half = Math.round(Math.abs(metres) * 200);
    const sign = metres < 0 && half > 0 ? "-" : "";
    return sign + de(Math.floor(half / 2) / 100, 2, 2) + (half % 2 ? "⁵" : "");
  }
  return de(Math.round(metres * 1000) / 1000, 3, 3);
}

/** The figure with its unit: „3,885 m“, „3,88⁵ m“, „388,5 cm“. */
export const formatLengthWithUnit = (metres: number, display: LengthDisplay = "m3") =>
  `${formatLength(metres, display)} ${display === "cm" ? "cm" : "m"}`;

/** Units of a new dimension chain that match the display (docs/ZAHLEN_RUNDUNG.md, ZR2). */
export const dimensionUnitsFor = (display: LengthDisplay) =>
  display === "architecture"
    ? ("m-cm" as const)
    : display === "cm"
      ? ("cm" as const)
      : ("m" as const);
