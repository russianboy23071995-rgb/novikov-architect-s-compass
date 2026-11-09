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
              "relative h-[40px] w-[40px] shrink-0 rounded-[11px] border border-transparent text-muted-foreground transition-colors duration-150 hover:bg-[rgb(14_40_60/6%)] hover:text-foreground",
              planned &&
                "cursor-not-allowed opacity-40 hover:border-transparent hover:bg-transparent",
              active &&
                "border-transparent bg-[var(--akzent-weich)] text-[color:var(--pikto-aktiv)] hover:bg-[var(--akzent-weich)]",
            )}
          >
            {tool.pictogram ? (
              <Pictogram group="werkzeuge" name={tool.pictogram} active={active} size={21} />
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
        "glass-panel-strong z-20 flex shrink-0 overflow-hidden rounded-[18px]",
        upright ? "h-full w-[52px] flex-col" : "h-[52px] max-w-[calc(100vw-3rem)] flex-row",
      )}
      aria-label="CAD tools"
    >
      <div
        className={cn(
          "flex flex-1 items-center gap-[2px]",
          upright
            ? "scrollbar-none flex-col overflow-y-auto p-[6px]"
            : "scrollbar-none flex-row overflow-x-auto p-[6px]",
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
              // A plain line as in Variante 2 (V6); the group's name stays in the tooltip.
              className={cn(
                "shrink-0 bg-[rgb(14_40_60/12%)]",
                upright ? "mx-auto my-[5px] h-px w-[26px]" : "mx-[5px] my-auto h-[26px] w-px",
              )}
            />
            {layout[group.id].map((id) => {
              const tool = RAIL_TOOLS[id];
              return tool ? button(tool) : null;
            })}
          </Fragment>
        ))}
      </div>
      <div className={cn("flex items-center", upright ? "flex-col px-[6px] pb-[6px]" : "pr-[6px]")}>
        <span
          aria-hidden="true"
          className={cn(
            "bg-[rgb(14_40_60/12%)]",
            upright ? "mb-[5px] h-px w-[26px]" : "mr-[5px] h-[26px] w-px",
          )}
        />
        <Tooltip delayDuration={250}>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              data-fl
              className={cn(
                "rounded-[11px] text-muted-foreground",
                upright ? "h-8 w-[40px]" : "h-[40px] w-8",
              )}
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
