import { allStoreyElements } from "@/domain/elements/registry";
import type { BuildingChange } from "@/application/storeys/actions";
import { storeyOf } from "../../domain/storeys/access.ts";
import { BuildingSettings } from "./BuildingSettings";
import { DocumentNavigator, type DocumentNavigation } from "./DocumentNavigator";
import { LayoutNavigator, type LayoutNavigation } from "./LayoutNavigator";
import { memo, useCallback, useMemo, useRef, useState } from "react";
import {
  Box,
  Building2,
  ChevronDown,
  ChevronRight,
  File,
  Folder,
  Layers3,
  Map,
  PanelRightClose,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { TreeNode } from "./cad-types";
import { Pictogram } from "./Pictogram";
import type { Project } from "@/domain/project/schema";

/** Navigator folder for the sections (docs/SCHNITT.md, SC1); its entries follow in SC2. */
export const SECTIONS_FOLDER_ID = "sections";
/** Navigator folder for the elevations (docs/ANSICHTEN.md, A1). */
export const ELEVATIONS_FOLDER_ID = "elevations";

const iconFor = (id: string, isGroup: boolean) => {
  if (id.includes("level")) return Layers3;
  if (id === "site") return Map;
  if (id.includes("3d") || id === "building") return Box;
  if (id === "building-structure") return Building2;
  return isGroup ? Folder : File;
};

function TreeItem({
  node,
  depth,
  active,
  onSelect,
  onRename,
}: {
  onRename: (id: string) => void;
  node: TreeNode;
  depth: number;
  active: readonly string[];
  onSelect: (id: string, label: string, toggle?: boolean) => void;
}) {
  const [open, setOpen] = useState(!["saved-views", "sheets"].includes(node.id));
  const hasChildren = Boolean(node.children?.length);
  const Icon = iconFor(node.id, node.kind === "group");
  return (
    <div>
      <div
        className={cn(
          "group flex h-7 items-center gap-1 rounded-sm pr-1 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
          active.includes(node.id) && "bg-primary/12 text-primary",
        )}
        style={{ paddingLeft: `${6 + depth * 13}px` }}
      >
        {hasChildren ? (
          <Button
            variant="ghost"
            size="icon"
            className="size-5 shrink-0 rounded-sm text-muted-foreground"
            onClick={() => setOpen((value) => !value)}
            aria-label={`${open ? "Collapse" : "Expand"} ${node.label}`}
          >
            {open ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
          </Button>
        ) : (
          <span className="w-5" />
        )}
        <Button
          variant="ghost"
          className="h-7 min-w-0 flex-1 justify-start gap-1.5 rounded-sm px-0 text-[13px] font-normal hover:bg-transparent"
          aria-pressed={active.includes(node.id)}
          onDoubleClick={() => onRename(node.id)}
          title={
            node.kind === "item"
              ? "Klick öffnet den Schnitt als Tab · Doppelklick öffnet sein Fenster"
              : depth === 1
                ? "Doppelklick zum Umbenennen"
                : undefined
          }
          onClick={(event) => onSelect(node.id, node.label, event.ctrlKey || event.metaKey)}
        >
          {node.pictogram ? (
            <Pictogram
              group="navigator"
              name={node.pictogram}
              active={active.includes(node.id)}
              size={18}
            />
          ) : (
            <Icon className="size-3.5 shrink-0 opacity-70" />
          )}
          <span className="truncate">{node.label}</span>
        </Button>
      </div>
      {open &&
        node.children?.map((child) => (
          <TreeItem
            key={child.id}
            node={child}
            depth={depth + 1}
            active={active}
            onSelect={onSelect}
            onRename={onRename}
          />
        ))}
    </div>
  );
}

type ProjectNavigatorProps = DocumentNavigation &
  LayoutNavigation & {
    project: Project;
    onRenameStorey: (base: Project, name: string) => void;
    onBuildingChange: (base: Project, change: BuildingChange) => void;

    active: readonly string[];
    onSelect: (id: string, label: string, toggle?: boolean) => void;
    /** Double click on a section entry opens its window (docs/SCHNITT.md, SC2). */
    onSectionSettings: (id: string) => void;
    onClose: () => void;
  };

function NavigatorContent({
  active,
  onSelect,
  onClose,
  project,
  onRenameStorey,
  onBuildingChange,
  onSectionSettings,
  onLayoutAction,
  onOpenLayout,
  activeLayoutId,
  onTitleBlockAction,
  onOpenTitleBlock,
  activeTitleBlockId,
  onExportPdf,
  staleLayouts,
  onRefreshLayout,
  ...documents
}: ProjectNavigatorProps) {
  const [settings, setSettings] = useState(false);
  const [rename, setRename] = useState<{ base: Project; name: string } | null>(null);
  const [tab, setTab] = useState<"model" | "documents" | "layouts">("model");
  // The navigator represents project/storey structure, never individual geometry.
  // Its row count is independent of the number of elements in the storey.
  const modelTree = useMemo(
    () =>
      [
        {
          id: project.id,
          label: "Gebäudestruktur",
          kind: "group",
          pictogram: "gesamtuebersicht",
          children: [...project.storeys]
            .reverse()
            .map((s) => ({ id: s.id, label: s.name, kind: "group", pictogram: "grundriss" })),
        },
        {
          id: SECTIONS_FOLDER_ID,
          label: "Schnitte",
          kind: "group",
          pictogram: "schnitt",
          children: (project.sections ?? [])
            .filter((s) => s.kind !== "elevation")
            .map((s) => ({
              id: s.id,
              label: `${s.mark} · ${s.name}`,
              kind: "item",
              pictogram: "schnitt",
            })),
        },
        {
          id: ELEVATIONS_FOLDER_ID,
          label: "Ansichten",
          kind: "group",
          pictogram: "ansicht",
          children: (project.sections ?? [])
            .filter((s) => s.kind === "elevation")
            .map((s) => ({
              id: s.id,
              label: `${s.mark} · ${s.name}`,
              kind: "item",
              pictogram: "ansicht",
            })),
        },
      ] satisfies TreeNode[],
    [project.id, project.storeys, project.sections],
  );
  return (
    <aside
      className="glass-panel-strong flex h-full min-w-0 flex-col overflow-hidden rounded-lg"
      aria-label="Project navigator"
    >
      <header className="flex h-10 items-center justify-between border-b border-border px-3">
        <div>
          <p className="font-display text-[12px] font-semibold uppercase text-primary">Navigator</p>
          <p className="text-xs font-medium text-foreground">Projektbrowser</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="size-7 text-muted-foreground"
          onClick={onClose}
          aria-label="Close project navigator"
        >
          <PanelRightClose className="size-4" />
        </Button>
      </header>
      <div
        role="tablist"
        aria-label="Navigatorbereiche"
        className="mx-2 mb-1 mt-2 flex gap-0.5 rounded-[10px] bg-[rgb(14_40_60/5%)] p-[3px]"
      >
        <Button
          role="tab"
          aria-selected={tab === "model"}
          variant="ghost"
          size="sm"
          className={cn(TAB, "flex-[1.4]", tab === "model" && TAB_ON)}
          onClick={() => {
            setTab("model");
            documents.onOpenDocument(null);
          }}
        >
          Gebäudestruktur
        </Button>
        <Button
          role="tab"
          aria-selected={tab === "documents"}
          variant="ghost"
          size="sm"
          className={cn(TAB, tab === "documents" && TAB_ON)}
          onClick={() => setTab("documents")}
        >
          Abbilder
        </Button>
        <Button
          role="tab"
          aria-selected={tab === "layouts"}
          variant="ghost"
          size="sm"
          className={cn(TAB, tab === "layouts" && TAB_ON)}
          onClick={() => setTab("layouts")}
          title="Layouts"
        >
          Layoutbuch
        </Button>
      </div>
      {tab === "layouts" ? (
        <ScrollArea className="min-h-0 flex-1">
          <LayoutNavigator
            key={project.id}
            project={project}
            onLayoutAction={onLayoutAction}
            {...(onOpenLayout ? { onOpenLayout } : {})}
            activeLayoutId={activeLayoutId ?? null}
            {...(onTitleBlockAction ? { onTitleBlockAction } : {})}
            {...(onOpenTitleBlock ? { onOpenTitleBlock } : {})}
            activeTitleBlockId={activeTitleBlockId ?? null}
            {...(onExportPdf ? { onExportPdf } : {})}
            {...(staleLayouts ? { staleLayouts } : {})}
            {...(onRefreshLayout ? { onRefreshLayout } : {})}
          />
        </ScrollArea>
      ) : tab === "documents" ? (
        <ScrollArea className="min-h-0 flex-1">
          <DocumentNavigator key={project.id} project={project} {...documents} />
        </ScrollArea>
      ) : (
        <ScrollArea className="min-h-0 flex-1 px-1.5 py-2">
          {modelTree.map((node) => (
            <TreeItem
              key={node.id}
              node={node}
              depth={0}
              active={active}
              onSelect={onSelect}
              onRename={(id) => {
                if (project.sections?.some((s) => s.id === id)) return onSectionSettings(id);
                if (id === project.id) setSettings(true);
                if (id === storeyOf(project).id)
                  setRename({ base: project, name: storeyOf(project).name });
              }}
            />
          ))}
          {rename && (
            <form
              className="mt-2 space-y-2 px-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (!rename.name.trim()) return;
                onRenameStorey(rename.base, rename.name);
                setRename(null);
              }}
            >
              <label className="text-xs">
                Geschossname
                <input
                  aria-label="Geschossname"
                  autoFocus
                  required
                  maxLength={120}
                  className="mt-1 w-full rounded border bg-background px-2 py-1 text-xs"
                  value={rename.name}
                  onChange={(event) => setRename({ ...rename, name: event.target.value })}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") setRename(null);
                  }}
                />
              </label>
              <Button size="sm" type="submit" disabled={!rename.name.trim()}>
                Umbenennen
              </Button>
              <Button size="sm" variant="ghost" type="button" onClick={() => setRename(null)}>
                Abbrechen
              </Button>
            </form>
          )}
        </ScrollArea>
      )}
      <div className="border-t border-border px-3 py-2 text-[12px] text-muted-foreground">
        <div className="flex justify-between">
          <span>Model elements</span>
          <span className="font-mono text-foreground">
            {allStoreyElements(storeyOf(project)).length}
          </span>
        </div>
        <div className="mt-1 h-1 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-2/3 bg-primary/70" />
        </div>
      </div>
      {settings && (
        <BuildingSettings
          project={project}
          onClose={() => setSettings(false)}
          onAction={onBuildingChange}
        />
      )}
    </aside>
  );
}

