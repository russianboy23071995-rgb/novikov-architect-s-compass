import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { GripHorizontal, GripVertical } from "lucide-react";
import { CHROME_MARGIN, STATUS_SPACE } from "./palette-layout";
import { captureDock, playDockFlip, type DockSnapshot } from "./dock-flip";
import {
  clampToStage,
  nudgeToolDock,
  placeToolDock,
  type DockOrientation,
  type ToolDock as Dock,
} from "./tool-dock";

/**
 * Frame of the tool rail (docs/OBERFLAECHE_MILCHGLAS.md, M4): drag it by the grip; at the left
 * edge of the stage it stands upright, elsewhere it floats as a horizontal bar. While dragging the
 * orientation already follows the pointer, and the switch glides (dock-flip.ts).
 */
export function ToolDock({
  dock,
  onDock,
  stage,
  top,
  right = 0,
  children,
}: {
  dock: Dock;
  onDock: (dock: Dock) => void;
  stage: RefObject<HTMLDivElement | null>;
  /** Top of the free stage below the properties bar (upright dock). */
  top: number;
  /** Width the navigator covers on the right: the floating bar stays left of it. */
  right?: number;
  children: (grip: ReactNode, orientation: DockOrientation) => ReactNode;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; dx: number; dy: number } | null>(null);
  const flip = useRef<DockSnapshot | null>(null);
  // Last measured size of the horizontal bar, to keep it inside the stage while dragging.
  const barSize = useRef({ width: 900, height: 52 });
  const [live, setLive] = useState<Dock | null>(null);
  const shown = live ?? dock;
  const bar = () => frame.current?.querySelector<HTMLElement>("aside") ?? null;
  const stageSize = () => {
    const el = stage.current;
    return { width: (el?.clientWidth ?? 1200) - right, height: el?.clientHeight ?? 800 };
  };
  const move = (next: Dock, commit: boolean) => {
    const el = bar();
    if (el && next.orientation !== shown.orientation) flip.current = captureDock(el);
    if (commit) {
      setLive(null);
      onDock(next);
    } else setLive(next);
  };

  useLayoutEffect(() => {
    const el = frame.current?.querySelector<HTMLElement>("aside");
    if (el && shown.orientation === "horizontal")
      barSize.current = { width: el.offsetWidth, height: el.offsetHeight };
    if (el && flip.current) playDockFlip(el, flip.current);
    flip.current = null;
  }, [shown.orientation]);

  // A smaller window keeps the floating bar inside the stage.
  useEffect(() => {
    if (dock.orientation !== "horizontal") return;
    const fit = () => {
      // Not laid out yet (first paint, hidden tab): nothing to fit against.
      if ((stage.current?.clientHeight ?? 0) < 200) return;
      const next = clampToStage(dock, stageSize(), barSize.current);
      if (next.x !== dock.x || next.y !== dock.y) onDock({ ...dock, ...next });
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  });

  const upright = shown.orientation === "vertical";
  const Grip = upright ? GripHorizontal : GripVertical;
  const grip = (
    <button
      type="button"
      data-fl
      aria-label="Werkzeugleiste verschieben"
      title="Ziehen: verschieben · links ablegen: senkrecht · Pfeiltasten: schrittweise"
      className={
        "grid shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted-foreground/60 hover:bg-[var(--akzent-weich)] hover:text-foreground active:cursor-grabbing " +
        (upright ? "h-4 w-[40px]" : "h-[40px] w-4")
      }
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        const rect = frame.current?.getBoundingClientRect();
        if (!rect) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = {
          id: event.pointerId,
          dx: event.clientX - rect.left,
          dy: event.clientY - rect.top,
        };
      }}
      onPointerMove={(event) => {
        const d = drag.current;
        const s = stage.current?.getBoundingClientRect();
        if (!d || d.id !== event.pointerId || !s) return;
        const point = { x: event.clientX - s.left - d.dx, y: event.clientY - s.top - d.dy };
        move(placeToolDock(point, stageSize(), barSize.current), false);
      }}
      onPointerUp={(event) => {
        if (drag.current?.id !== event.pointerId) return;
        drag.current = null;
        move(live ?? dock, true);
      }}
      onPointerCancel={() => {
        drag.current = null;
        setLive(null);
      }}
      onKeyDown={(event) => {
        const next = nudgeToolDock(dock, event.key, event.shiftKey, stageSize(), barSize.current);
        if (!next) return;
        event.preventDefault();
        move(next, true);
      }}
    >
      <Grip className="size-3.5" />
    </button>
  );
  return (
    <div
      ref={frame}
      className={upright ? "absolute z-20" : "absolute z-30"}
      style={
        upright
          ? { left: CHROME_MARGIN, top, bottom: STATUS_SPACE }
          : {
              left: shown.x,
              top: shown.y,
              transition: live ? undefined : "left 180ms ease, top 180ms ease",
            }
      }
    >
      {children(grip, shown.orientation)}
    </div>
  );
}
