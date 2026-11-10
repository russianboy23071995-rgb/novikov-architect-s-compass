import { closedContour } from "@/application/direct-edit/contour";
import { useEffect, useRef, useState } from "react";
import type { Point, Project } from "../../domain/project/schema.ts";
import type { Selection } from "./bim-view.ts";
import { clampMenuPosition, selectionSummary } from "./demand-menu.ts";
import type { EditAction } from "@/application/direct-edit/session";
import { GripHorizontal } from "lucide-react";
import { DEMAND_ICONS } from "./demand-icons";

/** One command of the on-demand menu: its symbol only; name as tooltip and accessible name. */
function Cmd({
  command,
  label,
  icon,
  onClick,
  danger = false,
}: {
  command: string;
  label: string;
  icon: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      data-command={command}
      aria-label={label}
      title={label}
      onClick={onClick}
      className={
        "flex size-[30px] items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--akzent)] " +
        (danger
          ? "text-destructive hover:bg-destructive/10"
          : "text-foreground/80 hover:bg-[var(--akzent-weich)] hover:text-[color:var(--akzent)]")
      }
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="18"
        height="18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={icon} />
      </svg>
    </button>
  );
}

export function DemandMenu({
  calibrationControls,
  project,
  selection,
  position,
  onPosition,
  onResetPosition,
  onInfo,
  pointIndex,
  edgeIndex,
  onAction,
  onReferences,
  onChainAction,
  onMoveSelection,
  onDeleteSelection,
  selectionCount = 0,
  solid = false,
}: {
  /** Opened from the 3D view: slab outlines are edited in the plan only. */
  solid?: boolean;
  calibrationControls?: import("react").ReactNode;
  onMoveSelection?: (() => void) | undefined;
  /** Shared delete operation for the current selection (single or multiple elements). */
  onDeleteSelection?: (() => void) | undefined;
  selectionCount?: number;
  project: Project;
  selection: Selection;
  position: Point;
  onPosition: (point: Point) => void;
  /** Forget the remembered position, so the menu follows the cursor again. */
  onResetPosition?: (() => void) | undefined;
  onInfo: () => void;
  pointIndex: number | null;
  edgeIndex?: number | null;
  onAction: (action: EditAction) => void;
  onReferences?: (() => void) | undefined;
  /** Chain edits of a selected dimension chain (docs/MASSKETTE.md, M2–M4). */
  onChainAction?: ((action: "add" | "remove" | "line") => void) | undefined;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; pointer: Point; origin: Point } | null>(null);
  const [bounds, setBounds] = useState<Parameters<typeof clampMenuPosition>[1]>({
    width: 1024,
    height: 768,
    menuWidth: 240,
    menuHeight: 160,
  });
  useEffect(() => {
    // The command bar is an obstacle: the menu must never cover it (it grows with previews).
    const obstacles = () => [...document.querySelectorAll("[data-menu-obstacle]")];
    const measure = () => {
      const rect = panel.current?.getBoundingClientRect();
      setBounds({
        width: window.innerWidth,
        height: window.innerHeight,
        menuWidth: rect?.width ?? 240,
        menuHeight: rect?.height ?? 160,
        obstacles: obstacles().map((element) => {
          const { left, top, right, bottom } = element.getBoundingClientRect();
          return { left, top, right, bottom };
        }),
      });
    };
    const observer = new ResizeObserver(measure);
    if (panel.current) observer.observe(panel.current);
    for (const element of obstacles()) observer.observe(element);
    window.addEventListener("resize", measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  const visible = clampMenuPosition(position, bounds);
  const summary = selectionSummary(project, selection);
  // Wall-hosted openings only move along their wall.
  const opening = selection?.kind === "window" || selection?.kind === "door";
  const heading =
    (selectionCount > 1 ? `${selectionCount} Elemente` : (summary?.title ?? "Fanghilfen")) +
    (summary && edgeIndex != null ? ` · Seite ${edgeIndex + 1}` : "") +
    (summary && pointIndex !== null ? ` · Punkt ${pointIndex + 1}` : "");
  if (!summary && !onReferences && !onMoveSelection && !onDeleteSelection && !calibrationControls)
    return null;
  return (
    <div
      ref={panel}
      id="Demand_menu"
      role="region"
      aria-label="Elementmenü"
      data-testid="demand-menu"
      className="glass-panel-strong fixed z-50 w-max max-w-[calc(100vw-16px)] overflow-auto rounded-xl p-1 text-[11px] leading-tight"
      style={{ left: visible.x, top: visible.y, maxHeight: "calc(100vh - 16px)" }}
    >
      <button
        type="button"
        aria-label="Menü verschieben"
        title={`${heading} · Ziehen oder Pfeiltasten: Position merken · Doppelklick: wieder am Mauszeiger`}
        onDoubleClick={() => onResetPosition?.()}
        className="mb-0.5 flex h-3.5 w-full touch-none cursor-move items-center justify-center rounded-md text-muted-foreground/60 hover:bg-[var(--akzent-weich)] hover:text-foreground"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = {
            id: event.pointerId,
            pointer: { x: event.clientX, y: event.clientY },
            origin: visible,
          };
        }}
        onPointerMove={(event) => {
          const active = drag.current;
          if (!active || active.id !== event.pointerId) return;
          onPosition(
            clampMenuPosition(
              {
                x: active.origin.x + event.clientX - active.pointer.x,
                y: active.origin.y + event.clientY - active.pointer.y,
              },
              bounds,
            ),
          );
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
        onKeyDown={(event) => {
          const offset = {
            ArrowLeft: [-10, 0],
            ArrowRight: [10, 0],
            ArrowUp: [0, -10],
            ArrowDown: [0, 10],
          }[event.key];
          if (!offset) return;
          event.preventDefault();
          event.stopPropagation();
          onPosition(
            clampMenuPosition({ x: visible.x + offset[0]!, y: visible.y + offset[1]! }, bounds),
          );
        }}
      >
        <GripHorizontal className="size-3.5" aria-hidden="true" />
        <span className="sr-only">{heading}</span>
      </button>

      {calibrationControls && <div className="mb-1 grid gap-px">{calibrationControls}</div>}
      {/* Symbols only, as small as possible (OD1); the name stays as tooltip and accessible
          name. Order and conditions as before. */}
      <div className="grid grid-cols-5 gap-px">
        {onMoveSelection && (
          <Cmd
            command="move-selection"
            label={selectionCount === 1 ? "Element frei bewegen" : "Auswahl frei bewegen"}
            icon={DEMAND_ICONS.move}
            onClick={onMoveSelection}
          />
        )}
        {/* A drawing placed on a layout is read only: no reference points in it (LAYOUTBUCH.md). */}
        {onReferences && selection?.kind !== "dimension" && selection?.kind !== "drawing" && (
          <Cmd
            command="references"
            label="Referenzen auswählen"
            icon={DEMAND_ICONS.references}
            onClick={onReferences}
          />
        )}
        {selection?.kind === "dimension" && summary && onChainAction && (
          <>
            <Cmd
              command="chain-add"
              label="Punkt hinzufügen"
              icon={DEMAND_ICONS.chainAdd}
              onClick={() => onChainAction("add")}
            />
            <Cmd
              command="chain-remove"
              label="Punkt entfernen"
              icon={DEMAND_ICONS.chainRemove}
              onClick={() => onChainAction("remove")}
            />
            <Cmd
              command="chain-line"
              label="Maßlinie verschieben"
              icon={DEMAND_ICONS.chainLine}
              onClick={() => onChainAction("line")}
            />
            <Cmd
              command="move"
              label="Ganze Kette verschieben"
              icon={DEMAND_ICONS.chainMove}
              onClick={() => onAction("move")}
            />
            <Cmd
              command="tool-settings"
              label="Werkzeugeigenschaften"
              icon={DEMAND_ICONS.settings}
              onClick={onInfo}
            />
          </>
        )}
        {selection &&
          selection.kind !== "reference" &&
          selection.kind !== "dimension" &&
          summary && (
            <>
              {/* Slab outlines are edited in the plan only (docs/SLAB_ELEMENT.md, E1). */}
              {/* Roof outlines likewise (docs/ROOF_ELEMENT.md, D3). */}
              {((selection.kind !== "slab" &&
                selection.kind !== "slabOpening" &&
                selection.kind !== "roof") ||
                !solid) && (
                <>
                  {closedContour(project, selection) && (
                    <Cmd
                      command="offset"
                      label="Kontur versetzen (Offset)"
                      icon={DEMAND_ICONS.offset}
                      onClick={() => onAction("offset")}
                    />
                  )}
                  {edgeIndex != null && (
                    <>
                      <Cmd
                        command="insert"
                        label="Knicken"
                        icon={DEMAND_ICONS.kink}
                        onClick={() => onAction("insert")}
                      />
                      <Cmd
                        command="edge"
                        label="Seite strecken"
                        icon={DEMAND_ICONS.edge}
                        onClick={() => onAction("edge")}
                      />
                    </>
                  )}
                  {!opening && pointIndex !== null && (
                    <>
                      <Cmd
                        command="point"
                        label="Punkt frei bewegen"
                        icon={DEMAND_ICONS.point}
                        onClick={() => onAction("point")}
                      />
                      <Cmd
                        command="stretch"
                        label="Punkt in Flucht strecken"
                        icon={DEMAND_ICONS.stretch}
                        onClick={() => onAction("stretch")}
                      />
                    </>
                  )}
                </>
              )}
              {!opening && selection.kind !== "terrain" && (
                <Cmd
                  command="move"
                  label="Element frei bewegen"
                  icon={DEMAND_ICONS.move}
                  onClick={() => onAction("move")}
                />
              )}
              {edgeIndex == null &&
                selection.kind !== "slab" &&
                selection.kind !== "slabOpening" &&
                selection.kind !== "drawing" &&
                selection.kind !== "roof" &&
                selection.kind !== "column" &&
                selection.kind !== "railing" &&
                selection.kind !== "roofWindow" &&
                selection.kind !== "object" &&
                selection.kind !== "terrain" &&
                selection.kind !== "stair" &&
                selection.kind !== "text" && (
                  <Cmd
                    command="axis"
                    label={
                      selection.kind === "window"
                        ? "Fenster entlang Wand"
                        : selection.kind === "door"
                          ? "Tür entlang Wand"
                          : "Element entlang Achse"
                    }
                    icon={opening ? DEMAND_ICONS.wallAxis : DEMAND_ICONS.axis}
                    onClick={() => onAction("axis")}
                  />
                )}
              {!opening && selection.kind !== "terrain" && (
                <>
                  <Cmd
                    command="x"
                    label="Element auf X-Achse"
                    icon={DEMAND_ICONS.x}
                    onClick={() => onAction("x")}
                  />
                  <Cmd
                    command="y"
                    label="Element auf Y-Achse"
                    icon={DEMAND_ICONS.y}
                    onClick={() => onAction("y")}
                  />
                </>
              )}
              <Cmd
                command="tool-settings"
                label="Werkzeugeigenschaften"
                icon={DEMAND_ICONS.settings}
                onClick={onInfo}
              />
            </>
          )}
        {onDeleteSelection && (
          <Cmd
            command="delete"
            label={`${selectionCount > 1 ? "Auswahl löschen" : "Löschen"} (Entf)`}
            icon={DEMAND_ICONS.delete}
            onClick={onDeleteSelection}
            danger
          />
        )}
      </div>
    </div>
  );
}
