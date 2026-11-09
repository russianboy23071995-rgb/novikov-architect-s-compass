import { Fragment, type ReactNode } from "react";
import { withStableHandlers } from "./stable-handlers";
import { Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { CadTool, ToolId } from "./cad-types";
import { RAIL_TOOLS, SELECT_TOOL } from "./rail-tools";
import { Pictogram } from "./Pictogram";
import { TOOL_GROUPS, type ToolLayout } from "./tool-layout";

type ToolRailProps = {
  activeTool: ToolId;
  layout: ToolLayout;
  onSelect: (tool: ToolId) => void;
  /** Double click opens detailed tool settings; a single click still selects the tool. */
  onSettings?: (tool: ToolId) => void;
  /** Opens the window to arrange the tools. */
  onCustomize: () => void;
  /** Only these tools work here (Plankopfplaner, docs/PLANKOPF.md); the others are greyed. */
  allowed?: ReadonlySet<ToolId> | undefined;
  /** Upright at the left edge or a horizontal bar (docs/OBERFLAECHE_MILCHGLAS.md, M4). */
  orientation?: "vertical" | "horizontal";
  /** Drag handle of the dock, first in the bar. */
  grip?: ReactNode;
};

/** Compact tool rail without labels (user decision 01.11.2026): name and key in the tooltip. */
/** Memoised with stable callbacks (docs/TABS.md). */
export const ToolRail = withStableHandlers(function ToolRail({
  activeTool,
  layout,
  onSelect,
  onSettings,
  onCustomize,
  allowed,
  orientation = "vertical",
  grip,
}: ToolRailProps) {
  const upright = orientation === "vertical";
  const button = (tool: CadTool) => {
    const active = activeTool === tool.id;
    const blocked = !!allowed && !allowed.has(tool.id);
    // Planned tools stay greyed until they exist (WL3); not disabled, so the tooltip says so.
    const planned = !!tool.planned;
    return (
      <Tooltip key={tool.id} delayDuration={250}>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            data-fl
            aria-label={`${tool.label} tool`}
            aria-pressed={active}
            disabled={blocked}
            aria-disabled={planned || undefined}
            onClick={() => !planned && onSelect(tool.id)}
            onDoubleClick={() => !planned && onSettings?.(tool.id)}
            className={cn(
              "relative h-9 w-9 shrink-0 rounded-md border border-transparent text-muted-foreground transition-all duration-150 hover:border-border hover:bg-accent hover:text-foreground",
              planned &&
                "cursor-not-allowed opacity-40 hover:border-transparent hover:bg-transparent",
              active &&
                "border-transparent bg-[var(--akzent-weich)] text-[color:var(--pikto-aktiv)] hover:bg-[var(--akzent-weich)]",
            )}
          >
            {active && (
              <span
                className={cn(
                  "absolute rounded bg-[var(--pikto-aktiv)]",
                  upright ? "-left-1 h-5 w-0.5" : "-bottom-1 h-0.5 w-5",
                )}
              />
            )}
            {tool.pictogram ? (
              <Pictogram group="werkzeuge" name={tool.pictogram} active={active} size={24} />
            ) : (
              <tool.icon className="size-[18px]" strokeWidth={1.65} />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent
          side={upright ? "right" : "top"}
          className="border border-border bg-popover text-popover-foreground"
        >
          {tool.label} <span className="ml-2 text-muted-foreground">{tool.shortcut}</span>
          {tool.planned && <span className="ml-2 text-muted-foreground">kommt später</span>}
          {tool.id !== "select" && !tool.planned && (
            <span className="ml-2 text-muted-foreground">Doppelklick: Einstellungen</span>
          )}
        </TooltipContent>
      </Tooltip>
    );
  };
  return (
    <aside
      className={cn(
        "glass-panel-strong z-20 flex shrink-0 overflow-hidden rounded-2xl",
        upright ? "h-full w-12 flex-col" : "h-12 max-w-[calc(100vw-3rem)] flex-row",
      )}
      aria-label="CAD tools"
    >
      <div
        className={cn(
          "flex flex-1 items-center gap-1",
          upright
            ? "flex-col overflow-y-auto px-1.5 pb-2 pt-1.5"
            : "scrollbar-none flex-row overflow-x-auto py-1.5 pl-1 pr-1.5",
        )}
      >
        {grip}
        {button(SELECT_TOOL)}
        {TOOL_GROUPS.map((group) => (
          <Fragment key={group.id}>
            <div
              role="separator"
              aria-orientation={upright ? "horizontal" : "vertical"}
              aria-label={group.label}
              title={group.label}
              data-fl
              className={cn(
                "shrink-0 text-center text-[8px] font-semibold tracking-wide text-muted-foreground/80",
                upright
                  ? "mt-1 w-full border-t border-border pt-0.5"
                  : "ml-1 flex h-9 w-4 items-center justify-center border-l border-border pl-1",
              )}
            >
              {group.short}
            </div>
            {layout[group.id].map((id) => {
              const tool = RAIL_TOOLS[id];
              return tool ? button(tool) : null;
            })}
          </Fragment>
        ))}
      </div>
      <div className={cn("border-border p-1.5", upright ? "border-t" : "border-l")}>
        <Tooltip delayDuration={250}>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              data-fl
              className={cn("text-muted-foreground", upright ? "h-8 w-full" : "h-9 w-8")}
              onClick={onCustomize}
              aria-label="Werkzeugleiste anpassen"
            >
              <Settings2 />
            </Button>
          </TooltipTrigger>
          <TooltipContent side={upright ? "right" : "top"}>Werkzeugleiste anpassen</TooltipContent>
        </Tooltip>
      </div>
    </aside>
  );
});
