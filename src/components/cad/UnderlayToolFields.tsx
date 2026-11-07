import { updateImageReference } from "@/application/references/actions";
import { MIN_REFERENCE_OPACITY } from "@/domain/elements/reference/model";
import type { Project } from "@/domain/project/schema";
import { storeyOf } from "@/domain/storeys/access";
import { Button } from "@/components/ui/button";
import {
  underlayMetresPerPixel,
  type UnderlayDefaults,
} from "@/application/references/underlay-size";
import { paperName, PDF_DPI_CHOICES, PDF_THUMBNAIL_PAGES } from "@/interop/images/pdf";
import type { PdfChoice } from "./useImageImport";
import { DXF_UNITS, type DxfOptions, type DxfSummary } from "./useDxfImport";
import type { IfcOptions, IfcSummary } from "./useIfcImport";
import { removeIfcReference, updateIfcReference } from "@/application/references/ifc-import";

const metres = (value: number) =>
  value.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * Defaults of the underlay tool (docs/BILDUNTERLAGE.md, B1), the same set in the tool bar and
 * in the tool window: size from a width or from plan scale and scan resolution, opacity, grey.
 * With an image chosen, the resulting size shows beside the fields.
 */
export function UnderlayToolFields({
  value,
  onChange,
  pixels,
  fileDpi,
  pdf,
  thumbnails = [],
  onPdfChange,
  busy = false,
  onPick,
}: {
  value: UnderlayDefaults;
  onChange: (value: UnderlayDefaults) => void;
  pixels?: {
    width: number;
    height: number;
    scale: number;
    source: { width: number; height: number };
  } | null;
  fileDpi?: number | null;
  /** A chosen PDF page (docs/PDF_UNTERLAGE.md): its paper size replaces the dpi. */
  pdf?: PdfChoice | null;
  /** Previews of the first pages, by index; missing while they render (P2). */
  thumbnails?: readonly (string | undefined)[];
  onPdfChange?: ((change: { page?: number; dpi?: number }) => void) | undefined;
  busy?: boolean;
  onPick?: (() => void) | undefined;
}) {
  let size = "";
  if (pixels)
    try {
      const m = underlayMetresPerPixel(value, pixels.width, pixels.scale, pdf?.widthMm);
      size = `${metres(pixels.width * m)} × ${metres(pixels.height * m)} m`;
      // A large scan was fitted on import (B5): say so, the drawing keeps its scale.
      if (pixels.scale < 1)
        size += ` · verkleinert von ${pixels.source.width} × ${pixels.source.height} auf ${pixels.width} × ${pixels.height} px`;
    } catch (e) {
      size = e instanceof Error ? e.message : "";
    }
  const input = "w-20 rounded border bg-background p-1";
  return (
    <section aria-label="Bildunterlage Vorgaben" className="flex flex-wrap items-end gap-3 text-xs">
      <label className="flex flex-col">
        Größe über
        <select
          aria-label="Größe der Bildunterlage über"
          value={value.size}
          onChange={(e) => onChange({ ...value, size: e.target.value as UnderlayDefaults["size"] })}
          className="rounded border bg-background p-1"
        >
          <option value="width">Breite in Metern</option>
          <option value="scale">
            {pdf ? "Maßstab (Papiergröße der PDF)" : "Maßstab und dpi (Scan)"}
          </option>
        </select>
      </label>
      {value.size === "width" ? (
        <label className="flex flex-col">
          Bildbreite (m)
          <input
            aria-label="Bildbreite (m)"
            inputMode="decimal"
            value={value.width}
            onChange={(e) => onChange({ ...value, width: e.target.value })}
            className={input}
          />
        </label>
      ) : (
        <>
          <label className="flex flex-col">
            Maßstab 1:
            <input
              aria-label="Maßstab des Scans 1:"
              inputMode="decimal"
              value={value.denominator}
              onChange={(e) => onChange({ ...value, denominator: e.target.value })}
              className={input}
            />
          </label>
          {!pdf && (
            <label className="flex flex-col">
              Auflösung (dpi)
              <input
                aria-label="Auflösung des Scans (dpi)"
                inputMode="decimal"
                value={value.dpi}
                onChange={(e) => onChange({ ...value, dpi: e.target.value })}
                className={input}
                title={fileDpi ? `Aus der Datei: ${fileDpi} dpi` : undefined}
              />
            </label>
          )}
        </>
      )}
      <label className="flex flex-col">
        Deckkraft {value.opacity} %
        <input
          type="range"
          aria-label="Deckkraft neuer Bildunterlagen"
          min={MIN_REFERENCE_OPACITY * 100}
          max={100}
          step={5}
          value={value.opacity}
          onChange={(e) => onChange({ ...value, opacity: Number(e.target.value) })}
          className="w-28"
        />
      </label>
      <label className="flex items-center gap-1">
        <input
          type="checkbox"
          aria-label="Neue Bildunterlagen in Graustufen"
          checked={value.grayscale}
          onChange={(e) => onChange({ ...value, grayscale: e.target.checked })}
        />
        Graustufen
      </label>
      {pdf && onPdfChange && (
        <>
          <label className="flex flex-col">
            Seite
            <input
              type="number"
              aria-label="Seite der PDF"
              min={1}
              max={pdf.pages}
              value={pdf.page}
              disabled={busy || pdf.pages < 2}
              onChange={(e) => {
                const page = Number(e.target.value);
                if (Number.isInteger(page) && page >= 1 && page <= pdf.pages) onPdfChange({ page });
              }}
              className="w-16 rounded border bg-background p-1"
            />
          </label>
          <label className="flex flex-col">
            Rasterung
            <select
              aria-label="Auflösung der PDF-Rasterung"
              value={pdf.dpi}
              disabled={busy}
              onChange={(e) => onPdfChange({ dpi: Number(e.target.value) })}
              className="rounded border bg-background p-1"
            >
              {PDF_DPI_CHOICES.map((dpi) => (
                <option key={dpi} value={dpi}>
                  {dpi} dpi
                </option>
              ))}
            </select>
          </label>
          {pdf.pages > 1 && (
            <div
              role="listbox"
              aria-label="Seiten der PDF"
              className="flex max-w-[28rem] gap-1 overflow-x-auto"
            >
              {Array.from({ length: Math.min(pdf.pages, PDF_THUMBNAIL_PAGES) }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  role="option"
                  aria-selected={pdf.page === i + 1}
                  aria-label={`Seite ${i + 1}`}
                  disabled={busy}
                  onClick={() => onPdfChange({ page: i + 1 })}
                  className={`flex h-14 w-12 shrink-0 flex-col items-center justify-end rounded border bg-white p-0.5 text-[10px] text-neutral-700 ${
                    pdf.page === i + 1 ? "ring-2 ring-primary" : ""
                  }`}
                >
                  {thumbnails[i] ? (
                    <img
                      src={thumbnails[i]}
                      alt=""
                      className="min-h-0 max-w-full flex-1 object-contain"
                    />
                  ) : (
                    <span className="flex-1" />
                  )}
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {onPick && (
        <Button size="sm" variant="outline" onClick={onPick}>
          Bild, PDF, DXF oder IFC wählen…
        </Button>
      )}
      {(size || fileDpi || pdf) && (
        <span className="text-muted-foreground">
          {pdf &&
            `PDF Seite ${pdf.page} von ${pdf.pages} · Papier ${Math.round(pdf.widthMm)} × ${Math.round(pdf.heightMm)} mm${
              paperName(pdf.widthMm, pdf.heightMm)
                ? ` (${paperName(pdf.widthMm, pdf.heightMm)})`
                : ""
            } · `}
          {size}
          {fileDpi ? ` · Datei: ${fileDpi.toLocaleString("de-DE")} dpi` : ""}
        </span>
      )}
    </section>
  );
}

/**
 * The underlays of the working storey (docs/BILDUNTERLAGE.md, B1), in the tool window: lock and
 * opacity at a glance, also for a locked one that a click does not reach.
 */
export function UnderlayList({
  project,
  onChange,
  onOpen,
}: {
  project: Project;
  onChange: (project: Project) => void;
  onOpen: (id: string) => void;
}) {
  const references = storeyOf(project).references;
  if (!references.length)
    return <p className="text-xs text-muted-foreground">Keine Bildunterlage in diesem Geschoss.</p>;
  return (
    <ul aria-label="Bildunterlagen im Geschoss" className="space-y-1 text-xs">
      {references.map((r, i) => {
        const asset = project.assets.find((a) => a.id === r.assetId);
        const width = asset ? asset.pixelWidth * r.metresPerPixel : 0;
        return (
          <li key={r.id} className="flex items-center gap-3">
            <span className="w-40">
              Unterlage {i + 1} · {metres(width)} m breit
            </span>
            <span className="w-16 text-muted-foreground">
              {Math.round((r.opacity ?? 1) * 100)} %
            </span>
            <label className="flex items-center gap-1">
              <input
                type="checkbox"
                aria-label={`Unterlage ${i + 1} gesperrt`}
                checked={!!r.locked}
                onChange={(e) =>
                  onChange(updateImageReference(project, r.id, { locked: e.target.checked }))
                }
              />
              Gesperrt
            </label>
            <Button size="sm" variant="ghost" onClick={() => onOpen(r.id)}>
              Einstellungen
            </Button>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * A chosen DXF in the underlay tool (docs/DXF_IMPORT.md, D2): what it holds, its unit and where
 * it goes. The unit is taken from the file; where the file says none, millimetres are assumed.
 */
export function DxfToolFields({
  summary,
  value,
  onChange,
}: {
  summary: DxfSummary;
  value: DxfOptions;
  onChange: (value: DxfOptions) => void;
}) {
  const unit = DXF_UNITS.find((u) => u.metres === summary.fileUnitMetres);
  const skipped = Object.entries(summary.skipped)
    .map(([type, n]) => `${type} ${n}`)
    .join(", ");
  const size = summary.size
    ? `${metres(summary.size.width * value.unitMetres)} × ${metres(summary.size.height * value.unitMetres)} m`
    : "";
  return (
    <section aria-label="DXF-Import" className="flex flex-wrap items-end gap-3 text-xs">
      <label className="flex flex-col">
        Einheit der DXF
        <select
          aria-label="Einheit der DXF"
          value={value.unitMetres}
          onChange={(e) => onChange({ ...value, unitMetres: Number(e.target.value) })}
          className="rounded border bg-background p-1"
        >
          {DXF_UNITS.map((u) => (
            <option key={u.label} value={u.metres}>
              {u.label}
              {u.metres === summary.fileUnitMetres ? " (aus der Datei)" : ""}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-1">
        <input
          type="checkbox"
          aria-label="Koordinaten der DXF behalten"
          checked={value.keepCoordinates}
          onChange={(e) => onChange({ ...value, keepCoordinates: e.target.checked })}
        />
        Koordinaten der DXF behalten
      </label>
      <span className="text-muted-foreground">
        {summary.name} · {summary.lines} Linien · {summary.texts} Texte · {summary.layers}{" "}
        DXF-Ebenen
        {size ? ` · ${size}` : ""}
        {unit ? "" : " · Datei nennt keine Einheit"}
        {skipped ? ` · übergangen: ${skipped}` : ""}
      </span>
      {summary.warning && (
        <span role="alert" className="text-amber-700 dark:text-amber-400">
          {summary.warning}
        </span>
      )}
    </section>
  );
}

const count = (n: number) => n.toLocaleString("de-DE");

/**
 * A chosen IFC in the underlay tool (docs/IFC_REFERENZ.md, I3): what it holds, which kinds of
 * elements to take, and where it goes. Units come from the file; heights stay as in the file.
 */
export function IfcToolFields({
  summary,
  value,
  onChange,
}: {
  summary: IfcSummary;
  value: IfcOptions;
  onChange: (value: IfcOptions) => void;
}) {
  const { width, depth, height } = summary.size;
  return (
    <section aria-label="IFC-Import" className="flex flex-wrap items-end gap-3 text-xs">
      <fieldset className="flex max-w-xl flex-wrap gap-x-3 gap-y-1">
        <legend className="mb-1">Bauteilarten</legend>
        {summary.types.map((t) => (
          <label key={t.type} className="flex items-center gap-1">
            <input
              type="checkbox"
              aria-label={`${t.type} übernehmen`}
              checked={!value.hiddenTypes.includes(t.type)}
              onChange={(e) =>
                onChange({
                  ...value,
                  hiddenTypes: e.target.checked
                    ? value.hiddenTypes.filter((h) => h !== t.type)
                    : [...value.hiddenTypes, t.type],
                })
              }
            />
            {t.type} ({count(t.elements)})
          </label>
        ))}
      </fieldset>
      <label className="flex items-center gap-1">
        <input
          type="checkbox"
          aria-label="Koordinaten der IFC behalten"
          checked={value.keepCoordinates}
          onChange={(e) => onChange({ ...value, keepCoordinates: e.target.checked })}
        />
        Koordinaten der IFC behalten
      </label>
      <span className="text-muted-foreground">
        {summary.name} · {summary.schema} · {summary.storeys.length} Geschosse · {metres(width)} ×{" "}
        {metres(depth)} × {metres(height)} m · {count(summary.triangles)} Dreiecke
        {summary.farKm !== null
          ? ` · Nullpunkt der Datei ${count(Math.round(summary.farKm))} km entfernt`
          : ""}
      </span>
      {summary.warning && (
        <span role="alert" className="text-destructive">
          {summary.warning}
        </span>
      )}
    </section>
  );
}

/** Opacity steps of a reference in the list. */
const IFC_OPACITIES = [0.25, 0.5, 0.75, 1] as const;

/**
 * The IFC references of the project (docs/IFC_REFERENZ.md, I3), in the tool window: opacity and
 * removal. Shown or hidden through their layer.
 */
export function IfcReferenceList({
  project,
  onChange,
}: {
  project: Project;
  onChange: (project: Project) => void;
}) {
  const references = project.ifcReferences ?? [];
  if (!references.length)
    return <p className="text-xs text-muted-foreground">Keine IFC-Referenz im Projekt.</p>;
  return (
    <ul aria-label="IFC-Referenzen" className="space-y-1 text-xs">
      {references.map((r) => {
        const layer = project.layers.find((l) => l.id === r.layerId)?.name ?? "";
        const triangles = r.mesh.parts.reduce((n, p) => n + p.count, 0) / 3;
        const elements = new Set(r.mesh.parts.map((p) => p.guid)).size;
        return (
          <li key={r.id} className="flex items-center gap-3">
            <span className="w-56 truncate" title={`${r.name} · Ebene ${layer}`}>
              {r.name} · {count(elements)} {elements === 1 ? "Bauteil" : "Bauteile"} ·{" "}
              {count(triangles)} Dreiecke
            </span>
            <label className="flex items-center gap-1">
              Deckkraft
              <select
                aria-label={`Deckkraft ${r.name}`}
                value={r.opacity}
                onChange={(e) =>
                  onChange(updateIfcReference(project, r.id, { opacity: Number(e.target.value) }))
                }
                className="rounded border bg-background p-1"
              >
                {[...new Set([...IFC_OPACITIES, r.opacity])]
                  .sort((a, b) => a - b)
                  .map((o) => (
                    <option key={o} value={o}>
                      {Math.round(o * 100)} %
                    </option>
                  ))}
              </select>
            </label>
            <Button
              size="sm"
              variant="ghost"
              aria-label={`${r.name} entfernen`}
              onClick={() => onChange(removeIfcReference(project, r.id))}
            >
              Entfernen
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