const StableNavigator = memo(NavigatorContent);
/** Pointer-driven parent renders never rebuild the unchanged project tree. */
/** Navigator tabs as a pill (M6): the open one is a white chip. */
const TAB =
  "h-[26px] min-w-0 flex-1 rounded-lg px-1 text-[11px] font-normal text-muted-foreground/80";
const TAB_ON =
  "bg-white font-medium text-foreground shadow-[0_1px_2px_rgb(14_40_60/14%)] hover:bg-white";

export function ProjectNavigator(props: ProjectNavigatorProps) {
  const latest = useRef(props);
  latest.current = props;
  const active = useRef(props.active);
  if (
    active.current.length !== props.active.length ||
    active.current.some((id, i) => id !== props.active[i])
  )
    active.current = props.active;
  const onClose = useCallback(() => latest.current.onClose(), []);
  const onSectionSettings = useCallback((id: string) => latest.current.onSectionSettings(id), []);
  const onSelect = useCallback<ProjectNavigatorProps["onSelect"]>(
    (...args) => latest.current.onSelect(...args),
    [],
  );
  const onRenameStorey = useCallback<ProjectNavigatorProps["onRenameStorey"]>(
    (...args) => latest.current.onRenameStorey(...args),
    [],
  );
  const onBuildingChange = useCallback<ProjectNavigatorProps["onBuildingChange"]>(
    (...args) => latest.current.onBuildingChange(...args),
    [],
  );
  const onOpenDocument = useCallback<ProjectNavigatorProps["onOpenDocument"]>(
    (id) => latest.current.onOpenDocument(id),
    [],
  );
  const onLayoutAction = useCallback<ProjectNavigatorProps["onLayoutAction"]>(
    (...args) => latest.current.onLayoutAction(...args),
    [],
  );
  const onCreateSectionDocument = useCallback(
    (id: string) => latest.current.onCreateSectionDocument?.(id),
    [],
  );
  const onOpenLayout = useCallback((id: string) => latest.current.onOpenLayout?.(id), []);
  const onTitleBlockAction = useCallback<NonNullable<ProjectNavigatorProps["onTitleBlockAction"]>>(
    (...args) => latest.current.onTitleBlockAction?.(...args),
    [],
  );
  const onOpenTitleBlock = useCallback((id: string) => latest.current.onOpenTitleBlock?.(id), []);
  const onExportPdf = useCallback(
    (...args: Parameters<NonNullable<ProjectNavigatorProps["onExportPdf"]>>) =>
      latest.current.onExportPdf?.(...args),
    [],
  );
  const onRefreshLayout = useCallback((id: string) => latest.current.onRefreshLayout?.(id), []);
  const onDocumentAction = useCallback<ProjectNavigatorProps["onDocumentAction"]>(
    (...args) => latest.current.onDocumentAction(...args),
    [],
  );
  return (
    <StableNavigator
      getPlanCapture={props.getPlanCapture}
      activeDocumentId={props.activeDocumentId}
      activeSectionId={props.activeSectionId ?? null}
      onCreateSectionDocument={onCreateSectionDocument}
      onOpenDocument={onOpenDocument}
      onDocumentAction={onDocumentAction}
      onLayoutAction={onLayoutAction}
      onOpenLayout={onOpenLayout}
      activeLayoutId={props.activeLayoutId ?? null}
      onTitleBlockAction={onTitleBlockAction}
      onOpenTitleBlock={onOpenTitleBlock}
      activeTitleBlockId={props.activeTitleBlockId ?? null}
      onExportPdf={onExportPdf}
      staleLayouts={props.staleLayouts ?? ""}
      onRefreshLayout={onRefreshLayout}
      onDocumentVisibility={props.onDocumentVisibility}
      onRenameStorey={onRenameStorey}
      onBuildingChange={onBuildingChange}
      project={props.project}
      active={active.current}
      onSelect={onSelect}
      onSectionSettings={onSectionSettings}
      onClose={onClose}
    />
  );
}
