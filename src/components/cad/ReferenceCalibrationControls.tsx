import type { useReferenceCalibration } from "./useReferenceCalibration";

const metres = (value: number) =>
  `${value.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 3 })} m`;

/**
 * Kalibrieren and An Linie ausrichten of an image underlay in its on-demand menu
 * (docs/BILDUNTERLAGE.md, B3/B4). After two points the length field takes the focus, so a typed
 * digit goes straight in; Enter applies, Esc cancels. A bare number is metres.
 */
export function ReferenceCalibrationControls({
  calibration,
  beforeBegin,
  importLayer,
}: {
  calibration: ReturnType<typeof useReferenceCalibration>;
  beforeBegin: () => void;
  /** Name of the import layer a selected line belongs to (docs/PDF_VEKTORIMPORT.md, PV3). */
  importLayer?: string | undefined;
}) {
  if (!calibration.active)
    return (
      <>
        <button
          title={importLayer ? `Skaliert alles auf „${importLayer}“` : undefined}
          onClick={() => {
            beforeBegin();
            calibration.begin("scale");
          }}
        >
          {importLayer ? "Import kalibrieren" : "Zweipunkt-Kalibrierung"}
        </button>
        <button
          title={importLayer ? `Dreht alles auf „${importLayer}“` : undefined}
          onClick={() => {
            beforeBegin();
            calibration.begin("align");
          }}
        >
          {importLayer ? "Import an Linie ausrichten" : "An Linie ausrichten"}
        </button>
      </>
    );
  const align = calibration.mode === "align";
  const thing = calibration.layer ? "Import" : "Bild";
  return (
    <div className="grid gap-2">
      <p>
        {calibration.points === 0
          ? align
            ? `Ersten Punkt einer Linie im ${thing} wählen`
            : "Ersten Messpunkt wählen"
          : calibration.points === 1
            ? align
              ? `Zweiten Punkt der Linie wählen · ${calibration.layer ? "der Import" : "das Bild"} dreht mit`
              : "Zweiten Messpunkt wählen"
            : "Tatsächliche Länge eingeben"}
      </p>
      {calibration.points === 2 && (
        <>
          {calibration.measured !== null && (
            <p className="text-muted-foreground">
              Im {thing} jetzt: {metres(calibration.measured)}
            </p>
          )}
          <label>
            Länge (m oder mit Einheit)
            <input
              aria-label="Kalibrierlänge"
              autoFocus
              className="w-full rounded border bg-background p-1"
              placeholder="z. B. 8 oder 800 cm"
              value={calibration.length}
              onChange={(e) => calibration.setLength(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") calibration.cancel();
                if (e.key === "Enter") {
                  e.preventDefault();
                  calibration.confirm();
                }
              }}
            />
          </label>
          <button onClick={calibration.confirm}>Kalibrierung übernehmen</button>
        </>
      )}
      <button onClick={calibration.cancel}>
        {align ? "Ausrichten abbrechen" : "Kalibrierung abbrechen"}
      </button>
      {calibration.error && <p role="alert">{calibration.error}</p>}
    </div>
  );
}
