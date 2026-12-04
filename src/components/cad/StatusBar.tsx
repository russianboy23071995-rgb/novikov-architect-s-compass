import { useEffect, useRef, useState, type ReactNode } from "react";
import { GridControls } from "./GridControls";
import type { GridSettings } from "@/application/snapping/grid-settings";
import {
  ChevronUp,
  CircleDot,
  Grid3X3,
  Magnet,
  MoveHorizontal,
  MousePointer2,
  Star,
} from "lucide-react";
import { UNIVERSE_EVENT } from "./UniverseEgg";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ACTIVE_CONTROL } from "./active-control";

/** Minimal strip until the pointer rests on it this long, then the full bar (M5). */
const REVEAL_MS = 500;
const HIDE_MS = 250;

export function StatusBar({
  storeyName,
  zoomSlot,
  zoomKind,
  recoveryStatus,
  grid,
  gridSettings,
  onGridSettings,
  snap,
  ortho,
  selection,
  onGrid,
  onSnap,
  onOrtho,
}: {
  storeyName: string;
  recoveryStatus?: ReactNode;
  zoomSlot: (element: HTMLDivElement | null) => void;
  /** Tabs stay mounted, each with its zoom bar: only the shown one appears (docs/TABS.md). */
  zoomKind: "plan" | "solid" | "layout";
  gridSettings: GridSettings;
  onGridSettings: (value: GridSettings) => void;
  grid: boolean;
  snap: boolean;
  ortho: boolean;
  selection: number;
  onGrid: () => void;
  onSnap: () => void;
  onOrtho: () => void;
}) {
  const toggleClass = (active: boolean) =>
    cn(
      "h-6 rounded-sm px-2 text-[11px] font-normal text-muted-foreground hover:text-foreground",
      active && ACTIVE_CONTROL,
    );
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const footer = useRef<HTMLElement>(null);
  const later = (next: boolean, ms: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(next), ms);
  };
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  const dot = (on: boolean) =>
    cn(
      "size-[5px] rounded-full",
      on ? "bg-[var(--pikto-aktiv)]" : "border border-muted-foreground/40",
    );
  // Status bar in two modes (docs/OBERFLAECHE_MILCHGLAS.md, M5): a quiet 20 px strip with the
  // essentials; resting the pointer on it for 0.5 s (or focusing into it) slides the full bar
  // up over the canvas. It keeps its 20 px in the layout, so the canvas never jumps.
  return (
    <div className="relative z-40 h-5 shrink-0">
      <footer
        ref={footer}
        aria-label="Statusleiste"
        className={cn(
          "glass-panel absolute inset-x-0 bottom-0 overflow-hidden rounded-[10px] transition-[height,opacity] duration-200 ease-out",
          open ? "h-[30px] opacity-100" : "h-5 opacity-75",
        )}
        onPointerEnter={() => later(true, REVEAL_MS)}
        onPointerLeave={() => {
          // An open grid menu keeps focus inside: stay open until it closes.
          if (footer.current?.contains(document.activeElement)) return;
          later(false, HIDE_MS);
        }}
        onFocus={() => later(true, 0)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null))
            later(false, HIDE_MS);
        }}
      >
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 flex items-center gap-3 whitespace-nowrap pl-3 pr-7 text-[10.5px] text-muted-foreground/70 transition-opacity duration-200",
            open ? "opacity-0" : "opacity-100",
          )}
        >
          <span className="flex items-center gap-1">
            <span className={dot(grid)} />
            Raster
          </span>
          <span className="flex items-center gap-1">
            <span className={dot(snap)} />
            Fang
          </span>
          <span className="flex items-center gap-1">
            <span className={dot(ortho)} />
            Ortho
          </span>
          <span className="ml-auto">{selection} ausgewählt</span>
          <span>{storeyName}</span>
          <ChevronUp className="size-3" />
        </div>
        <div
          className={cn(
            "flex h-[30px] items-center gap-1 pl-2 pr-7 transition-opacity duration-200",
            open ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        >
          {recoveryStatus}
          <div className="h-3 w-px bg-border" />
          <div
            ref={zoomSlot}
            className={cn(
              "shrink-0 [&>*]:hidden",
              zoomKind === "plan" && "[&>[data-zoom-kind=plan]]:flex",
              zoomKind === "solid" && "[&>[data-zoom-kind=solid]]:flex",
              zoomKind === "layout" && "[&>[data-zoom-kind=layout]]:flex",
            )}
          />
          <div className="h-3 w-px bg-border" />
          <Button variant="ghost" className={toggleClass(grid)} onClick={onGrid}>
            <Grid3X3 /> Raster
          </Button>
          <Button
            variant="ghost"
            className={toggleClass(snap)}
            onClick={onSnap}
            title="Rasterengine: an Ecken, Linien, Mitten, Schnittpunkten und Kanten einrasten. Rasterfang zusätzlich über den Schalter daneben."
          >
            <Magnet /> Rasterengine
          </Button>
          <GridControls value={gridSettings} onChange={onGridSettings} />
          <Button variant="ghost" className={toggleClass(ortho)} onClick={onOrtho}>
            <MoveHorizontal /> Ortho
          </Button>
          <div className="ml-auto flex items-center gap-3 whitespace-nowrap text-[11px] text-muted-foreground">
            <span className="hidden items-center gap-1 sm:flex">
              <MousePointer2 className="size-3" />
              {selection} ausgewählt
            </span>
            <span className="text-foreground">{storeyName}</span>
            <CircleDot className="size-3 text-status-ok" />
          </div>
        </div>
        {/* Easter egg (docs/EASTER_EGG.md): a grid tile falls, a small universe shows behind it. */}
        <button
          type="button"
          aria-label="Kleines Universum"
          title="✦"
          className="absolute right-1.5 bottom-0 flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground/50 transition-colors hover:text-amber-400 focus-visible:text-amber-400 focus-visible:outline-none"
          onClick={() => window.dispatchEvent(new Event(UNIVERSE_EVENT))}
        >
          <Star className="size-2.5" />
        </button>
      </footer>
    </div>
  );
}
