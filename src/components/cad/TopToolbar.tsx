import type { VisibilityAction } from "@/application/layers/visibility-actions";
import { withStableHandlers } from "./stable-handlers";
import {
  Ruler,
  Filter,
  EyeOff,
  Focus,
  Layers2,
  Contrast,
  Menu,
  PanelRightOpen,
  Redo2,
  Save,
  Settings,
  Undo2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { ACTIVE_CONTROL } from "./active-control";
import { BrandMark } from "./BrandMark";

type TopToolbarProps = {
  storeyName: string;
  /** Model differs from the last saved or opened file (docs/DATEISICHERHEIT.md, S1). */
  unsaved?: boolean;
  /** Layers of the project and how many of them are hidden now (V2, right end of row 2). */
  layerCount: number;
  hiddenLayerCount: number;
  onPenSets: () => void;
  onLineCreator: () => void;
  onHatchLibrary: () => void;
  onMeasure: () => void;
  /** Filter (docs/FILTER.md, L45): a function, opens its window. */
  onFilter: () => void;
  filterOpen: boolean;
  /** Why the filter is not available in this view; undefined when it is. */
  filterBlocked?: string | undefined;
  measuring: boolean;
  onImportImage: () => void;
  onCanvasDisplay: () => void;
  /** Edit → Tastenkürzel (docs/TASTENKUERZEL.md). */
  onHotkeys: () => void;
  /** Desktop only (docs/MCP.md): Werkzeuge → KI-Anschluss. */
  onMcp?: (() => void) | undefined;
  navigatorOpen: boolean;
  onNavigator: () => void;
  onAction: (text: string) => void;
  onExportIfc: () => void;
  exportingIfc: boolean;
  onSave: () => void;
  /** Desktop only (docs/DESKTOP.md): save to a new file through the system dialog. */
  onSaveAs?: (() => void) | undefined;
  /** Desktop only: the last opened or saved project files, newest first. */
  recentFiles?: readonly { path: string; name: string }[] | undefined;
  onOpenRecent?: (path: string) => void;
  onOpen: () => void;
  onRecovery: () => void;
  /** File → Importieren (docs/IFC_IMPORT.md, F0): the imported content becomes own model. */
  onImportDxf: () => void;
  /** Datei → Importieren → PDF: the page as lines (docs/PDF_VEKTORIMPORT.md, PV2). */
  onImportPdf: () => void;
  onImportIfc: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  /** Older undo steps were dropped to stay within the history memory budget. */
  historyTrimmed?: boolean;
  onLayers: () => void;
  onRoomList: () => void;
  onLivingList: () => void;
  /** Element list with quantities (docs/MENGEN.md, ML2). */
  onElementList: () => void;
  /** Opens the Plankopfplaner (docs/PLANKOPF.md). */
  onTitleBlockPlanner: () => void;
  /** Project information for automatic texts (docs/PLANKOPF.md, AT2). */
  onProjectInfo: () => void;
  /** Modify menu (docs/KONTEXTMENUE.md): only Pipette and trimming, no delete or order. */
  onPipette: () => void;
  canPipette: boolean;
  onTrim: () => void;
  canTrim: boolean;
  onUntrim: () => void;
  canUntrim: boolean;
  canUndoVisibility: boolean;
  canRedoVisibility: boolean;
  selectedLayer: { id: string; name: string } | null;
  onLayerVisibility: (action: VisibilityAction) => void;
};

/** Menu bar entries (M2): small, quiet, black on hover. */
const MENU = "h-6 px-2 text-[11.5px] font-normal text-muted-foreground/85 hover:text-foreground";

function IconControl({
  label,
  children,
  onClick,
  active,
  disabled,
  hint,
}: {
  label: string;
  /** Second tooltip line, e.g. why a control behaves differently. */
  hint?: string;
  children: React.ReactNode;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <Tooltip delayDuration={300}>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={label}
          aria-pressed={active}
          onClick={onClick}
          disabled={disabled}
          className={cn(
            "size-7 rounded-md text-muted-foreground hover:bg-[var(--akzent-weich)] hover:text-foreground [&_svg]:size-4",
            active && ACTIVE_CONTROL,
          )}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {label}
        {hint && <div className="text-[10px] opacity-80">{hint}</div>}
      </TooltipContent>
    </Tooltip>
  );
}

/** Ctrl+S / Cmd+S (docs/DESKTOP.md); menus render only when opened, so navigator is present. */
const isMacLike = () =>
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** The application menus (M2), shared by the menu bar and the folded menu below 1280 px (P2). */
function applicationMenus(props: TopToolbarProps) {
  const saveShortcut = isMacLike() ? "⌘S" : "Strg+S";
  return [
    {
      label: "Datei",
      items: (
        <>
          <DropdownMenuItem onSelect={props.onSave}>
            Projektdatei speichern
            <DropdownMenuShortcut>{saveShortcut}</DropdownMenuShortcut>
          </DropdownMenuItem>
          {props.onSaveAs && (
            <DropdownMenuItem onSelect={props.onSaveAs}>
              Speichern unter…
              <DropdownMenuShortcut>{isMacLike() ? "⇧⌘S" : "Strg+⇧+S"}</DropdownMenuShortcut>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={props.onOpen}>Projektdatei öffnen</DropdownMenuItem>
          {!!props.recentFiles?.length && (
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>Zuletzt geöffnet</DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                {props.recentFiles.map((file) => (
                  <DropdownMenuItem
                    key={file.path}
                    title={file.path}
                    onSelect={() => props.onOpenRecent?.(file.path)}
                  >
                    {file.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          )}
          <DropdownMenuItem disabled={props.exportingIfc} onSelect={props.onExportIfc}>
            {props.exportingIfc ? "IFC wird exportiert…" : "IFC exportieren"}
          </DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>Importieren</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem onSelect={props.onImportPdf}>PDF…</DropdownMenuItem>
              <DropdownMenuItem onSelect={props.onImportDxf}>DXF…</DropdownMenuItem>
              <DropdownMenuItem onSelect={props.onImportIfc}>IFC…</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={props.onRecovery}>Lokale Wiederherstellung…</DropdownMenuItem>
        </>
      ),
    },
    {
      label: "Bearbeiten",
      items: <DropdownMenuItem onSelect={props.onHotkeys}>Tastenkürzel…</DropdownMenuItem>,
    },
    {
      label: "Ansicht",
      items: <DropdownMenuItem onSelect={props.onCanvasDisplay}>Darstellung…</DropdownMenuItem>,
    },
    {
      label: "Einfügen",
      items: (
        <DropdownMenuItem onSelect={props.onImportImage}>
          Bildreferenz importieren…
        </DropdownMenuItem>
      ),
    },
    {
      label: "Ändern",
      items: (
        <>
          <DropdownMenuItem disabled={!props.canPipette} onSelect={props.onPipette}>
            Parameter übernehmen (Pipette)
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={!props.canTrim}
            title={props.canTrim ? undefined : "Wände und genau ein Dach auswählen."}
            onSelect={props.onTrim}
          >
            Trimmen…
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!props.canUntrim} onSelect={props.onUntrim}>
            Trimmung aufheben
          </DropdownMenuItem>
        </>
      ),
    },
    {
      label: "Werkzeuge",
      items: (
        <>
          {props.onMcp && (
            <DropdownMenuItem onSelect={props.onMcp}>KI-Anschluss (MCP)…</DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={props.onPenSets}>Stifteset…</DropdownMenuItem>
          <DropdownMenuItem onSelect={props.onLineCreator}>Linien Creator…</DropdownMenuItem>
          <DropdownMenuItem onSelect={props.onHatchLibrary}>
            Schraffurenverwaltung…
          </DropdownMenuItem>
        </>
      ),
    },
  ];
}

/** Memoised with stable callbacks: workspace renders (tab switches, hover) skip it (docs/TABS.md). */
export const TopToolbar = withStableHandlers(function TopToolbar(props: TopToolbarProps) {
  return (
    // Two rows (docs/OBERFLAECHE_MILCHGLAS.md, M2): identity and menus, then the quick actions.
    <header className="glass-panel-strong z-40 shrink-0 overflow-hidden rounded-2xl">
      <div className="flex h-[36px] min-w-0 items-center gap-3 overflow-x-auto border-b border-[rgb(14_40_60/7%)] pl-3.5 pr-2">
        {/* Word mark and project, as in Variante 2 (V2). */}
        <div className="flex shrink-0 items-baseline gap-3 pr-1">
          <span className="flex items-center gap-1.5 text-[12px] font-semibold tracking-[0.05em] text-foreground">
            <BrandMark />
            NOVIKOV
          </span>
          <span className="truncate text-[11px] text-muted-foreground/75">
            BIM-Projekt · {props.storeyName}
          </span>
          {props.unsaved && (
            <span
              className="flex shrink-0 items-center gap-1 text-[11px] text-amber-700"
              title="Seit dem letzten Speichern geändert. Die lokale Autosicherung ersetzt keine Projektdatei."
            >
              <span aria-hidden="true" className="size-1.5 rounded-full bg-amber-500" />
              nicht gespeichert
            </span>
          )}
        </div>
        <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Application menu">
          {applicationMenus(props).map((menu) => (
            <DropdownMenu key={menu.label}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className={MENU}>
                  {menu.label}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>{menu.items}</DropdownMenuContent>
            </DropdownMenu>
          ))}
        </nav>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className={cn(MENU, "shrink-0")}>
              Organisation
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onSelect={props.onLayers}>Ebenen</DropdownMenuItem>
            <DropdownMenuItem onSelect={props.onRoomList}>Raumliste</DropdownMenuItem>
            <DropdownMenuItem onSelect={props.onLivingList}>Wohnflächenliste</DropdownMenuItem>
            <DropdownMenuItem onSelect={props.onElementList}>Bauteilliste</DropdownMenuItem>
            <DropdownMenuItem onSelect={props.onTitleBlockPlanner}>Plankopfplaner</DropdownMenuItem>
            <DropdownMenuItem onSelect={props.onProjectInfo}>Projektinformationen</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <div className="ml-auto flex shrink-0 items-center gap-0.5">
          <IconControl
            label="Project navigator"
            active={props.navigatorOpen}
            onClick={props.onNavigator}
          >
            <PanelRightOpen />
          </IconControl>
          <IconControl label="Settings" onClick={props.onCanvasDisplay}>
            <Settings />
          </IconControl>
          <Button variant="ghost" size="icon" className="size-8" aria-label="User profile">
            <span className="flex size-6 items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-[11px] font-semibold text-primary">
              CN
            </span>
          </Button>
          {/* Below 1280 px the menu bar folds into this button: the same menus as submenus (P2). */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-8 xl:hidden" aria-label="Menu">
                <Menu />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {applicationMenus(props).map((menu) => (
                <DropdownMenuSub key={menu.label}>
                  <DropdownMenuSubTrigger>{menu.label}</DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>{menu.items}</DropdownMenuSubContent>
                </DropdownMenuSub>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div
        role="toolbar"
        aria-label="Schnellzugriff"
        className="flex h-[36px] min-w-0 items-center gap-1 overflow-x-auto px-2"
      >
        <div className="flex shrink-0 items-center gap-0.5 pr-1">
          <IconControl
            label="Undo"
            onClick={props.onUndo}
            disabled={!props.canUndo}
            {...(props.historyTrimmed ? { hint: "Verlauf gekürzt (Speichergrenze)" } : {})}
          >
            <Undo2 />
          </IconControl>
          <IconControl label="Redo" onClick={props.onRedo} disabled={!props.canRedo}>
            <Redo2 />
          </IconControl>
          <IconControl label="Save project" onClick={props.onSave}>
            <Save />
          </IconControl>
        </div>
        <div
          role="group"
          aria-label="Ebenenumschalter"
          className="flex shrink-0 items-center gap-0.5 border-x border-[rgb(14_40_60/10%)] px-2"
        >
          <div className="mr-1 max-w-24 text-[10px] leading-tight">
            <span className="block font-semibold">Ebenen</span>
            <span
              className="block truncate text-muted-foreground"
              title={props.selectedLayer?.name}
            >
              {props.selectedLayer?.name ?? "Keine Auswahl"}
            </span>
          </div>
          <IconControl
            label="Ausgewählte Ebene unsichtbar stellen"
            disabled={!props.selectedLayer}
            onClick={() =>
              props.selectedLayer &&
              props.onLayerVisibility({ kind: "hide-selected", layerId: props.selectedLayer.id })
            }
          >
            <EyeOff />
          </IconControl>
          <IconControl
            label="Alle anderen Ebenen unsichtbar stellen"
            disabled={!props.selectedLayer}
            onClick={() =>
              props.selectedLayer &&
              props.onLayerVisibility({ kind: "hide-others", layerId: props.selectedLayer.id })
            }
          >
            <Focus />
          </IconControl>
          <IconControl
            label="Alle Ebenen unsichtbar stellen"
            onClick={() => props.onLayerVisibility({ kind: "hide-all" })}
          >
            <Layers2 />
          </IconControl>
          <IconControl
            label="Ebenensichtbarkeit umkehren"
            onClick={() => props.onLayerVisibility({ kind: "invert" })}
          >
            <Contrast />
          </IconControl>
          <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />
          <IconControl
            label="Ebenensichtbarkeit rückgängig"
            disabled={!props.canUndoVisibility}
            onClick={() => props.onLayerVisibility({ kind: "undo" })}
          >
            <Undo2 />
          </IconControl>
          <IconControl
            label="Ebenensichtbarkeit wiederholen"
            disabled={!props.canRedoVisibility}
            onClick={() => props.onLayerVisibility({ kind: "redo" })}
          >
            <Redo2 />
          </IconControl>
        </div>
        <div className="flex shrink-0 items-center gap-0.5 pl-1">
          <IconControl label="Messen" onClick={props.onMeasure} active={props.measuring}>
            <Ruler className="size-4" />
          </IconControl>
          <IconControl
            label="Filter"
            onClick={props.onFilter}
            active={props.filterOpen}
            {...(props.filterBlocked ? { hint: props.filterBlocked } : {})}
          >
            <Filter className="size-4" />
          </IconControl>
        </div>
        <span className="ml-auto shrink-0 whitespace-nowrap pr-1.5 text-[11px] text-muted-foreground/75">
          {props.layerCount - props.hiddenLayerCount} von {props.layerCount} Ebenen sichtbar
        </span>
      </div>
    </header>
  );
});
