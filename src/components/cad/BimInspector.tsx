import { RoofProperties } from "./RoofProperties";
import { WINDOW_INSERT_DEFAULTS } from "@/domain/elements/window/insert";
import { RoomProperties } from "./RoomProperties";
import { ColumnProperties } from "./ColumnProperties";
import { ObjectProperties } from "./ObjectProperties";
import { TerrainProperties } from "./TerrainProperties";
import { RailingProperties } from "./RailingProperties";
import { RoofWindowProperties } from "./RoofWindowProperties";
import { StairProperties } from "./StairProperties";
import { DimensionProperties } from "./DimensionProperties";
import { TextProperties } from "./TextProperties";
import { openingOverlapHintFor } from "@/application/openings/overlap-hint";
import { WallHeightProperties } from "./WallHeightProperties";
import { storeyOf } from "../../domain/storeys/access.ts";
import { PropertyForm } from "./PropertyForm";
import { defaultDrawingWindow } from "@/application/drawing/window-placement";
import { HatchInspector } from "./HatchControls";
import { useState } from "react";
import { ReferenceFields } from "./ReferenceFields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addWindow, updateWindow } from "@/application/windows/actions";
import { wallLength } from "@/domain/project/schema";
import { updateWall } from "@/application/walls/actions";
import { setWallRenovation } from "@/application/walls/renovation";
import {
  WALL_RENOVATIONS,
  WALL_RENOVATION_LABELS,
  wallRenovation,
  type WallRenovation,
} from "@/domain/elements/wall/renovation";
import type { Project } from "@/domain/project/schema";
import { endAtLength } from "./bim-view";
import type { Selection } from "./bim-view";
import { LineInspector } from "./LineControls";
import { DoorProperties } from "./DoorProperties";
import { SlabProperties } from "./SlabProperties";
import { SlabOpeningProperties } from "./SlabOpeningProperties";
import { OverlapHint } from "./OverlapHint";
import { MarkField } from "./MarkField";
import { newOpeningMark, setOpeningMark } from "@/application/openings/marks";
import { duplicateMarkHint } from "@/domain/elements/wall/opening-marks";

type Props = {
  project: Project;
  selection: Selection;
  onChange: (project: Project, selection: Selection) => void;
  onWallOffset: (base: Project, wallId: string, offset: number) => void;
  /** The bar shows the renovation status; the element window has its own tab for it. */
  renovationField?: boolean;
};

export function BimInspector({
  project,
  selection,
  onChange,
  onWallOffset,
  renovationField = true,
}: Props) {
  const [error, setError] = useState("");
  const hatch =
    selection?.kind === "hatch"
      ? storeyOf(project).hatches.find((h) => h.id === selection.id)
      : undefined;
  if (hatch) return <HatchInspector project={project} hatch={hatch} onChange={onChange} />;
  const line =
    selection?.kind === "line"
      ? storeyOf(project).lines?.find((item) => item.id === selection.id)
      : undefined;
  if (line) return <LineInspector project={project} line={line} onChange={onChange} />;
  const door =
    selection?.kind === "door"
      ? storeyOf(project).doors?.find((item) => item.id === selection.id)
      : undefined;
  if (door)
    return (
      <DoorProperties project={project} door={door} selection={selection} onChange={onChange} />
    );
  const slab =
    selection?.kind === "slab"
      ? storeyOf(project).slabs?.find((item) => item.id === selection.id)
      : undefined;
  if (slab)
    return (
      <SlabProperties project={project} slab={slab} selection={selection} onChange={onChange} />
    );
  const slabOpening =
    selection?.kind === "slabOpening"
      ? storeyOf(project).slabOpenings?.find((item) => item.id === selection.id)
      : undefined;
  if (slabOpening)
    return (
      <SlabOpeningProperties
        project={project}
        opening={slabOpening}
        selection={selection}
        onChange={onChange}
      />
    );
  const roof =
    selection?.kind === "roof"
      ? storeyOf(project).roofs?.find((item) => item.id === selection.id)
      : undefined;
  if (roof)
    return (
      <RoofProperties project={project} roof={roof} selection={selection} onChange={onChange} />
    );
  const text =
    selection?.kind === "text"
      ? storeyOf(project).texts?.find((item) => item.id === selection.id)
      : undefined;
  if (text)
    return (
      <TextProperties project={project} text={text} selection={selection} onChange={onChange} />
    );
  const dimension =
    selection?.kind === "dimension"
      ? storeyOf(project).dimensions?.find((item) => item.id === selection.id)
      : undefined;
  if (dimension)
    return (
      <DimensionProperties
        project={project}
        dimension={dimension}
        selection={selection}
        onChange={onChange}
      />
    );
  const column =
    selection?.kind === "column"
      ? storeyOf(project).columns?.find((item) => item.id === selection.id)
      : undefined;
  if (column)
    return (
      <ColumnProperties
        project={project}
        column={column}
        selection={selection}
        onChange={onChange}
      />
    );
  const placedObject =
    selection?.kind === "object"
      ? storeyOf(project).objects?.find((item) => item.id === selection.id)
      : undefined;
  if (placedObject)
    return (
      <ObjectProperties
        project={project}
        object={placedObject}
        compact={renovationField}
        selection={selection}
        onChange={onChange}
      />
    );
  const terrain =
    selection?.kind === "terrain"
      ? storeyOf(project).terrains?.find((item) => item.id === selection.id)
      : undefined;
  if (terrain)
    return (
      <TerrainProperties
        key={terrain.id}
        project={project}
        terrain={terrain}
        compact={renovationField}
        selection={selection}
        onChange={onChange}
      />
    );
  const roofWindow =
    selection?.kind === "roofWindow"
      ? storeyOf(project).roofWindows?.find((item) => item.id === selection.id)
      : undefined;
  if (roofWindow)
    return (
      <RoofWindowProperties
        key={roofWindow.id}
        project={project}
        window={roofWindow}
        selection={selection}
        onChange={onChange}
      />
    );
  const railing =
    selection?.kind === "railing"
      ? storeyOf(project).railings?.find((item) => item.id === selection.id)
      : undefined;
  if (railing)
    return (
      <RailingProperties
        key={railing.id}
        project={project}
        railing={railing}
        selection={selection}
        onChange={onChange}
      />
    );
  const stair =
    selection?.kind === "stair"
      ? storeyOf(project).stairs?.find((item) => item.id === selection.id)
      : undefined;
  if (stair)
    return (
      <StairProperties project={project} stair={stair} selection={selection} onChange={onChange} />
    );
  const room =
    selection?.kind === "room"
      ? storeyOf(project).rooms?.find((item) => item.id === selection.id)
      : undefined;
  if (room)
    return (
      <RoomProperties project={project} room={room} selection={selection} onChange={onChange} />
    );
  const wall =
    selection?.kind === "wall"
      ? storeyOf(project).walls.find((item) => item.id === selection.id)
      : undefined;
  const opening =
    selection?.kind === "window"
      ? storeyOf(project).windows.find((item) => item.id === selection.id)
      : undefined;
  if (selection?.kind === "reference")
    return (
      <div className="p-3">
        <ReferenceFields
          project={project}
          referenceId={selection.id}
          onChange={(next) => onChange(next, selection)}
        />
      </div>
    );
  if (!wall && !opening)
    return (
      <p className="p-3 text-xs text-muted-foreground">
        Wand, Fenster, Tür, Decke, Dach, Raum, Linie oder Schraffur auswählen, um die Eigenschaften
        hier zu bearbeiten.
      </p>
    );
  // The length is computed from the axis: shown to the millimetre, without float remainders
  // such as 4.336701000000005 (docs/IFC_IMPORT.md, N3); an unchanged value keeps the axis.
  const shownLength = wall ? Math.round(wallLength(wall) * 1000) / 1000 : 0;
  const fields = wall
    ? ([
        ["length", "Länge (m)", shownLength],
        ["thickness", "Stärke (m)", wall.thickness],
      ] as const)
    : ([
        ["sillHeight", "Brüstungshöhe (m)", opening!.sillHeight],
        ["width", "Breite (m)", opening!.width],
        ["height", "Höhe (m)", opening!.height],
        ["position", "Position (0–1)", opening!.position],
      ] as const);
  const run = (command: () => void) => {
    try {
      command();
      setError("");
    } catch (failure) {
      setError(
        failure instanceof Error && failure.name !== "ZodError"
          ? failure.message
          : "Nicht übernommen: Maße größer als null angeben und das Fenster ganz in seiner Wand lassen. Die Position liegt zwischen 0 und 1; die Brüstung darf null sein.",
      );
    }
  };
  return (
    <section className="flex flex-wrap items-end gap-x-4 gap-y-2" aria-label="Element properties">
      <h2 className="text-sm font-semibold">
        {wall ? "Wandeigenschaften" : "Fenstereigenschaften"}
      </h2>
      {wall &&
        storeyOf(project).wallJoins.some(
          (j) => j.first.wallId === wall.id || j.second.wallId === wall.id,
        ) && <span className="text-xs text-muted-foreground">Wandanschluss aktiv</span>}
      <p className="max-w-48 truncate font-mono text-[10px] text-muted-foreground">
        {wall?.id ?? opening?.id}
      </p>
      {opening && (
        <p className="max-w-48 truncate text-xs text-muted-foreground">Wand: {opening.wallId}</p>
      )}
      {/* Order of docs/EIGENSCHAFTENLEISTE.md: height (from the foot up), size, placement,
          specific, naming, notes. The layer is shown once in front of the bar. */}
      {wall && (
        <PropertyForm
          aria-label="Wandfußhöhe"
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const raw = String(new FormData(event.currentTarget).get("baseOffset") ?? "")
              .trim()
              .replace(",", ".");
            run(() => {
              const baseOffset = raw === "" ? NaN : Number(raw);
              if (!Number.isFinite(baseOffset))
                throw new Error("Bitte einen endlichen Z-Versatz in Metern eingeben.");
              if (baseOffset === (wall.baseOffset ?? 0)) return;
              onChange(updateWall(project, wall.id, { baseOffset }), selection);
            });
          }}
        >
          <label
            className="text-xs"
            title="Wandfuß relativ zur OK Rohdecke des zugeordneten Geschosses. Fenster folgen der Wand. Enter oder Feld verlassen übernimmt."
          >
            Z-Versatz zum Geschoss (m)
            <Input
              aria-label="Z-Versatz zum Geschoss (m)"
              name="baseOffset"
              inputMode="decimal"
              required
              defaultValue={wall.baseOffset ?? 0}
              className="mt-1 h-8 w-28"
            />
          </label>
        </PropertyForm>
      )}
      {wall && (
        <WallHeightProperties
          project={project}
          wall={wall}
          onChange={(next) => onChange(next, selection)}
        />
      )}
      <PropertyForm
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const number = (name: string) => {
            const raw = data.get(name);
            return typeof raw === "string" && raw.trim() !== "" ? Number(raw) : NaN;
          };
          run(() => {
            const changed = wall
              ? updateWall(project, wall.id, {
                  end:
                    number("length") === shownLength
                      ? wall.end
                      : endAtLength(wall, number("length")),
                  thickness: number("thickness"),
                })
              : updateWindow(project, opening!.id, {
                  width: number("width"),
                  height: number("height"),
                  sillHeight: number("sillHeight"),
                  position: number("position"),
                });
            onChange(changed, selection);
          });
        }}
        className="flex flex-wrap items-end gap-2"
      >
        {fields.map(([name, label, value]) => (
          <label key={name} className="block text-xs">
            {label}
            <Input
              name={name}
              type="number"
              step="any"
              required
              defaultValue={value}
              // With a build-up the thickness is the sum of its layers (docs/WANDAUFBAU.md).
              readOnly={name === "thickness" && !!wall?.assemblyId}
              title={
                name === "thickness" && wall?.assemblyId
                  ? "Aus dem Wandaufbau (Reiter Wandaufbau)"
                  : undefined
              }
              className="mt-1 h-8 w-28 read-only:opacity-60"
            />
          </label>
        ))}
      </PropertyForm>
      {wall && (
        <label
          className="text-xs"
          title="Außen oder innen an der Wandkante, alternativ mittig. Die Achse bleibt fest; der Wandkörper folgt."
        >
          Achslage
          <select
            aria-label="Wandachslage"
            className="ml-2 h-8 rounded border bg-background px-2"
            value={
              wall.bodyOffset === wall.thickness / 2
                ? "right"
                : wall.bodyOffset === -wall.thickness / 2
                  ? "left"
                  : wall.bodyOffset === 0
                    ? "centre"
                    : "custom"
            }
            onChange={(event) =>
              onWallOffset(
                project,
                wall.id,
                event.target.value === "right"
                  ? wall.thickness / 2
                  : event.target.value === "left"
                    ? -wall.thickness / 2
                    : 0,
              )
            }
          >
            <option value="right">Außen</option>
            <option value="centre">Mitte</option>
            <option value="left">Innen</option>
            <option value="custom" disabled>
              Individuell
            </option>
          </select>
        </label>
      )}
      {wall && (
        <PropertyForm
          className="flex items-end gap-2"
          aria-label="Wandkörperversatz"
          onSubmit={(event) => {
            event.preventDefault();
            const raw = String(new FormData(event.currentTarget).get("offset") ?? "")
              .trim()
              .replace(",", ".");
            const offset = raw === "" ? NaN : Number(raw);
            if (!Number.isFinite(offset)) {
              setError("Bitte einen endlichen Wandversatz in Metern eingeben.");
              return;
            }
            setError("");
            onWallOffset(project, wall.id, offset);
          }}
        >
          <label
            className="text-xs"
            title="Positiv links in Richtung vom Achsanfang zum Achsende. Die Zeichenachse bleibt fest."
          >
            Körperversatz (±{wall.thickness / 2} m)
            <Input
              aria-label="Wandkörperversatz (m)"
              name="offset"
              inputMode="decimal"
              required
              defaultValue={wall.bodyOffset}
              className="mt-1 h-8 w-24"
            />
          </label>
        </PropertyForm>
      )}
      {wall && renovationField && (
        <label className="block text-xs">
          Bauzustand
          <select
            aria-label="Bauzustand"
            className="mt-1 block h-8 rounded border bg-background px-1"
            value={wallRenovation(wall)}
            onChange={(e) =>
              run(() =>
                onChange(
                  setWallRenovation(project, [wall.id], e.target.value as WallRenovation),
                  selection,
                ),
              )
            }
          >
            {WALL_RENOVATIONS.map((status) => (
              <option key={status} value={status}>
                {WALL_RENOVATION_LABELS[status]}
              </option>
            ))}
          </select>
        </label>
      )}
      {opening && (
        <MarkField
          value={opening.mark ?? ""}
          hint={duplicateMarkHint(project, opening.id)}
          onApply={(mark) =>
            run(() =>
              onChange(
                setOpeningMark(project, { kind: "window", id: opening.id }, mark),
                selection,
              ),
            )
          }
        />
      )}
      {opening && <OverlapHint text={openingOverlapHintFor(project, opening.id)} />}
      {wall && (
        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          onClick={() =>
            run(() => {
              const id = `window-${crypto.randomUUID()}`;
              onChange(
                addWindow(project, {
                  id,
                  wallId: wall.id,
                  ...defaultDrawingWindow,
                  position: 0.5,
                  mark: newOpeningMark(project, "window"),
                  insert: WINDOW_INSERT_DEFAULTS,
                }),
                { kind: "window", id },
              );
            })
          }
        >
          Fenster mittig einfügen
        </Button>
      )}
      {error && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {error}
        </p>
      )}
      <p className="text-[10px] text-muted-foreground">
        Maße in Metern. Gespeichert wird mit „Projekt speichern“ als JSON-Datei.
      </p>
    </section>
  );
}
