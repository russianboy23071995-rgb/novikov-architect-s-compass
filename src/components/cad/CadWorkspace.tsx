import { RoomSettingsPanel, RoomToolFields } from "./RoomToolFields";
import { enclosedRoomOutline } from "@/application/rooms/enclosure";
import { nextProjectRoomNumber } from "@/application/rooms/actions";
import { importLayerOf } from "@/application/references/import-layer";
import { isDefaultHeightLineList } from "@/domain/elements/room/height-line";
import { RoomList } from "./RoomListPanel";
import { renumberRooms, type RenamedRoom } from "@/application/rooms/numbering";
import { LivingAreaPanel } from "./LivingAreaPanel";
import { ElementListPanel } from "./ElementListPanel";
import { FilterWindow, type FilterPlace } from "./FilterWindow";
import { placedDrawingKey, sameDrawingKey } from "@/rendering/viewport/placed-freshness";
import { placedDrawingSnap } from "@/application/snapping/placed-sources";
import { filterElements, NO_CRITERIA, similarCriteria } from "@/application/selection/filter";
import { sectionShownIds } from "@/rendering/viewport/section-drawing";
import { ToolSettingsWindow } from "./ToolSettingsWindow";
import { OpeningInsertFields } from "./OpeningInsertFields";
import { setOpeningInsert } from "@/application/openings/inserts";
import {
  checkedDoorInsert,
  checkedWindowInsert,
  DOOR_INSERT_DEFAULTS,
  WINDOW_INSERT_DEFAULTS,
} from "@/domain/elements/window/insert";
import { useRememberedPosition } from "./useRememberedPosition";

/** Browser storage keys of the remembered helper positions (docs/HILFSFENSTER.md). */
const DEMAND_MENU_KEY = "novikov.demand-menu.position";
const PRECISION_INPUT_KEY = "novikov.precision-input.position";
import { ELEMENT_KINDS, storeyElements } from "@/domain/elements/registry";
import { trimWallsToRoof, untrimWalls } from "@/application/walls/roof-trim";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { CanvasContextMenu, type ContextMenuEntry } from "./CanvasContextMenu";
import { commandForKey, isCopyToggle, resetHotkeys, setHotkey } from "@/application/hotkeys/keys";
import { HotkeySettings } from "./HotkeySettings";
import { McpSettings } from "./McpSettings";
import { MCP_TOOLS, runMcpTool } from "@/application/mcp/tools";
import {
  openProposal,
  proposalAfterApply,
  proposalAfterPreview,
  proposalReply,
  supersedeProposal,
  type Proposal,
} from "@/application/mcp/proposals";
import { desktopBridge, type DesktopMcpStatus } from "@/interop/desktop/bridge";
import { rasterBudgetWarning } from "@/domain/project/raster-budget";
import { copyTransformed } from "@/application/selection/copy-transform";
import { CopyCursorBadge } from "./CopyCursorBadge";
import { useSelectionRotate } from "./useSelectionRotate";
import { useSelectionMirror } from "./useSelectionMirror";
import { hotkeyLabel, resolvedHotkeys, type HotkeyCommand } from "@/domain/hotkeys/model";
import {
  clipboardSummary,
  copySelection,
  pasteClipboard,
  type ClipboardContent,
} from "@/application/clipboard/clipboard";
import { planElementCaption } from "@/rendering/viewport/selection-shapes";
import {
  canChangeDisplayOrder,
  changeDisplayOrder,
  DISPLAY_ORDER_LABELS,
} from "@/application/elements/order";
import { RoofSettingsPanel, RoofToolFields } from "./RoofToolFields";
import type { RoofPhase } from "./roof-labels";
import { isVertexTarget } from "@/application/direct-edit/transforms";
import {
  resolvePathClick,
  type PathClosure,
  closesAtStart,
  MIN_CLOSING_POINTS,
  returnsToStart,
} from "@/application/drawing/path-closure";
import { previewDeleteSelection } from "@/application/elements/delete";
import { RasterBudgetNotice } from "./RasterBudgetNotice";
import { MovementAxisControls } from "./MovementAxisControls";
import { selectWorkingStorey, workingStoreyForTarget } from "@/application/storeys/working-storey";
import { projectElementCounts } from "@/application/storeys/context";
import { storeyOf } from "../../domain/storeys/access.ts";
import { useLocalAutosave } from "./useLocalAutosave";
import { LocalRecoveryStatus } from "./LocalRecoveryStatus";
import { DocumentLayerNotice } from "./DocumentLayerNotice";
import { RecoveryPanel } from "./RecoveryPanel";
import { ExistingRecoveryNotice } from "./ExistingRecoveryNotice";
import { useUnsavedChanges } from "./useUnsavedChanges";
import { useDesktopProjectFile } from "./useDesktopProjectFile";
import { RecoveryStartupNotice } from "./RecoveryStartupNotice";
import { ensureDocumentFolder } from "@/application/views/documents";
import type { DocumentFraming } from "@/domain/views/documents";
import { documentVisibilityKey } from "@/application/layers/visibility-actions";
import { resolveWorkingView, resolveDocumentView } from "@/application/views/working-context";
import { CadAppearanceProvider } from "./CadAppearanceProvider";
import { PenSetManager } from "./PenSetManager";
import { defaultPenSet } from "@/domain/pens/model";
import { assignPenSet } from "@/application/pens/library";
import { WallDrawingFields } from "./WallDrawingFields";
import { WallRenovationFields } from "./WallRenovationFields";
import { WallAssemblyFields } from "./WallAssemblyFields";
import {
  flipWallAssembly,
  saveAssemblyLibrary,
  setWallAssembly,
} from "@/application/walls/assembly";
import {
  assemblyThickness,
  projectMaterials,
  projectWallAssemblies,
} from "@/domain/elements/wall/assembly";
import { offsetAtThickness } from "@/domain/elements/wall/axis-position";
import { ColumnFields } from "./ColumnFields";
import { RailingFields } from "./RailingFields";
import { TerrainFields } from "./TerrainFields";
import {
  addTerrain,
  addTerrainPoint,
  moveTerrainPoint,
  projectTerrain,
} from "@/application/terrain/actions";
import { RoofWindowFields } from "./RoofWindowFields";
import { contains as polygonContains } from "@/geometry/polygons/contains";
import { DimensionToolFields } from "./DimensionToolFields";
import { TextFields } from "./TextFields";
import { TextEditorOverlay } from "./TextEditorOverlay";
import { addText } from "@/application/texts/actions";
import { planDenominator } from "@/domain/views/scale";
import { addDimension, updateDimension } from "@/application/dimensions/actions";
import { dimensionPointAt } from "@/domain/elements/dimension/model";
import { addColumn, updateColumn } from "@/application/columns/actions";
import { columnValues } from "@/application/columns/defaults";
import { addObject, updateObject } from "@/application/objects/actions";
import { objectValues } from "@/application/objects/defaults";
import { objectDefinition } from "@/domain/elements/object/catalog";
import { LibraryWindow } from "./LibraryWindow";
import { ObjectFields } from "./ObjectFields";
import { addRailing, updateRailing } from "@/application/railings/actions";
import { railingValues } from "@/application/railings/defaults";
import { addRoofWindowAt, updateRoofWindow } from "@/application/roof-windows/actions";
import { roofWindowValues } from "@/application/roof-windows/defaults";
import { roofWindowCentre } from "@/application/roof-windows/actions";
import { addStair, updateStair } from "@/application/stairs/actions";
import { stairValues } from "@/application/stairs/defaults";
import { stairDirectionTo, stairTreadForLength, stairTurnTo } from "@/domain/elements/stair/model";
import { StairFields } from "./StairFields";
import { wallRenovation } from "@/domain/elements/wall/renovation";
import { setWallRenovation } from "@/application/walls/renovation";
import { useProjectEditing } from "./useProjectEditing";
import { useToolDefaults } from "./useToolDefaults";
import { pickupToolDefaults } from "@/application/tools/pickup";
import { rectangleContour, prepareHatchBoundaries } from "@/application/hatches/construction";
import type { HatchConstruction } from "@/application/hatches/construction";
import { useMeasurement } from "./useMeasurement";
import type { MeasurementMode } from "./useMeasurement";
import { editAnchor } from "@/application/direct-edit/session";
import { propertyFormKey } from "./property-form-key";
import { ReferenceCalibrationControls } from "./ReferenceCalibrationControls";
import { useReferenceCalibration } from "./useReferenceCalibration";
import { useImageImport } from "./useImageImport";
import {
  DxfToolFields,
  IfcReferenceList,
  UnderlayList,
  UnderlayToolFields,
} from "./UnderlayToolFields";
import { WindowPlacementFields } from "./WindowPlacementFields";
import { useWindowPlacement } from "./useWindowPlacement";
import { useDoorPlacement } from "./useDoorPlacement";
import { SlabToolFields } from "./SlabToolFields";
import { SlabOpeningToolFields } from "./SlabOpeningToolFields";
import { ConstructionPicker } from "./ConstructionPicker";
import { slabOpeningOutline } from "@/domain/elements/slab/opening";
import { DoorPlacementFields } from "./DoorPlacementFields";
import { useSelectionMove } from "./useSelectionMove";
import { useElementSelection } from "./useElementSelection";
import { selectionIndex, selectTargets, type SelectionSet } from "@/application/selection/state";
import type { SnapCandidate } from "@/constraints/snapping/engine";
import { CanvasDisplaySettings } from "./CanvasDisplaySettings";
import { useCanvasDisplaySettings } from "./useCanvasDisplaySettings";
import { usePictogramSettings } from "./usePictogramSettings";
import { useNumberSettings } from "./useNumberSettings";
import { dimensionUnitsFor } from "@/application/measurement/length-format";
import { beginWallChain, appendWallChain, finishWallChain } from "@/application/drawing/wall-chain";
import type { WallChain } from "@/application/drawing/wall-chain";
import { defaultGridSettings, type GridSettings } from "@/application/snapping/grid-settings";
import {
  HatchDeductionFields,
  HatchFillFields,
  HatchPaintFields,
  HatchPatternFields,
  HatchRotationField,
  HatchSizeFields,
} from "./HatchControls";
import { selectedLayerElement } from "@/application/layers/selection";
import { visibleLayerTarget } from "@/application/layers/visibility";
import type { LayerVisibilityContext } from "@/application/layers/visibility";
import { useReferenceSelection } from "./useReferenceSelection";
import { drawingSnapPolicy } from "@/application/tools/snapping";
import { DEFAULT_HOVER_DWELL_MS } from "@/constraints/inference/hover-reference";
import {
  cloneElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ComponentProps,
  type ReactElement,
} from "react";
import { cn } from "@/lib/utils";
import {
  keptSplit,
  openSplit,
  shownSplit,
  splitFieldRect,
  splitFieldTab,
  type CanvasSplit,
  type SplitDirection,
} from "@/application/views/canvas-split";
import { SplitDivider } from "./SplitDivider";
import {
  ClipboardPaste,
  Copy,
  Crop,
  FlipHorizontal2,
  Layers,
  Move,
  PanelRightOpen,
  Pipette,
  RotateCw,
  ScanSearch,
  Scissors,
  Settings2,
  Trash2,
  Unlink,
} from "lucide-react";
import { kindName, pictogramOf } from "./rail-tools";
import { watchPropertyUnits } from "./unit-label";
import { ToolDock } from "./ToolDock";
import { useToolDock } from "./useToolDock";
import { Pictogram } from "./Pictogram";
import { Button } from "@/components/ui/button";
import {
  CHROME_MARGIN,
  CHROME_TOP,
  PALETTE_GAP,
  PROPERTIES_HEIGHT,
  STATUS_SPACE,
  clampNavigatorWidth,
  paletteInsets,
} from "./palette-layout";
import { useNavigatorWidth } from "./useNavigatorWidth";
import { AiCommandBar } from "./AiCommandBar";
import { InteractionInput } from "./InteractionInput";
import { useToolInteraction } from "./useToolInteraction";
import {
  editInteraction,
  editMovementAxis,
  drawingInteraction,
  wallStartSnapPolicy,
} from "@/application/tools/adapters";
import { DemandMenu } from "./DemandMenu";
import { BimInspector } from "./BimInspector";
import { supportsHorizontalWorkplaneEdit } from "@/application/direct-edit/controller";
import { createDrawing } from "@/application/drawing/actions";
import type { EditAction } from "@/application/direct-edit/session";
import {
  CALCULATIONS_FOLDER_ID,
  ELEVATIONS_FOLDER_ID,
  SECTIONS_FOLDER_ID,
  ProjectNavigator,
} from "./ProjectNavigator";
import { StatusBar } from "./StatusBar";
import { ToolRail } from "./ToolRail";
import { TracingPanel } from "./TracingPanel";
import {
  tracingDefaults,
  tracingOutlines,
  tracingSnap,
  type Tracing,
} from "@/application/views/tracing";
import { setLineSegmentLength } from "@/application/lines/actions";
import { ToolRailCustomizer } from "./ToolRailCustomizer";
import { useToolLayout } from "./useToolLayout";
import { LineStyleCreator } from "./LineStyleCreator";
import { HatchPatternCreator } from "./HatchPatternCreator";
import { TopToolbar } from "./TopToolbar";
import { ViewportManager } from "./CadViewport";
import { ViewErrorBoundary } from "./ViewErrorBoundary";
import { CornerPreviewDialog } from "./CornerPreviewDialog";
import { prepareProjectOpen, requestProjectDownload } from "@/application/project-files/operations";
import { browserProjectDownload } from "@/interop/project-file/browser-download";
import { FloatingPanel } from "./FloatingPanel";
import { exportIfc } from "@/lib/bim/ifc";
import { applySelectionCommand } from "@/application/commands/selection-command";
import { applyModelChange } from "@/application/queries/model-change";
import { modelRevision } from "@/application/history/project-history";
import { CommandError } from "@/application/commands/errors";
import {
  applyCommand,
  runCommand,
  type CommandPreview,
  type CommandRequest,
} from "@/application/commands/run";
import {
  KUBATUR_STORED_NOTE,
  autoDimensionAt,
  autoWallAt,
  projectDimensionRule,
  staleAutoDimensions,
  storeyWallSelection,
} from "@/application/dimensions/auto";
import { setDimensionRule } from "@/application/dimensions/actions";
import {
  readOfficeDimensionRule,
  writeOfficeDimensionRule,
} from "@/interop/dimension-rule-storage";
import type { AutoDimensionRule } from "@/domain/elements/dimension/model";
import { DimensionRuleDialog } from "./DimensionRuleDialog";
import type { Point, Project } from "@/domain/project/schema";
import { createStartProject } from "./bim-view";
import type { Selection } from "./bim-view";
import type { ToolId, ViewMode } from "./cad-types";
import { LineStyleFields } from "./LineControls";
import { LayerProperties } from "./LayerProperties";
import { LayerManager } from "./LayerManager";
import { CanvasTabs } from "./CanvasTabs";
import {
  canvasModeOf,
  canvasTabKind,
  canvasViewOf,
  closeCanvasTab,
  existingCanvasTabs,
  sectionTab,
  tabSectionId,
  layoutTab,
  tabLayoutId,
  titleBlockTab,
  tabTitleBlockId,
  calculationTab,
  tabCalculationId,
  type CalculationId,
  withCanvasTab,
  type CanvasTabKind,
  type CanvasView,
} from "@/application/views/canvas-tabs";
import {
  SECTION_TOOL_DEFAULTS,
  ELEVATION_TOOL_DEFAULTS,
  addFourElevations,
  addSection,
  nextSectionLabel,
  removeSection,
  updateSection,
} from "@/application/sections/actions";
import { sectionLookTo } from "@/domain/views/sections";
import { SectionFields } from "./SectionFields";
import { SectionProperties } from "./SectionProperties";
import { escapeStep } from "./escape-step";
import { SectionDrawingView } from "./SectionDrawingView";
import { cachedSectionDrawing, sectionFraming } from "./section-graphic";
import { LayoutSettingsWindow, type LayoutDraftTarget } from "./LayoutSettingsWindow";
import {
  layoutFolderTree,
  layoutSheet,
  projectLayouts,
  projectMasterLayouts,
  sheetSize,
  layoutsInFolder,
  projectLayoutFolders,
} from "@/domain/views/layouts";
import { changeLayouts, layoutUnderlay } from "@/application/views/layouts";
import { spaceBackdrop, spaceLens } from "@/application/views/title-block-space";
import { LayoutBar } from "./LayoutBar";
import type { PdfRequest } from "./CadViewport";
import { PT_PER_MM, writePdf, type PdfPage } from "@/interop/pdf/pdf-writer";
import { printPdf, savePdf } from "@/interop/pdf/deliver";
import type { PlacedDrawingView } from "./BimPlan";
import { placeDrawing, setDrawing } from "@/application/drawings/actions";
import { DrawingElementFields, DrawingToolFields } from "./DrawingFields";
import { documentSource } from "@/application/drawings/sources";
import { frameMask, maskOnPaper, type PlacedDrawing } from "@/domain/elements/drawing/model";
import { changeTitleBlocks, titleBlockUnderlay } from "@/application/views/title-blocks";
import { TitleBlockBar } from "./TitleBlockBar";
import { SectionDocumentWindow } from "./SectionDocumentWindow";
import { ProjectInfoWindow } from "./ProjectInfoWindow";
import { IfcImportWindow } from "./IfcImportWindow";
import type { IfcContent } from "@/interop/ifc-import/read";
import { setProjectInfo } from "@/application/views/auto-texts";
import { drawingInfo } from "@/application/views/drawing-info";
import { changeDrawingDocument } from "@/application/views/documents";

const PAPER_GRID_SETTINGS: GridSettings = Object.freeze({ enabled: false, spacing: 0.001 });
/** Tools of a layout: the last fixes by hand, no dimensions (docs/LAYOUTS.md, LZ1). */
const LAYOUT_TOOLS: ReadonlySet<ToolId> = new Set<ToolId>([
  "select",
  "line",
  "text",
  "hatch",
  "drawing",
]);
/** Tools of the Plankopfplaner: drawing only, nothing of the building (PK2). */
const TITLE_BLOCK_TOOLS: ReadonlySet<ToolId> = new Set<ToolId>([
  "select",
  "line",
  "text",
  "hatch",
  "dimension",
  "measure",
]);
import {
  addHeightMarks,
  removeHeightMarks,
  updateHeightMarks,
} from "@/application/sections/height-marks";

/** What a placed drawing shows, kept at its last update (docs/LAYOUTBUCH.md). */
/** One PDF on its way: its sheets, those captured so far and what happens with the file. */
type PdfRun = {
  sheets: readonly { kind: "layout" | "block"; id: string }[];
  pages: PdfPage[];
  skippedImages: number;
  refreshed: boolean;
  mode: "save" | "print";
  filename: string;
  /** Where a folder export comes back to; a single sheet stays open. */
  returnTo: CanvasView | null;
};

type FrozenDrawing = Pick<
  PlacedDrawingView,
  "documentId" | "limit" | "center" | "denominator" | "content"
>;

const ARMED_HINTS = {
  move: "Bewegen: Punkt am Element anklicken",
  rotate: "Drehen: Drehpunkt am Element anklicken",
  mirror: "Spiegeln: ersten Achspunkt am Element anklicken",
} as const;

export function CadWorkspace({
  layerVisibility,
  initialProject,
}: { layerVisibility?: LayerVisibilityContext; initialProject?: Project } = {}) {
  const capturedPlan = useRef<DocumentFraming | null>(null);
  const onPlanCapture = useCallback((frame: DocumentFraming | null) => {
    capturedPlan.current = frame;
  }, []);
  const [activeDocumentId, setActiveDocumentId] = useState<string | null>(null);
  const getPlanCapture = useCallback(() => {
    if (activeDocumentId || !capturedPlan.current) return null;
    const canvas = document
      // The shown drawing area; hidden tabs keep theirs (docs/TABS.md).
      .querySelector('[data-canvas-kind]:not([data-hidden-tab]) [aria-label="BIM floor plan"]')
      ?.closest('[aria-label$=" viewport"]');
    if (
      canvas instanceof HTMLElement &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      canvas.animate(
        [
          { boxShadow: "inset 0 0 0 3px rgba(45, 212, 191, 0)", backgroundColor: "transparent" },
          {
            boxShadow: "inset 0 0 0 3px rgba(45, 212, 191, 0.85)",
            backgroundColor: "rgba(45, 212, 191, 0.12)",
          },
          { boxShadow: "inset 0 0 0 3px rgba(45, 212, 191, 0)", backgroundColor: "transparent" },
        ],
        { duration: 700, easing: "ease-out" },
      );
    return capturedPlan.current;
  }, [activeDocumentId]);
  const [penSetsOpen, setPenSetsOpen] = useState(false);
  const [hotkeysOpen, setHotkeysOpen] = useState(false);
  // MCP connection (docs/MCP.md): desktop program only.
  const [mcpOpen, setMcpOpen] = useState(false);
  const [mcpStatus, setMcpStatus] = useState<DesktopMcpStatus | null>(null);
  const [lineCreatorOpen, setLineCreatorOpen] = useState(false);
  const [hatchLibraryOpen, setHatchLibraryOpen] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  // A calculation open in the layout book's tab (docs/RAUMLISTE.md, R4); session state only.
  const [activeCalculation, setActiveCalculation] = useState<CalculationId | null>(null);
  const [livingListOpen, setLivingListOpen] = useState(false);
  const [elementListOpen, setElementListOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [measurementMode, setMeasurementMode] = useState<MeasurementMode>("distance");
  const [tool, setTool] = useState<ToolId>("select");
  const [mode, setMode] = useState<ViewMode>("2D");
  // Canvas tabs (docs/SCHNITT.md, SC1): the active tab is the current mode; a mode without a
  // tab opens one, wherever the mode is switched.
  const [canvasTabs, setCanvasTabs] = useState<CanvasView[]>(["plan"]);
  // Two tabs side by side or one above the other (docs/SPLITSCREEN.md); session state only.
  const [canvasSplit, setCanvasSplit] = useState<CanvasSplit | null>(null);
  const lastOfKind = useRef(new Map<CanvasTabKind, CanvasView>());
  // One drawing area per tab kind (docs/TABS.md): the hidden ones keep their content and render
  // nothing until shown again; switching back only shows them.
  const keptViewports = useRef(new Map<"plan" | "3d" | "layout", ReactElement>());
  const keptProjectId = useRef<string | null>(null);
  // A section tab over the model views (docs/SCHNITT.md, SC2); null: the mode's view.
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  // A layout or master layout open as a canvas tab (docs/LAYOUTS.md, LA4).
  const [activeLayoutId, setActiveLayoutId] = useState<string | null>(null);
  const [layoutWindow, setLayoutWindow] = useState<LayoutDraftTarget | null>(null);
  const [projectInfoOpen, setProjectInfoOpen] = useState(false);
  // PDF export of a layout, master layout or Plankopf (docs/PDF_EXPORT.md, PDF1).
  const [pdfRequest, setPdfRequest] = useState<(PdfRequest & { target: string }) | null>(null);
  const nextSheet = useRef<(run: PdfRun) => void>(() => {});
  const [lastTitleBlockId, setLastTitleBlockId] = useState<string | null>(null);
  // A section or elevation document open in its section tab (docs/ABBILDER.md, AB2).
  const [sectionDocumentId, setSectionDocumentId] = useState<string | null>(null);
  const [sectionDocumentWindow, setSectionDocumentWindow] = useState<string | null>(null);
  // Section tool: start, then end; click 3 chooses the viewing side. Session state only.
  const [sectionStart, setSectionStart] = useState<Point | null>(null);
  const [sectionEnd, setSectionEnd] = useState<Point | null>(null);
  const [sectionDefaults, setSectionDefaults] = useState(SECTION_TOOL_DEFAULTS);
  // Elevation tool (docs/ANSICHTEN.md, A1): same click flow and state, own defaults.
  const [elevationDefaults, setElevationDefaults] = useState(ELEVATION_TOOL_DEFAULTS);
  const [sectionWindow, setSectionWindow] = useState<string | null>(null);
  // Transparency trace (S4): session state only; the storey falls back to the default.
  const [tracingState, setTracing] = useState<Tracing | null>(null);
  // Selected section line in plan (SC5): grips to move it, lengthen or shorten it.
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [zoomSlot, setZoomSlot] = useState<HTMLDivElement | null>(null);
  const [grid, setGrid] = useState(true);
  const [snap, setSnap] = useState(true);
  const [displaySettingsOpen, setDisplaySettingsOpen] = useState(false);
  const { wallWidth, setWallWidth, cutFill, setCutFill, showRenovation, setShowRenovation } =
    useCanvasDisplaySettings();
  const { pictograms, setPictograms, resetPictograms } = usePictogramSettings();
  const { numbers } = useNumberSettings();
  // Rasterfang starts off: the Rasterengine snaps to points and lines, the grid only on demand.
  const [planGridSettings, setPlanGridSettings] = useState<GridSettings>({
    ...defaultGridSettings,
    enabled: false,
  });
  // Paper (layouts, Plankopf) snaps to its own, fine grid: 1 mm (docs/LAYOUTS.md).
  const [paperGridSettings, setPaperGridSettings] = useState(PAPER_GRID_SETTINGS);
  const [ortho, setOrtho] = useState(false);
  const [hoverDwellMs, setHoverDwellMs] = useState(DEFAULT_HOVER_DWELL_MS);
  // Compact rail only (WL1); the arrangement is remembered in this browser.
  const { toolLayout, setToolLayout } = useToolLayout();
  const [railCustomizing, setRailCustomizing] = useState(false);
  const [navigatorOpen, setNavigatorOpen] = useState(true);
  const [cornerWall, setCornerWall] = useState<string | null>(null);
  const [editing, dispatchEditing] = useProjectEditing(() => {
    if (initialProject) return ensureDocumentFolder(initialProject);
    // A new project starts with the office standard of the dimensioning rule
    // (docs/AUTO_BEMASSUNG.md, Bemaßungsvorlage).
    const start = createStartProject();
    const office =
      typeof window === "undefined" ? null : readOfficeDimensionRule(window.localStorage);
    return ensureDocumentFolder(office ? setDimensionRule(start, office) : start);
  }, activeDocumentId);
  const { history, session: pendingSession } = editing;
  const layerActivation = editing.documentLayerActivation;
  // The real project; in the Plankopfplaner the tools see the title block's lens (PK2).
  const realProject = history.present;
  // Model revision (docs/BEFEHLSSCHICHT.md): previews of text, voice and later AI are applied
  // only for the revision they were checked on.
  const revision = modelRevision(history);
  const assertRevision = (checked: number) => {
    if (checked !== revision)
      throw new CommandError(
        "VERALTET",
        `Das Modell hat sich geändert (Stand ${checked} → ${revision}). Bitte den Befehl erneut prüfen.`,
      );
  };
  const space = editing.space;
  const project = space ? spaceLens(realProject, space) : realProject;
  const gridSettings = space ? paperGridSettings : planGridSettings;
  const activeBlock =
    space?.kind === "title-block"
      ? realProject.titleBlocks?.find((t) => t.id === space.id)
      : undefined;
  // A layout or master layout drawn on (docs/LAYOUTS.md, LZ1), with the sheet it uses.
  const layoutSpace = (() => {
    if (space?.kind !== "layout") return null;
    const layout = projectLayouts(realProject).find((l) => l.id === space.id);
    const master = projectMasterLayouts(realProject).find((m) => m.id === space.id);
    if (!layout && !master) return null;
    return {
      id: space.id,
      layout,
      master: layout
        ? projectMasterLayouts(realProject).find((m) => m.id === layout.masterId)
        : master,
      sheet: layout ? layoutSheet(realProject, layout) : master!.sheet,
    };
  })();
  const spaceTools = space ? (space.kind === "layout" ? LAYOUT_TOOLS : TITLE_BLOCK_TOOLS) : null;
  // Names the open view: its viewports are rebuilt on a change and keep a camera each (KA1).
  const viewKey =
    mode === "3D"
      ? "building-3d"
      : (activeDocumentId ??
        (activeBlock
          ? `${activeBlock.id}:${activeBlock.sheet.format}:${activeBlock.sheet.orientation}`
          : layoutSpace
            ? `layout:${layoutSpace.id}:${JSON.stringify(sheetSize(layoutSpace.sheet))}`
            : // One plan camera for every storey: zoom and position stay.
              "plan"));
  /** Fields of one placed drawing (ZW3): bar and settings window share them. */
  const drawingElementFields = (id: string, inline = false) => {
    const placed = storeyOf(project).drawings?.find((d) => d.id === id);
    const source = placed && drawingSource(placed.documentId);
    if (!placed || !source) return null;
    const limit = frameMask(source.framing, source.document.denominator);
    return (
      <DrawingElementFields
        key={`${id}:${JSON.stringify(placed.mask)}`}
        document={`${source.document.name} · 1:${source.document.denominator}`}
        layers={project.layers}
        layerId={placed.layerId}
        mask={placed.mask}
        limit={limit}
        inline={inline}
        onChange={(change) =>
          dispatchEditing({ type: "project", project: setDrawing(project, id, change, limit) })
        }
        onRefit={
          "section" in source
            ? () =>
                fitSectionFrame(
                  source.document.id,
                  `Ausschnitt von „${source.document.name}“ neu eingepasst`,
                )
            : undefined
        }
      />
    );
  };
  /** Opens the next sheet of a PDF; the open view captures it at 100 % and hands it back. */
  const captureNextSheet = (run: PdfRun) => {
    const sheet = run.sheets[run.pages.length]!;
    const target = `${sheet.kind === "block" ? "title-block" : "layout"}:${sheet.id}`;
    if (!space || `${space.kind}:${space.id}` !== target)
      selectCanvasTab(sheet.kind === "block" ? titleBlockTab(sheet.id) : layoutTab(sheet.id));
    // Paper always shows the current state: an out-of-date layout is drawn anew first.
    if (sheet.kind === "layout") {
      run.refreshed ||= staleLayouts.split("\n").includes(sheet.id);
      refreshLayout(sheet.id);
    }
    setPdfRequest({
      id: Date.now(),
      target,
      onSheet: ({ page, skippedImages }) => {
        run.pages.push(page);
        run.skippedImages += skippedImages;
        if (run.pages.length < run.sheets.length) nextSheet.current(run);
        else finishPdf(run);
      },
      onFail: (message) => {
        setPdfRequest(null);
        setModelError(message);
      },
    });
  };
  nextSheet.current = captureNextSheet;
  const finishPdf = (run: PdfRun) => {
    setPdfRequest(null);
    if (run.returnTo) selectCanvasTab(run.returnTo);
    try {
      const bytes = writePdf(run.pages);
      if (run.mode === "print") printPdf(bytes);
      else savePdf(bytes, run.filename);
      const first = run.pages[0]!;
      const size =
        run.pages.length > 1
          ? `${run.pages.length} Blätter`
          : `${Math.round(first.width / PT_PER_MM)} × ${Math.round(first.height / PT_PER_MM)} mm`;
      setModelError("");
      showNotice(
        (run.refreshed ? "Plan aktualisiert · " : "") +
          (run.mode === "print" ? "Druck angefordert" : `PDF „${run.filename}“ angefordert`) +
          ` · ${size}` +
          (run.skippedImages ? ` · ${run.skippedImages} Bild(er) ließen sich nicht laden` : ""),
      );
    } catch (error) {
      setModelError(error instanceof Error ? error.message : "PDF nicht möglich.");
    }
  };
  /** A sheet or all layouts of a folder as one PDF, saved or printed. */
  const exportPdf = (
    kind: "layout" | "block" | "folder",
    id: string,
    mode: "save" | "print" = "save",
  ) => {
    const name =
      kind === "block"
        ? realProject.titleBlocks?.find((t) => t.id === id)?.name
        : kind === "folder"
          ? projectLayoutFolders(realProject).find((f) => f.id === id)?.name
          : (
              projectLayouts(realProject).find((l) => l.id === id) ??
              projectMasterLayouts(realProject).find((m) => m.id === id)
            )?.name;
    if (!name) return;
    const sheets: PdfRun["sheets"] =
      kind === "folder"
        ? layoutsInFolder(realProject, id).map((l) => ({ kind: "layout", id: l.id }))
        : [{ kind, id }];
    if (!sheets.length) return setModelError(`Im Ordner „${name}“ liegt kein Layout.`);
    captureNextSheet({
      sheets,
      pages: [],
      skippedImages: 0,
      refreshed: false,
      mode,
      filename: `${name.replace(/[\\/:*?"<>|]+/g, "-").trim() || "Blatt"}.pdf`,
      returnTo: kind === "folder" ? activeView : null,
    });
  };
  /**
   * A drawing document ready to place: a plan with its saved frame, or a section or elevation
   * (ZW4). A section keeps the frame it got when it was saved or first chosen (ZW5); one from
   * before ZW5 still follows the model until it is fixed.
   */
  const drawingSource = (documentId: string | null | undefined) => {
    const document = realProject.drawingDocuments?.find((d) => d.id === documentId);
    const view = realProject.modelViews?.find((v) => v.id === document?.modelViewId);
    if (!document || !view) return null;
    if (view.kind === "floor-plan") {
      if (!document.framing) return null;
      const content: PlacedDrawingView["content"] = {
        kind: "plan",
        source: documentSource(realProject, view.storeyId),
        hiddenLayerIds: document.hiddenLayerIds,
        showUnderlays: !!document.showUnderlays,
      };
      return { document, framing: document.framing, content };
    }
    const section = realProject.sections?.find((s) => s.id === view.sectionId);
    if (!section) return null;
    const framing = document.framing ?? sectionFraming(realProject, section, document.denominator);
    if (!framing) return null;
    const content: PlacedDrawingView["content"] = {
      kind: "section",
      drawing: cachedSectionDrawing(realProject, section),
      marks: section.heightMarks ?? [],
    };
    return { document, framing, content, section };
  };
  /** Fixes (or refits) the frame of a section document to its drawing now (ZW5). */
  const fitSectionFrame = (documentId: string, notice?: string) => {
    const source = drawingSource(documentId);
    if (!source || !("section" in source)) return;
    if (!notice && source.document.framing) return;
    const framing = sectionFraming(realProject, source.section, source.document.denominator);
    if (!framing) return setModelError("Der Schnitt sieht keine Bauteile.");
    dispatchEditing({
      type: "document",
      base: realProject,
      action: { kind: "framing", id: documentId, framing },
    });
    if (notice) showNotice(notice);
  };
  // Layout book (docs/LAYOUTBUCH.md, user wish 03.11.2026): a layout keeps its placed drawings at
  // the state of its last update. What they show is kept here per layout and drawing (memory
  // only, a new project starts current); a changed model or document marks the layout in the
  // navigator, a click there (or a PDF export) draws it anew.
  const frozenDrawings = useRef(
    new Map<string, Map<string, { key: readonly unknown[] | null; shown: FrozenDrawing }>>(),
  );
  const [frozenVersion, setFrozenVersion] = useState(0);
  const frozenProjectId = useRef(realProject.id);
  if (frozenProjectId.current !== realProject.id) {
    frozenProjectId.current = realProject.id;
    frozenDrawings.current.clear();
  }
  const refreshLayout = (layoutId: string) => {
    frozenDrawings.current.delete(layoutId);
    setFrozenVersion((v) => v + 1);
  };
  const staleLayouts = useMemo(() => {
    const stale: string[] = [];
    for (const [layoutId, drawings] of frozenDrawings.current)
      for (const { key, shown } of drawings.values())
        if (!sameDrawingKey(key, placedDrawingKey(realProject, shown.documentId))) {
          stale.push(layoutId);
          break;
        }
    return stale.sort().join("\n");
  }, [realProject, frozenVersion]);
  // Drawings on the open layout: the master's under it, then the layout's own (selectable).
  const placedDrawingViews = (() => {
    if (space?.kind !== "layout") return undefined;
    const backdrop = spaceBackdrop(realProject, space);
    let frozen = frozenDrawings.current.get(space.id);
    if (!frozen) frozenDrawings.current.set(space.id, (frozen = new Map()));
    const kept = frozen;
    const view = (d: PlacedDrawing, selectable: boolean): PlacedDrawingView | null => {
      // Position and mask belong to the layout and follow at once; the content waits.
      let entry = kept.get(d.id);
      if (!entry || entry.shown.documentId !== d.documentId) {
        const source = drawingSource(d.documentId);
        if (!source) return null;
        entry = {
          key: placedDrawingKey(realProject, d.documentId),
          shown: {
            documentId: d.documentId,
            limit: frameMask(source.framing, source.document.denominator),
            center: source.framing.center,
            denominator: source.document.denominator,
            content: source.content,
          },
        };
        kept.set(d.id, entry);
      }
      return {
        id: d.id,
        selectable,
        mask: d.mask,
        position: d.position,
        ...entry.shown,
      };
    };
    return [
      ...(backdrop ? (storeyOf(backdrop).drawings ?? []).map((d) => view(d, false)) : []),
      ...(storeyOf(project).drawings ?? []).map((d) => view(d, true)),
    ].filter((v): v is PlacedDrawingView => v !== null);
  })();
  // Snapping to what the placed drawings show (docs/LAYOUTBUCH.md): rebuilt only when a drawing
  // moves, is cropped or shows another state.
  const placedSnapMemo = useRef<{
    key: string;
    contents: object[];
    value: ReturnType<typeof placedDrawingSnap>;
  } | null>(null);
  const placedSnap = (() => {
    if (!placedDrawingViews?.length) return null;
    const key = placedDrawingViews
      .map((v) =>
        [
          v.id,
          v.position.x,
          v.position.y,
          v.mask.x0,
          v.mask.x1,
          v.mask.y0,
          v.mask.y1,
          v.center.x,
          v.center.y,
          v.denominator,
        ].join(","),
      )
      .join("|");
    const contents = placedDrawingViews.map((v) =>
      v.content.kind === "plan" ? v.content.source : v.content.drawing,
    );
    const last = placedSnapMemo.current;
    if (last && last.key === key && last.contents.every((c, i) => c === contents[i]))
      return last.value;
    const value = placedDrawingSnap(
      placedDrawingViews.map((v) => ({
        id: v.id,
        position: v.position,
        mask: v.mask,
        center: v.center,
        denominator: v.denominator,
        content:
          v.content.kind === "plan"
            ? v.content
            : {
                kind: "section" as const,
                drawing: v.content.drawing,
                rings: v.content.drawing.cuts.flatMap((c) => c.loops),
                paths: [
                  ...v.content.drawing.cuts.flatMap((c) => c.open),
                  ...v.content.drawing.views.flatMap((view) => view.edges),
                ],
              },
      })),
    );
    placedSnapMemo.current = { key, contents, value };
    return value;
  })();
  const autosave = useLocalAutosave(realProject, editing.projectLoad ?? realProject.id);
  // S1 (docs/DATEISICHERHEIT.md): changes since the last saved or opened file.
  // Where the model being loaded comes from: an opened file counts as saved, a recovery state not.
  const [loadSource, setLoadSource] = useState<"file" | "recovery">("file");
  const fileState = useUnsavedChanges(realProject, {
    key: editing.projectLoad?.accepted ? editing.projectLoad : null,
    fromFile: loadSource === "file",
  });
  const activeDocument = project.drawingDocuments?.find((d) => d.id === activeDocumentId);
  // The last view contexts by what they are derived from: a tab that comes back (the plan after
  // the layout book) gets the same object, so its drawing area need not derive anew (docs/TABS.md).
  const viewContexts = useRef<
    {
      project: Project;
      layers: unknown;
      document: unknown;
      context: ReturnType<typeof resolveWorkingView> | ReturnType<typeof resolveDocumentView>;
    }[]
  >([]);
  const viewContext = (() => {
    const known = viewContexts.current.find(
      (c) => c.project === project && c.layers === layerVisibility && c.document === activeDocument,
    );
    if (known) return known.context;
    const context = activeDocument
      ? resolveDocumentView(project, {
          kind: "drawing-document",
          projectId: project.id,
          documentId: activeDocument.id,
        })
      : resolveWorkingView(project, undefined, layerVisibility);
    viewContexts.current = [
      { project, layers: layerVisibility, document: activeDocument, context },
      ...viewContexts.current.slice(0, 3),
    ];
    return context;
  })();
  const visibility = viewContext.visibility;
  const visibilityHistory = activeDocumentId
    ? editing.documentVisibilityHistories?.[documentVisibilityKey(project, activeDocumentId)]
    : editing.visibilityHistory;
  const visibilityScope = activeDocumentId
    ? { kind: "drawing-document" as const, documentId: activeDocumentId }
    : { kind: "bim-project" as const };
  const visibilityNow = useRef({ project, visibility });
  visibilityNow.current = { project, visibility };
  const editSession =
    pendingSession && visibleLayerTarget(project, visibility, pendingSession.target)
      ? pendingSession
      : null;
  useEffect(() => {
    if (pendingSession && !editSession) dispatchEditing({ type: "cancel" });
  }, [pendingSession, editSession, dispatchEditing]);
  const imageInput = useRef<HTMLInputElement>(null);
  // File → Importieren (docs/IFC_IMPORT.md, F0): DXF places through the underlay tool, IFC opens
  // its import window.
  const dxfInput = useRef<HTMLInputElement>(null);
  const ifcInput = useRef<HTMLInputElement>(null);
  const pendingDxf = useRef(false);
  // Datei → Importieren → PDF (docs/PDF_VEKTORIMPORT.md, PV2): the page as lines and texts.
  const pdfVectorInput = useRef<HTMLInputElement>(null);
  const pendingPdf = useRef(false);
  const [ifcImport, setIfcImport] = useState<{ name: string; content: IfcContent } | null>(null);
  const [readingIfc, setReadingIfc] = useState(false);
  const cancelMeasurement = useRef<() => void>(() => {});
  const cancelCalibration = useRef<() => void>(() => {});
  const cancelImage = useRef<() => void>(() => {});
  // Escape in two steps (docs/AUSWAHL_ESCAPE.md): whether something runs that it ends first,
  // and whether a selection waits for the second press. Set every render.
  const escapeState = useRef({ running: false, selected: false });
  const fileInput = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<{
    project: Project;
    name: string;
    source?: "file" | "recovery";
    /** Desktop: the file it came from, so "Speichern" writes back to it. */
    path?: string;
    /** Rooms that got an R-number on opening (docs/RAUMLISTE.md, R5). */
    renamedRooms?: readonly RenamedRoom[];
  } | null>(null);
  const [readingFile, setReadingFile] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const {
    targets: selections,
    selection,
    choose,
    setSelection,
    selectCommitted,
  } = useElementSelection(project, visibility);
  // Kopie bewegen (docs/TASTENKUERZEL.md, B1): the copy switch during a move leaves the
  // originals in place and sets down copies of them, one undo step, the copies selected.
  const [copyMove, setCopyMove] = useState(false);
  const groupMove = useSelectionMove(project, selections, visibility, (next) => {
    if (!copyMove) return dispatchEditing({ type: "project", project: next });
    try {
      const copied = copyTransformed(
        project,
        next,
        selections,
        (kind) => `${kind}-${crypto.randomUUID()}`,
      );
      dispatchEditing({ type: "project", project: copied.project });
      selectManyCommitted(copied.project, copied.targets);
      showNotice(clipboardSummary(copied.content, "kopiert und bewegt"));
      setModelError("");
    } catch (error) {
      setModelError(error instanceof Error ? error.message : "Kopie nicht möglich.");
    }
  });
  // Drehen (docs/TASTENKUERZEL.md, B2): three clicks; the same copy switch as the move.
  const groupRotate = useSelectionRotate(project, selections, visibility, (next, degrees) => {
    const turned = `${degrees.toLocaleString("de-DE", { maximumFractionDigits: 2 })}°`;
    if (!copyMove) {
      dispatchEditing({ type: "project", project: next });
      showNotice(`Auswahl um ${turned} gedreht`);
      return;
    }
    try {
      const copied = copyTransformed(
        project,
        next,
        selections,
        (kind) => `${kind}-${crypto.randomUUID()}`,
      );
      dispatchEditing({ type: "project", project: copied.project });
      selectManyCommitted(copied.project, copied.targets);
      showNotice(clipboardSummary(copied.content, `kopiert und um ${turned} gedreht`));
      setModelError("");
    } catch (error) {
      setModelError(error instanceof Error ? error.message : "Kopie nicht möglich.");
    }
  });
  // Spiegeln (docs/TASTENKUERZEL.md, B3): axis point, axis direction; the same copy switch.
  const groupMirror = useSelectionMirror(project, selections, visibility, (next, axis) => {
    const at = `${axis.toLocaleString("de-DE", { maximumFractionDigits: 2 })}°`;
    if (!copyMove) {
      dispatchEditing({ type: "project", project: next });
      showNotice(`Auswahl an Achse ${at} gespiegelt`);
      return;
    }
    try {
      const copied = copyTransformed(
        project,
        next,
        selections,
        (kind) => `${kind}-${crypto.randomUUID()}`,
      );
      dispatchEditing({ type: "project", project: copied.project });
      selectManyCommitted(copied.project, copied.targets);
      showNotice(clipboardSummary(copied.content, `kopiert und an Achse ${at} gespiegelt`));
      setModelError("");
    } catch (error) {
      setModelError(error instanceof Error ? error.message : "Kopie nicht möglich.");
    }
  });
  const transformActive = groupMove.active || groupRotate.active || groupMirror.active;
  useEffect(() => {
    if (!transformActive) setCopyMove(false);
  }, [transformActive]);
  const cancelGroup = useRef(groupMove.cancel);
  cancelGroup.current = () => {
    groupMove.cancel();
    groupRotate.cancel();
    groupMirror.cancel();
  };
  const selectedLayerId = selectedLayerElement(project, selection)?.layerId;
  const selectedIdSet = useMemo(() => new Set(selections.map((t) => t.id)), [selections]);
  const currentSelection = useRef(selection);
  currentSelection.current = selection;
  const [wallChain, setWallChain] = useState<WallChain | null>(null);
  const activeChain = wallChain?.base === project ? wallChain : null;
  const wallStart = activeChain?.points.at(-1) ?? null;
  const [pathPoints, setPathPoints] = useState<Point[]>([]);
  const [lineKind, setLineKind] = useState<"line" | "polyline">("line");
  const [drawingBase, setDrawingBase] = useState<Project | null>(null);
  // Roof tool (docs/ROOF_ELEMENT.md, D3): reference line, rise side by click, then the outline.
  const [roofLine, setRoofLine] = useState<{ start: Point; end: Point } | null>(null);
  const [roofRise, setRoofRise] = useState<"left" | "right" | null>(null);
  const roofPhase: RoofPhase | null =
    tool === "roof" ? (!roofLine ? "line" : !roofRise ? "side" : "outline") : null;
  // Room tool (docs/ROOM_ELEMENT.md, R2): own construction, by default a click between walls.
  const [roomConstruction, setRoomConstruction] = useState<HatchConstruction | "walls">("walls");
  const roomByWalls = tool === "room" && roomConstruction === "walls";
  // Hatch, slab, roof and room share the outline construction (polygon, rectangle, contour).
  // Gelände (docs/GELAENDE.md, G2): first its outline, then height points by click.
  const terrainNow = projectTerrain(realProject);
  const areaTool =
    tool === "hatch" ||
    tool === "slab" ||
    (tool === "terrain" && !terrainNow) ||
    tool === "slabOpening" ||
    roofPhase === "outline" ||
    (tool === "room" && !roomByWalls);
  const pathDrawing = tool === "line" || tool === "railing" || areaTool || roofPhase === "line";
  const [hatchConstruction, setHatchConstruction] = useState<HatchConstruction>("polygon");
  // Round Deckendurchbruch (docs/DECKENDURCHBRUCH.md): centre, then a point on the rim.
  const [openingCircle, setOpeningCircle] = useState(false);
  const circleTool = tool === "slabOpening" && openingCircle;
  const construction: HatchConstruction =
    tool === "terrain"
      ? "polygon"
      : tool === "room" && roomConstruction !== "walls"
        ? roomConstruction
        : circleTool
          ? "diagonal"
          : hatchConstruction;
  const findHatchBoundary = useMemo(
    () =>
      areaTool && construction === "boundary" ? prepareHatchBoundaries(project, visibility) : null,
    [areaTool, construction, project, visibility],
  );
  const toolDefaults = useToolDefaults(project);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const hatchFill = toolDefaults.hatch.fill;
  // Regel 3 (docs/POLYGON_REGELN.md): each click-by-click tool declares how it closes.
  const pathClosure: PathClosure = areaTool
    ? construction === "polygon" && !circleTool
      ? "polygon"
      : "none"
    : (tool === "line" && lineKind === "polyline") || tool === "railing"
      ? "polyline"
      : "none";
  const pathOrigin = pathDrawing ? (pathPoints.at(-1) ?? null) : null;
  const [dimensionDraft, setDimensionDraft] = useState<{
    line: Point | null;
    points: Point[];
    lastAt: number;
    /** Editing an existing chain (docs/MASSKETTE.md, M2–M4) instead of drawing a new one. */
    edit?: {
      id: string;
      mode: "add" | "remove" | "line";
      orientation: "horizontal" | "vertical";
      count: number;
    };
  } | null>(null);
  // Stair tool (docs/TREPPE.md, TR2): first click on the drawing axis; session state only.
  const [stairStart, setStairStart] = useState<Point | null>(null);
  // L and U: run direction fixed by click 2; click 3 chooses the side of the turn (TR3).
  const [stairDirection, setStairDirection] = useState<number | null>(null);
  // E2 (docs/ANPASSUNGSLISTE.md): section and elevation line, stair run and the next point of
  // a dimension chain take a typed length from their last point as well.
  const typedOrigin =
    (tool === "section" || tool === "elevation") && sectionStart && !sectionEnd
      ? sectionStart
      : tool === "stair" && stairStart && stairDirection === null
        ? stairStart
        : tool === "dimension" && dimensionDraft?.line && !dimensionDraft.edit
          ? (dimensionDraft.points.at(-1) ?? null)
          : null;
  const drawingOrigin = tool === "wall" ? wallStart : (pathOrigin ?? typedOrigin);
  const [referenceEpoch, setReferenceEpoch] = useState(0);
  const referenceScope = useMemo(
    () => ({
      project,
      visibility,
      editSession,
      tool,
      lineKind,
      mode,
      referenceEpoch,
    }),
    [project, visibility, editSession, tool, lineKind, mode, referenceEpoch],
  );
  const referenceSelection = useReferenceSelection(project, referenceScope, visibility);
  const lineAppearance = toolDefaults.line;
  const [modelError, setModelError] = useState("");
  const [exportingIfc, setExportingIfc] = useState(false);
  const [exportMessage, setExportMessage] = useState("");
  // Automatic dimensioning (docs/AUTO_BEMASSUNG.md): the button asks the command bar, the bar
  // reports its preview, the plan draws it.
  const [commandSubmit, setCommandSubmit] = useState<
    { request: CommandRequest; text: string; nonce: number } | undefined
  >();
  const [commandPreview, setCommandPreview] = useState<CommandPreview | null>(null);
  const [dimensionRuleOpen, setDimensionRuleOpen] = useState(false);
  const [officeDimensionRule, setOfficeDimensionRule] = useState<AutoDimensionRule | null>(() =>
    typeof window === "undefined" ? null : readOfficeDimensionRule(window.localStorage),
  );
  // Automatic chains of the working storey that no longer fit the model (PR-D2). Checked on
  // every committed model state, never while dragging; nothing is changed.
  const dimensionStale = useMemo(() => {
    const stale = staleAutoDimensions(project, storeyOf(project).id);
    return stale ? { ...stale, set: new Set(stale.ids) } : null;
  }, [project]);
  const dimensionPreview = useMemo(() => {
    if (!commandPreview || commandPreview.base !== project) return undefined;
    const created = new Set(
      commandPreview.created.filter((c) => c.kind === "dimension").map((c) => c.id),
    );
    if (!created.size) return undefined;
    const next = storeyOf(commandPreview.result).dimensions ?? [];
    const kept = new Set(next.map((d) => d.id));
    return {
      chains: next.filter((d) => created.has(d.id)),
      faces: commandPreview.marks.filter((m) => m.storeyId === storeyOf(project).id),
      hiddenIds: new Set(
        (storeyOf(project).dimensions ?? []).filter((d) => !kept.has(d.id)).map((d) => d.id),
      ),
    };
  }, [commandPreview, project]);
  // Kubatur (docs/AUTO_BEMASSUNG.md, PR-D3): walls are taken in and out of the hull with the
  // dimension tool. While the preview of the automatic dimensioning is open that tool is
  // active, however the preview was opened; closing it brings the tool of before back.
  const kubaturOpen = commandPreview?.command === "dimension.auto";
  const toolBeforeKubatur = useRef<ToolId | null>(null);
  const currentTool = useRef(tool);
  currentTool.current = tool;
  useEffect(() => {
    if (kubaturOpen) {
      if (currentTool.current === "dimension" || (spaceTools && !spaceTools.has("dimension")))
        return;
      toolBeforeKubatur.current = currentTool.current;
      // No element menu over the preview: a click on a wall now means the hull.
      setSelection(null);
      setDemandOpen(false);
      setTool("dimension");
    } else if (toolBeforeKubatur.current) {
      const before = toolBeforeKubatur.current;
      toolBeforeKubatur.current = null;
      setTool((now) => (now === "dimension" ? before : now));
    }
  }, [kubaturOpen, spaceTools, setSelection]);
  // Desktop program: real project files (docs/DESKTOP.md, PR-D2); inactive in the browser.
  const desktopFile = useDesktopProjectFile({
    project: realProject,
    unsaved: fileState.unsaved,
    markSaved: fileState.markSaved,
    onMessage: setExportMessage,
    onError: setModelError,
  });

  // MCP connection (docs/MCP.md): a connected AI asks through the desktop program; the app
  // answers from the model state it shows. A checked command opens as a preview in the command
  // bar, where the user applies or cancels it. Nothing is changed here.
  const mcpState = useRef({ project, revision, visibility });
  mcpState.current = { project, revision, visibility };
  // Part 2: proposals of the AI. The newest is the one the command bar may show; decided ones
  // are kept for questions about them. An AI waits here for the user's click, 45 s at most.
  const mcpProposals = useRef(new Map<string, { proposal: Proposal; info: object }>());
  const mcpOpenTicket = useRef<string | null>(null);
  const mcpWaiters = useRef<{ ticket: string; answer: () => void }[]>([]);
  const answerMcpWaiters = useCallback((all = false) => {
    const waiting = mcpWaiters.current;
    mcpWaiters.current = [];
    for (const waiter of waiting)
      if (all || mcpProposals.current.get(waiter.ticket)?.proposal.status !== "offen")
        waiter.answer();
      else mcpWaiters.current.push(waiter);
  }, []);
  const storeMcpProposal = useCallback((proposal: Proposal) => {
    const entry = mcpProposals.current.get(proposal.ticket);
    if (entry) mcpProposals.current.set(proposal.ticket, { ...entry, proposal });
    if (proposal.status !== "offen" && mcpOpenTicket.current === proposal.ticket)
      mcpOpenTicket.current = null;
  }, []);
  // What the command bar shows decides an open proposal; the AI hears the model state after.
  useEffect(() => {
    const open = mcpOpenTicket.current && mcpProposals.current.get(mcpOpenTicket.current);
    if (open)
      storeMcpProposal(
        proposalAfterPreview(
          open.proposal,
          commandPreview
            ? { command: commandPreview.command, params: commandPreview.params }
            : null,
          project,
        ),
      );
    answerMcpWaiters();
  }, [commandPreview, project, storeMcpProposal, answerMcpWaiters]);
  useEffect(() => {
    const mcp = desktopBridge()?.mcp;
    if (!mcp) return;
    void mcp.status().then((result) => result.ok && setMcpStatus(result.value));
    /** Answer now if the user has decided, else when he does or after 45 s with „offen“. */
    const waitForDecision = (callId: number, ticket: string) => {
      let done = false;
      const answer = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        const entry = mcpProposals.current.get(ticket)!;
        mcp.answer(callId, {
          text: JSON.stringify(
            { ...entry.info, ...proposalReply(entry.proposal, mcpState.current.revision) },
            null,
            1,
          ),
          isError: false,
        });
      };
      const timer = setTimeout(() => {
        mcpWaiters.current = mcpWaiters.current.filter((w) => w.answer !== answer);
        answer();
      }, 45_000);
      mcpWaiters.current.push({ ticket, answer });
      answerMcpWaiters();
    };
    const stop = mcp.onCall((call) => {
      if (call.kind === "list") return mcp.answer(call.id, MCP_TOOLS);
      const now = mcpState.current;
      const outcome = runMcpTool(
        call.name,
        call.args,
        { project: now.project, revision: now.revision },
        { visibility: now.visibility, newId: (kind) => `${kind}-${crypto.randomUUID()}` },
      );
      setNotice(`KI-Anfrage: ${call.name.replace("novikov_", "")}`);
      if (outcome.propose) {
        // A newer proposal takes the place of an open one; whoever waits for that hears it.
        const previous = mcpOpenTicket.current && mcpProposals.current.get(mcpOpenTicket.current);
        if (previous) storeMcpProposal(supersedeProposal(previous.proposal));
        const proposal = openProposal(
          `v-${crypto.randomUUID().slice(0, 8)}`,
          { command: outcome.propose.request.command, params: outcome.propose.checked },
          outcome.propose.title,
          now.project,
        );
        mcpProposals.current.set(proposal.ticket, { proposal, info: outcome.propose.info });
        // Old tickets go; the last twenty stay answerable.
        for (const ticket of [...mcpProposals.current.keys()].slice(0, -20))
          mcpProposals.current.delete(ticket);
        mcpOpenTicket.current = proposal.ticket;
        setCommandSubmit({
          request: outcome.propose.request,
          text: `KI-Vorschlag: ${outcome.propose.title}`,
          nonce: Date.now(),
        });
        return waitForDecision(call.id, proposal.ticket);
      }
      if (outcome.status) {
        if (mcpProposals.current.has(outcome.status.ticket))
          return waitForDecision(call.id, outcome.status.ticket);
        return mcp.answer(call.id, {
          text: JSON.stringify(
            {
              fehler: {
                code: "ZIEL_FEHLT",
                meldung: `Ticket ${outcome.status.ticket} gibt es nicht (mehr).`,
                parameter: "ticket",
              },
            },
            null,
            1,
          ),
          isError: true,
        });
      }
      if (outcome.show)
        setCommandSubmit({
          request: outcome.show.request,
          text: `KI: ${outcome.show.title}`,
          nonce: Date.now(),
        });
      mcp.answer(call.id, { text: outcome.text, isError: outcome.isError });
    });
    return () => {
      stop();
      // The page goes: nobody is left to decide.
      answerMcpWaiters(true);
    };
  }, [answerMcpWaiters, storeMcpProposal]);

  const [notice, setNotice] = useState("Ready");
  // Text being typed at its insertion point (docs/TEXT.md); session state only.
  const [textDraft, setTextDraft] = useState<{
    position: Point;
    screen: Point;
    content: string;
  } | null>(null);
  // Running dimension chain (docs/MASSKETTE.md); session state, never model history.
  // TR4: the tread the second click drew (run length by mouse); null: the calculated one.
  const [stairTread, setStairTread] = useState<number | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const { navigatorWidth, setNavigatorWidth } = useNavigatorWidth();
  const { dock: toolDock, setDock: setToolDock } = useToolDock();
  const navigatorShown = navigatorOpen;
  const insets = paletteInsets({
    rail: true,
    railCollapsed: true,
    railDocked: toolDock.orientation === "vertical",
    navigator: navigatorShown,
    navigatorWidth,
  });
  const [demandOpen, setDemandOpen] = useState(false);
  /** Bewegen, Drehen or Spiegeln called with nothing selected: waiting for the element. */
  const [armedCommand, setArmedCommand] = useState<"move" | "rotate" | "mirror" | null>(null);
  const armedPick = useRef<{ command: "move" | "rotate" | "mirror"; point: Point } | null>(null);
  const [pickedPoint, setPickedPoint] = useState<{
    index: number | null;
    anchor: Point | null;
    edgeIndex?: number | null;
  }>({
    index: null,
    anchor: null,
  });
  const propertiesRef = useRef<HTMLElement>(null);
  // The one-row properties bar (UI2): which side has more to scroll to, and a drag in progress.
  const propertiesRow = useRef<HTMLDivElement>(null);
  // Units behind the fields of the properties bar (P4), for every tool and element alike.
  // The bar may mount after the first render (P5): attach to whichever row element is current.
  const unitWatch = useRef<{ row: HTMLElement | null; stop?: (() => void) | undefined }>({
    row: null,
  });
  useEffect(() => {
    const row = propertiesRow.current;
    if (row === unitWatch.current.row) return;
    unitWatch.current.stop?.();
    unitWatch.current = { row, stop: row ? watchPropertyUnits(row) : undefined };
  });
  useEffect(() => () => unitWatch.current.stop?.(), []);
  const rowDrag = useRef<{ id: number; x: number; left: number } | null>(null);
  const [propertiesMore, setPropertiesMore] = useState<"none" | "left" | "right" | "both">("none");
  const measurePropertiesRow = (row: HTMLElement) => {
    const left = row.scrollLeft > 1,
      right = row.scrollLeft + row.clientWidth < row.scrollWidth - 1;
    const next = left && right ? "both" : left ? "left" : right ? "right" : "none";
    setPropertiesMore((current) => (current === next ? current : next));
  };
  // Contents change with every tool and selection: measure after each render and on resize.
  useEffect(() => {
    if (propertiesRow.current) measurePropertiesRow(propertiesRow.current);
  });
  useEffect(() => {
    const measure = () => propertiesRow.current && measurePropertiesRow(propertiesRow.current);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  const [demandPosition, setDemandPosition] = useState<Point>({ x: 160, y: 180 });
  const lastPointer = useRef<Point>({ x: 144, y: 164 });

  const cancelInteraction = useCallback(() => {
    cancelMeasurement.current();
    cancelGroup.current();
    cancelImage.current();
    cancelCalibration.current();
    setReferenceEpoch((value) => value + 1);
    dispatchEditing({ type: "cancel" });
    setArmedCommand(null);
    setWallChain(null);
    setPathPoints([]);
    setRoofLine(null);
    setRoofRise(null);
    setDimensionDraft(null);
    setTextDraft(null);
    setStairStart(null);
    setStairDirection(null);
    setStairTread(null);
    setSectionStart(null);
    setSectionEnd(null);
    setSelectedSectionId(null);
  }, [dispatchEditing]);

  const navigateHistory = useCallback(
    (direction: "undo" | "redo") => {
      cancelInteraction();
      dispatchEditing({ type: direction });
      setSelection(null);
      setDemandOpen(false);
      setTool("select");
      setModelError("");
      setExportMessage("");
    },
    [cancelInteraction, setSelection, dispatchEditing],
  );

  useEffect(() => {
    // The next gesture must anchor to the updated model, not the previous click.
    setPickedPoint({ index: null, anchor: null });
  }, [project]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (referenceSelection.selecting) return;
      if (
        event.target instanceof Element &&
        event.target.closest(
          'input, textarea, select, [contenteditable=true], [role="dialog"], [role="alertdialog"]',
        )
      )
        return;
      // Every shortcut comes from the project's list (docs/TASTENKUERZEL.md, B1).
      const hotkeys = hotkeysNow.current;
      if (!event.repeat && isCopyToggle(hotkeys, event) && copyToggleShortcut.current?.()) {
        event.preventDefault();
        return;
      }
      const command = commandForKey(hotkeys, event);
      if (!command && event.key !== "Escape") return;
      const toolOf: Partial<Record<HotkeyCommand, ToolId>> = {
        "tool-select": "select",
        "tool-wall": "wall",
        "tool-slab": "slab",
        "tool-line": "line",
        "tool-hatch": "hatch",
        "tool-door": "door",
      };
      if (command === "undo" || command === "redo") {
        event.preventDefault();
        if (!event.repeat) navigateHistory(command);
        return;
      }
      if (command === "copy" || command === "cut" || command === "paste") {
        const key = command === "copy" ? "c" : command === "cut" ? "x" : "v";
        if (!event.repeat && clipboardShortcut.current?.(key)) event.preventDefault();
        return;
      }
      if (command === "select-all") {
        if (!event.repeat && selectAllShortcut.current?.()) event.preventDefault();
        return;
      }
      if (command === "move" || command === "rotate" || command === "mirror") {
        event.preventDefault();
        if (!event.repeat) commandShortcut.current?.(command);
        return;
      }
      if (command === "delete") {
        if (!deleteShortcut.current) return;
        event.preventDefault();
        if (!event.repeat) deleteShortcut.current();
        return;
      }
      const next = command ? toolOf[command] : undefined;
      if (next) {
        cancelInteraction();
        setTool(next);
        if (
          next === "window" ||
          next === "door" ||
          next === "line" ||
          next === "hatch" ||
          next === "slab" ||
          next === "roof" ||
          next === "room"
        )
          setSelection(null);
        setModelError("");
        if (
          next === "window" ||
          next === "door" ||
          next === "wall" ||
          next === "line" ||
          next === "hatch" ||
          next === "slab" ||
          next === "roof" ||
          next === "room"
        )
          setMode("2D");
      }
      if (event.key === "Escape") {
        const step = escapeStep({ consumed: event.defaultPrevented, ...escapeState.current });
        cancelInteraction();
        setDemandOpen(false);
        setTool("select");
        setModelError("");
        if (step === "deselect") {
          setSelection(null);
          // The picked element keeps no keyboard focus once it is no longer selected.
          if (document.activeElement instanceof SVGElement) document.activeElement.blur();
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [
    cancelInteraction,
    referenceSelection.selecting,
    navigateHistory,
    setSelection,
    activeDocumentId,
  ]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 760px)");
    if (media.matches) {
      setNavigatorOpen(false);
    }
  }, []);

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice("Ready"), 1800);
  };

  const selectTool = (next: ToolId) => {
    // The Plankopfplaner draws only: building tools stay off there (PK2).
    if (next === "drawing" && space?.kind !== "layout") {
      showNotice("Das Werkzeug Zeichnung setzt Abbilder auf ein Layout. Zuerst ein Layout öffnen.");
      return;
    }
    if (spaceTools && !spaceTools.has(next)) {
      showNotice(
        space?.kind === "layout"
          ? "Im Layout gibt es nur Linie, Text und Schraffur."
          : "Im Plankopfplaner gibt es nur Zeichenwerkzeuge (Linie, Text, Schraffur, Maßkette).",
      );
      return;
    }
    cancelInteraction();
    // Selecting and the dimension tool (height marks, BS2) also work in a section tab.
    if (next !== "select" && next !== "dimension") setActiveSectionId(null);
    setTool(next);
    if (next === "window" || next === "door" || next === "measure") setDemandOpen(false);
    // The library opens its catalogue each time it is chosen (docs/OBJEKTBIBLIOTHEK.md, M1).
    setLibraryOpen(next === "library");
    // The underlay tool asks for the image at once (docs/BILDUNTERLAGE.md, B1).
    if (next === "underlay") {
      setSelection(null);
      setMode("2D");
      if (activeDocumentId) showNotice("Zum Importieren Arbeitsmodell öffnen.");
      else if (pendingDxf.current) dxfInput.current?.click();
      else if (pendingPdf.current) pdfVectorInput.current?.click();
      else imageInput.current?.click();
      pendingDxf.current = false;
      pendingPdf.current = false;
    }
    if (next === "library") setDemandOpen(false);
    if (
      next === "window" ||
      next === "door" ||
      next === "line" ||
      next === "hatch" ||
      next === "slab" ||
      next === "slabOpening" ||
      next === "roof" ||
      next === "room" ||
      next === "column" ||
      next === "library" ||
      next === "railing" ||
      next === "terrain" ||
      next === "roofWindow" ||
      next === "stair" ||
      next === "section" ||
      next === "elevation" ||
      next === "dimension" ||
      next === "text"
    )
      setSelection(null);
    setModelError("");
    if (
      next === "measure" ||
      next === "window" ||
      next === "door" ||
      next === "wall" ||
      next === "line" ||
      next === "hatch" ||
      next === "slab" ||
      next === "slabOpening" ||
      next === "roof" ||
      next === "room" ||
      next === "column" ||
      next === "library" ||
      next === "railing" ||
      next === "terrain" ||
      next === "roofWindow" ||
      next === "stair" ||
      next === "section" ||
      next === "elevation" ||
      next === "dimension" ||
      next === "text"
    )
      setMode("2D");
  };

  const showSelection = useCallback(
    (next: Selection, anchor?: Point, index?: number, modelPoint?: Point, edgeIndex?: number) => {
      cancelInteraction();
      setPickedPoint({
        index: index ?? null,
        anchor: modelPoint ?? null,
        edgeIndex: edgeIndex ?? null,
      });
      setDemandOpen(Boolean(next));
      if (next && (anchor || next.id !== selection?.id)) {
        const point = anchor ?? lastPointer.current;
        setDemandPosition({ x: point.x + 16, y: point.y + 16 });
      }
      setSelection(next);
      setTool("select");
      setModelError("");
    },
    [cancelInteraction, selection?.id, setSelection],
  );

  const handledProjectLoad = useRef(editing.projectLoad);
  useEffect(() => {
    if (handledProjectLoad.current === editing.projectLoad) return;
    handledProjectLoad.current = editing.projectLoad;
    if (!editing.projectLoad?.accepted) return;
    setActiveDocumentId(null);
    showSelection(null);
    setExportMessage("Projektdatei geladen.");
    setPendingFile(null);
  }, [editing.projectLoad, showSelection]);

  const toggleSelection = (target: NonNullable<Selection>) => {
    const next = selectTargets(selections, [target], "toggle");
    const remaining = next.length === 1 ? next[0]! : null;
    const owner = remaining ? workingStoreyForTarget(project, remaining) : null;
    if (remaining && owner && owner !== storeyOf(project).id) {
      const active = selectWorkingStorey(project, project, owner);
      setActiveDocumentId(null);
      dispatchEditing({ type: "working-storey", base: project, storeyId: owner });
      selectCommitted(active, remaining);
    } else choose(next);
  };

  const selectElement = (
    next: Selection,
    anchor?: Point,
    index?: number,
    modelPoint?: Point,
    edgeIndex?: number,
    toggle = false,
  ) => {
    if (
      next &&
      !visibleLayerTarget(visibilityNow.current.project, visibilityNow.current.visibility, next)
    )
      return;
    const targetStorey = next ? workingStoreyForTarget(project, next) : null;
    if (next && targetStorey && targetStorey !== storeyOf(project).id) {
      if (toggle) {
        cancelInteraction();
        toggleSelection(next);
        setDemandOpen(true);
        setPickedPoint({ index: null, anchor: null, edgeIndex: null });
        const point = anchor ?? lastPointer.current;
        setDemandPosition({ x: point.x + 16, y: point.y + 16 });
        setTool("select");
        return;
      }
      try {
        const active = selectWorkingStorey(project, project, targetStorey);
        cancelInteraction();
        setActiveDocumentId(null);
        dispatchEditing({ type: "working-storey", base: project, storeyId: targetStorey });
        selectCommitted(active, next);
        setPickedPoint({
          index: index ?? null,
          anchor: modelPoint ?? null,
          edgeIndex: edgeIndex ?? null,
        });
        setDemandOpen(true);
        const point = anchor ?? lastPointer.current;
        setDemandPosition({ x: point.x + 16, y: point.y + 16 });
        setTool("select");
        setModelError("");
      } catch (error) {
        setModelError(error instanceof Error ? error.message : "Geschoss nicht verfügbar.");
      }
      return;
    }
    if (toggle && next) {
      cancelInteraction();
      toggleSelection(next);
      setDemandOpen(true);
      const point = anchor ?? lastPointer.current;
      setDemandPosition({ x: point.x + 16, y: point.y + 16 });
      setPickedPoint({ index: null, anchor: null, edgeIndex: null });
      setTool("select");
    } else showSelection(next, anchor, index, modelPoint, edgeIndex);
  };

  const selectMany = (targets: SelectionSet, committed?: Project) => {
    cancelInteraction();
    if (committed) selectCommitted(committed, targets);
    else choose(targets);
    setDemandOpen(targets.length > 0);
    setDemandPosition({ x: lastPointer.current.x + 16, y: lastPointer.current.y + 16 });
    setPickedPoint({ index: null, anchor: null, edgeIndex: null });
    setTool("select");
  };
  /** New elements (paste, copy move): checked against the committed model, not this render's. */
  const selectManyCommitted = (next: Project, targets: SelectionSet) => selectMany(targets, next);
  const startEdit = (action: EditAction) => {
    setDemandOpen(false);
    if (!selection || selection.kind === "reference" || selection.kind === "terrain") return;
    const inSolid = mode === "3D";
    // Slabs and roofs: outline edited in the plan, moved as a whole (SLAB_/ROOF_ELEMENT.md).
    // Columns and railings move as a whole too (docs/STUETZEN.md, P3; docs/GELAENDER.md, G3).
    const area =
      // A placed drawing moves as a whole; its size is fixed (docs/ZEICHNUNG.md).
      selection.kind === "drawing" ||
      selection.kind === "slab" ||
      selection.kind === "slabOpening" ||
      selection.kind === "roof" ||
      selection.kind === "room" ||
      selection.kind === "column" ||
      selection.kind === "railing" ||
      selection.kind === "roofWindow" ||
      selection.kind === "object" ||
      // A free element moves and turns as a whole (docs/FREIES_BAUTEIL.md).
      selection.kind === "freeElement" ||
      selection.kind === "stair" ||
      selection.kind === "dimension" ||
      selection.kind === "text";
    const solidMove =
      inSolid && !area && supportsHorizontalWorkplaneEdit(selection, action, pickedPoint.index);
    if (
      (action === "move" && (selection.kind === "wall" || area)) ||
      (!inSolid && area && (action === "x" || action === "y")) ||
      (!inSolid &&
        (selection.kind === "line" || selection.kind === "hatch") &&
        (action === "move" || action === "x" || action === "y" || action === "axis"))
    ) {
      const origin =
        pickedPoint.anchor ??
        (selection.kind === "slab"
          ? storeyOf(project).slabs!.find((slab) => slab.id === selection.id)!.points[0]!
          : selection.kind === "slabOpening"
            ? ((o) => o.circle?.center ?? o.points![0]!)(
                storeyOf(project).slabOpenings!.find((o) => o.id === selection.id)!,
              )
            : selection.kind === "roof"
              ? storeyOf(project).roofs!.find((roof) => roof.id === selection.id)!.points[0]!
              : selection.kind === "room"
                ? storeyOf(project).rooms!.find((room) => room.id === selection.id)!.points[0]!
                : selection.kind === "column"
                  ? storeyOf(project).columns!.find((c) => c.id === selection.id)!.position
                  : selection.kind === "railing"
                    ? storeyOf(project).railings!.find((r) => r.id === selection.id)!.points[0]!
                    : selection.kind === "roofWindow"
                      ? roofWindowCentre(project, selection.id)
                      : selection.kind === "object"
                        ? storeyOf(project).objects!.find((o) => o.id === selection.id)!.position
                        : selection.kind === "freeElement"
                          ? storeyOf(project).freeElements!.find((o) => o.id === selection.id)!
                              .position
                          : selection.kind === "stair"
                            ? storeyOf(project).stairs!.find((s) => s.id === selection.id)!.start
                            : selection.kind === "dimension"
                              ? storeyOf(project).dimensions!.find((d) => d.id === selection.id)!
                                  .points[0]!
                              : selection.kind === "text"
                                ? storeyOf(project).texts!.find((t) => t.id === selection.id)!
                                    .position
                                : selection.kind === "drawing"
                                  ? storeyOf(project).drawings!.find((d) => d.id === selection.id)!
                                      .position
                                  : editAnchor(project, selection));
      cancelInteraction();
      try {
        const axis =
          action === "axis" && !area
            ? editMovementAxis({
                base: project,
                target: selection,
                action,
                index: pickedPoint.index,
                anchor: origin,
              })
            : undefined;
        if (action === "axis" && !axis) throw new Error("Keine gültige Bewegungsachse verfügbar.");
        groupMove.begin(
          inSolid ? undefined : origin,
          action === "x" || action === "y" ? action : (axis ?? undefined),
        );
        if (!inSolid) setMode("2D");
        setModelError("");
      } catch (error) {
        setModelError(error instanceof Error ? error.message : "Bewegung nicht möglich.");
      }
      return;
    }

    // A railing only moves as a whole (handled above); its points are not edited yet.
    if (
      selection.kind === "railing" ||
      selection.kind === "roofWindow" ||
      selection.kind === "object" ||
      selection.kind === "freeElement"
    )
      return;
    // Slab outlines are edited in the plan (docs/SLAB_ELEMENT.md, E1); in 3D the slab moves whole.
    if (area && (inSolid || action === "axis")) {
      const words = {
        slab: ["Decke", "die Decke", "Decken"],
        roof: ["Dach", "das Dach", "Dächer"],
        room: ["Raum", "der Raum", "Räume"],
        column: ["Stützen", "die Stütze", "Stützen"],
        stair: ["Treppen", "die Treppe", "Treppen"],
        slabOpening: ["Deckendurchbruchs", "der Deckendurchbruch", "Deckendurchbrüche"],
        dimension: ["Maßketten", "die Maßkette", "Maßketten"],
        text: ["Texte", "der Text", "Texte"],
        drawing: ["Zeichnungen", "die Zeichnung", "Zeichnungen"],
      }[
        selection.kind as
          | "slab"
          | "slabOpening"
          | "roof"
          | "room"
          | "column"
          | "stair"
          | "dimension"
          | "text"
          | "drawing"
      ];
      showNotice(
        inSolid
          ? `${words[0]}umriss im Grundriss bearbeiten; in 3D wird ${words[1]} als Ganzes bewegt.`
          : `${words[2]}: Element frei bewegen oder auf X-/Y-Achse.`,
      );
      return;
    }
    // A column has no outline or point edits; it only moves as a whole (handled above).
    if (
      selection.kind === "column" ||
      selection.kind === "stair" ||
      selection.kind === "dimension" ||
      selection.kind === "text" ||
      selection.kind === "drawing"
    )
      return;
    if (solidMove && selection.kind === "wall" && !pickedPoint.anchor) {
      showNotice("Zuerst einen sichtbaren Wandfußpunkt anklicken, dann die Bearbeitung wählen.");
      return;
    }
    if (
      inSolid &&
      selection.kind === "wall" &&
      !supportsHorizontalWorkplaneEdit(selection, action, pickedPoint.index)
    ) {
      showNotice("Zuerst einen sichtbaren Wandendpunkt oder eine untere Wandecke anklicken.");
      return;
    }
    dispatchEditing({
      type: "begin",
      target: selection,
      action,
      index:
        action === "offset"
          ? (pickedPoint.edgeIndex ?? pickedPoint.index ?? 0)
          : action === "edge" || action === "insert"
            ? (pickedPoint.edgeIndex ?? null)
            : pickedPoint.index,
      ...(pickedPoint.anchor ? { anchor: pickedPoint.anchor } : {}),
    });
    if (!solidMove) setMode("2D");
    setModelError("");
  };

  // One shared delete operation for key and menu; text and voice use the command path.
  const deleteSelection = () => {
    try {
      const { result, summary } = previewDeleteSelection(project, selections, visibility);
      cancelInteraction();
      setDemandOpen(false);
      dispatchEditing({ type: "project", project: result });
      showSelection(null);
      selectCommitted(result, null);
      setModelError("");
      showNotice(summary);
    } catch (error) {
      setModelError(error instanceof Error ? error.message : "Löschen nicht möglich.");
    }
  };
  // Transparency trace (S4): a storey that no longer exists or is now the working storey falls
  // back to the default; outlines and snap sources follow the model.
  const tracing = (() => {
    const base = tracingState ?? tracingDefaults(project);
    const working = project.workingStoreyId ?? project.groundStoreyId;
    const valid =
      base.storeyId &&
      base.storeyId !== working &&
      project.storeys.some((s) => s.id === base.storeyId);
    return valid ? base : { ...base, storeyId: tracingDefaults(project).storeyId };
  })();
  const tracingView = useMemo(() => {
    if (!tracing.enabled || !tracing.storeyId || mode !== "2D") return null;
    return {
      ...tracingOutlines(project, tracing.storeyId),
      color: tracing.color,
      opacity: tracing.opacity,
      snap: tracing.snap ? tracingSnap(project, tracing.storeyId) : null,
    };
  }, [
    project,
    tracing.enabled,
    tracing.storeyId,
    tracing.color,
    tracing.opacity,
    tracing.snap,
    mode,
  ]);
  const deleteShortcut = useRef<(() => void) | null>(null);
  const selectedSection = (project.sections ?? []).find((s) => s.id === selectedSectionId);
  deleteShortcut.current =
    tool === "select" && !editSession && !transformActive && selectedSection
      ? () => {
          setSelectedSectionId(null);
          setSectionWindow(null);
          dispatchEditing({ type: "project", project: removeSection(project, selectedSection.id) });
          showNotice(`${selectedSection.name} gelöscht`);
        }
      : tool === "select" && !editSession && !transformActive && selections.length
        ? deleteSelection
        : null;

  // Canvas commands shared by the right-click menu, the Modify menu and the shortcuts
  // (docs/KONTEXTMENUE.md). The clipboard lives in the app only (decision X).
  const clipboard = useRef<ClipboardContent | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    target: NonNullable<Selection> | null;
  } | null>(null);
  const canEditSelection = tool === "select" && !editSession && !transformActive;
  const copySelected = (cut = false) => {
    try {
      const content = copySelection(project, selections);
      clipboard.current = content;
      if (cut) deleteSelection();
      showNotice(clipboardSummary(content, cut ? "ausgeschnitten" : "kopiert"));
      setModelError("");
    } catch (error) {
      setModelError(error instanceof Error ? error.message : "Kopieren nicht möglich.");
    }
  };
  const pasteFromClipboard = () => {
    const content = clipboard.current;
    if (!content) return;
    try {
      const pasted = pasteClipboard(project, content, (kind) => `${kind}-${crypto.randomUUID()}`);
      dispatchEditing({ type: "project", project: pasted.project });
      selectManyCommitted(pasted.project, pasted.targets);
      showNotice(clipboardSummary(content, "eingefügt"));
      setModelError("");
    } catch (error) {
      setModelError(error instanceof Error ? error.message : "Einfügen nicht möglich.");
    }
  };
  const pickupFrom = (target: NonNullable<Selection>) => {
    const defaults = pickupToolDefaults(project, visibility, target);
    if (!defaults) return setModelError("Für dieses Element gibt es keine übernehmbaren Werte.");
    toolDefaults.apply(defaults);
    selectTool(defaults.tool);
    setLibraryOpen(false);
    setDemandOpen(false);
    showNotice("Parameter übernommen");
  };
  /** Tool settings of an element kind (or the active tool): its window where one exists. */
  // Settings window of every tool (docs/EINSTELLUNGSFENSTER.md): tool defaults from a double
  // click on the tool button, or exactly one element from a double click on it.
  // Exactly one settings window at a time (user decision 31.10.2026): every tool, also roof and
  // room, opens through this state, so a new window replaces the previous one.
  const [settingsWindow, setSettingsWindow] = useState<
    | { mode: "tool"; tool: ToolId; section?: string | undefined }
    | { mode: "element"; target: NonNullable<Selection> }
    | null
  >(null);
  const roofSettingsOpen = settingsWindow?.mode === "tool" && settingsWindow.tool === "roof";
  const roomSettingsOpen = settingsWindow?.mode === "tool" && settingsWindow.tool === "room";
  const roomSettingsSection = settingsWindow?.mode === "tool" ? settingsWindow.section : undefined;
  /** Tools whose defaults live in the shared settings window (E1); roof and room keep theirs. */
  const SETTINGS_TOOLS: Partial<Record<ToolId, string>> = {
    wall: "Wand",
    column: "Stütze",
    library: "Bibliothek",
    railing: "Geländer",
    roofWindow: "Dachflächenfenster",
    stair: "Treppe",
    section: "Schnitt",
    elevation: "Ansicht",
    dimension: "Maßkette",
    text: "Text",
    window: "Fenster",
    door: "Tür",
    slab: "Decke",
    slabOpening: "Deckendurchbruch",
    hatch: "Schraffur",
    line: "Linie",
    drawing: "Zeichnung",
    underlay: "Bildunterlage",
  };
  const openToolDefaults = (owner: ToolId) => {
    setLibraryOpen(false);
    if (owner === "roof" || owner === "room" || SETTINGS_TOOLS[owner])
      return setSettingsWindow({ mode: "tool", tool: owner });
    propertiesRef.current?.focus();
  };
  const openElementSettings = (target: NonNullable<Selection>) => {
    // From a drawing tool: drop the point the double click just set and switch to selecting.
    if (tool !== "select") {
      cancelInteraction();
      setTool("select");
    }
    if (!selections.some((s) => s.kind === target.kind && s.id === target.id))
      selectElement(target);
    setDemandOpen(false);
    setContextMenu(null);
    setSettingsWindow({ mode: "element", target });
  };
  /** Defaults fields of wall, window and door: the same set in the bar and in the window. */
  const toolFields = (owner: ToolId, place: "bar" | "window" = "bar") =>
    owner === "wall" ? (
      <WallDrawingFields
        project={project}
        value={toolDefaults.wall}
        onChange={(values) => {
          // Per run of the tool (docs/ANPASSUNGSLISTE.md, 2): a start point alone takes the new
          // values; with walls set the run ends, and its unconfirmed walls go with it.
          if (activeChain?.wallIds.length) cancelInteraction();
          else if (activeChain) setWallChain({ ...activeChain, defaults: values });
          toolDefaults.setWall(values);
        }}
      />
    ) : owner === "text" ? (
      <TextFields
        value={toolDefaults.text}
        onChange={toolDefaults.setText}
        layers={project.layers}
        denominator={planDenominator(project)}
      />
    ) : owner === "dimension" ? (
      <DimensionToolFields
        value={toolDefaults.dimension}
        onChange={(values) => {
          setDimensionDraft(null);
          toolDefaults.setDimension(values);
        }}
        layers={project.layers}
        step={place === "bar" && dimensionDraft?.line ? "points" : "line"}
        onAuto={(scope) => {
          const storey = storeyOf(project);
          setDimensionDraft(null);
          setCommandSubmit({
            request: {
              command: "dimension.auto",
              params: scope === "storey" ? { storey: storey.id } : {},
            },
            text: scope === "storey" ? `${storey.name} bemaßen` : "Gebäude bemaßen",
            nonce: Date.now(),
          });
        }}
        onRule={() => setDimensionRuleOpen(true)}
      />
    ) : owner === "section" ? (
      <SectionFields
        value={sectionDefaults}
        onChange={setSectionDefaults}
        next={nextSectionLabel(project, sectionDefaults)}
        denominator={planDenominator(project)}
      />
    ) : owner === "elevation" ? (
      <SectionFields
        value={elevationDefaults}
        onChange={setElevationDefaults}
        next={nextSectionLabel(project, elevationDefaults, "elevation")}
        denominator={planDenominator(project)}
        onFourElevations={() => {
          try {
            dispatchEditing({
              type: "project",
              project: addFourElevations(
                project,
                () => `section-${crypto.randomUUID()}`,
                elevationDefaults,
              ),
            });
            setModelError("");
            showNotice("Vier Ansichten erzeugt");
          } catch (error) {
            setModelError(error instanceof Error ? error.message : "Ansichten nicht möglich.");
          }
        }}
      />
    ) : owner === "stair" ? (
      <StairFields
        value={toolDefaults.stair}
        onChange={toolDefaults.setStair}
        layers={project.layers}
        storeyHeight={storeyOf(project).height ?? null}
      />
    ) : owner === "underlay" ? (
      <div className="flex flex-wrap items-end gap-3">
        {imageTool.dxf.summary ? (
          <DxfToolFields
            summary={imageTool.dxf.summary}
            value={imageTool.dxf.options}
            onChange={imageTool.dxf.setOptions}
            onPdfPage={(page) => void imageTool.dxf.choosePdfPage(page)}
          />
        ) : (
          <UnderlayToolFields
            value={imageTool.defaults}
            onChange={imageTool.setDefaults}
            pixels={imageTool.pixels}
            fileDpi={imageTool.fileDpi}
            pdf={imageTool.pdf}
            thumbnails={imageTool.thumbnails}
            onPdfChange={(change) => void imageTool.choosePdf(change)}
            busy={imageTool.busy}
            onPick={place === "bar" ? () => imageInput.current?.click() : undefined}
          />
        )}
        {place === "bar" && (
          <span role="status" className="text-xs text-muted-foreground">
            {imageTool.busy
              ? imageTool.pdf
                ? "PDF-Seite wird gerastert…"
                : "Datei wird gelesen…"
              : imageTool.error ||
                (imageTool.active
                  ? imageTool.dxf.summary?.pdf
                    ? "Obere linke Ecke des Blatts anklicken · Esc: Abbruch"
                    : imageTool.dxf.options.keepCoordinates && imageTool.dxf.summary
                      ? "Klicken übernimmt die DXF an ihren Koordinaten · Esc: Abbruch"
                      : "Obere linke Ecke anklicken · Esc: Abbruch"
                  : "Bild oder PDF wählen · Esc: Ende")}
          </span>
        )}
        {place === "bar" && imageTool.dxf.scanFile && !imageTool.busy && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const file = imageTool.dxf.scanFile;
              if (file) void imageTool.begin(file);
            }}
          >
            Als Bildunterlage einfügen
          </Button>
        )}
      </div>
    ) : owner === "terrain" ? (
      <div className="flex flex-wrap items-end gap-3">
        <TerrainFields
          value={toolDefaults.terrain}
          onChange={toolDefaults.setTerrain}
          layers={project.layers}
        />
        {place === "bar" && (
          <span role="status" className="text-xs text-muted-foreground">
            {terrainNow
              ? "Klick setzt einen Höhenpunkt mit der eingestellten Höhe · Esc: Ende"
              : "Umriss zeichnen · Klick auf den ersten Punkt schließt · Esc: Abbruch"}
          </span>
        )}
      </div>
    ) : owner === "railing" ? (
      <div className="flex flex-wrap items-end gap-3">
        <RailingFields
          value={toolDefaults.railing}
          onChange={toolDefaults.setRailing}
          layers={project.layers}
        />
        {place === "bar" && (
          <span role="status" className="text-xs text-muted-foreground">
            Punkte setzen · Doppelklick oder Enter beendet · Esc: Abbruch
          </span>
        )}
      </div>
    ) : owner === "roofWindow" ? (
      <div className="flex flex-wrap items-end gap-3">
        <RoofWindowFields
          value={toolDefaults.roofWindow}
          onChange={toolDefaults.setRoofWindow}
          layers={project.layers}
        />
        {place === "bar" && (
          <span role="status" className="text-xs text-muted-foreground">
            In ein Dach klicken: Mitte des Fensters · parallel zur Traufe
          </span>
        )}
      </div>
    ) : owner === "library" ? (
      <ObjectFields
        key={toolDefaults.object.catalogId}
        value={toolDefaults.object}
        onChange={toolDefaults.setObject}
        onCatalog={() => setLibraryOpen(true)}
        layers={project.layers}
        materials={projectMaterials(project)}
        compact={place === "bar"}
      />
    ) : owner === "column" ? (
      <ColumnFields
        value={toolDefaults.column}
        onChange={toolDefaults.setColumn}
        layers={project.layers}
      />
    ) : owner === "window" ? (
      <WindowPlacementFields
        layers={project.layers}
        value={windowTool.dimensions}
        onChange={windowTool.setDimensions}
        error={windowTool.error}
        precision={windowTool.precision}
        onPrecision={windowTool.setPrecision}
        pickingHost={windowTool.pickingHost}
        choosingSide={windowTool.choosingSide}
      />
    ) : owner === "door" ? (
      <DoorPlacementFields
        layers={project.layers}
        value={doorTool.dimensions}
        onChange={doorTool.setDimensions}
        error={doorTool.error}
        precision={doorTool.precision}
        onPrecision={doorTool.setPrecision}
        pickingHost={doorTool.pickingHost}
        choosingSide={doorTool.choosingSide}
      />
    ) : owner === "slabOpening" ? (
      <SlabOpeningToolFields
        construction={openingCircle ? "circle" : hatchConstruction}
        onConstruction={(construction) => {
          cancelInteraction();
          setOpeningCircle(construction === "circle");
          if (construction !== "circle") setHatchConstruction(construction);
        }}
      />
    ) : owner === "slab" ? (
      <SlabToolFields
        construction={hatchConstruction}
        onConstruction={(construction) => {
          cancelInteraction();
          setHatchConstruction(construction);
        }}
        value={toolDefaults.slab}
        onChange={toolDefaults.setSlab}
      />
    ) : owner === "hatch" ? (
      <section aria-label="Schraffurwerkzeug" className="flex flex-wrap items-end gap-3">
        <ConstructionPicker
          label="Schraffur-Erstellung"
          options={["polygon", "diagonal", "side-height", "boundary"] as const}
          value={hatchConstruction}
          onValue={(construction) => {
            cancelInteraction();
            setHatchConstruction(construction);
          }}
        />
        {/* Order of docs/EIGENSCHAFTENLEISTE.md: creation, layer, look. */}
        <label className="text-xs">
          Ebene
          <select
            aria-label="Schraffur-Zielebene"
            className="block h-8 rounded border bg-background"
            value={toolDefaults.hatch.layerId}
            onChange={(e) =>
              toolDefaults.setHatch({ ...toolDefaults.hatch, layerId: e.target.value })
            }
          >
            {project.layers.map((layer) => (
              <option key={layer.id} value={layer.id}>
                {layer.name}
              </option>
            ))}
          </select>
        </label>
        <HatchPatternFields
          project={project}
          value={toolDefaults.hatch.patternDefinition}
          onChange={(patternDefinition) =>
            toolDefaults.setHatch({ ...toolDefaults.hatch, patternDefinition })
          }
        />
        <HatchRotationField
          enabled={!!toolDefaults.hatch.patternDefinition}
          value={toolDefaults.hatch.patternRotation ?? 0}
          onChange={(patternRotation) =>
            toolDefaults.setHatch({ ...toolDefaults.hatch, patternRotation })
          }
        />
        <HatchSizeFields
          definition={toolDefaults.hatch.patternDefinition}
          value={toolDefaults.hatch.patternSize ?? { mode: "model" }}
          context={viewContext.scale}
          onChange={(patternSize) => toolDefaults.setHatch({ ...toolDefaults.hatch, patternSize })}
        />
        <HatchFillFields
          value={hatchFill}
          onChange={(fill) => toolDefaults.setHatch({ ...toolDefaults.hatch, fill })}
        />
        <HatchPaintFields
          label="Hintergrund"
          value={toolDefaults.hatch.background}
          onChange={(background) => toolDefaults.setHatch({ ...toolDefaults.hatch, background })}
        />
        <HatchPaintFields
          label="Kontur"
          value={toolDefaults.hatch.contour}
          onChange={(contour) => toolDefaults.setHatch({ ...toolDefaults.hatch, contour })}
        />
        {/* Only hatches of the model take area off rooms, not those on layouts or title blocks. */}
        {!space && (
          <HatchDeductionFields
            value={toolDefaults.hatch.areaDeduction}
            onChange={(areaDeduction) => {
              const { areaDeduction: _previous, ...rest } = toolDefaults.hatch;
              toolDefaults.setHatch(areaDeduction ? { ...rest, areaDeduction } : rest);
            }}
          />
        )}
        {place === "bar" && (
          <>
            <span className="text-xs">
              {hatchConstruction === "polygon"
                ? `${pathPoints.length} Punkte · Doppelklick schließt`
                : hatchConstruction === "boundary"
                  ? "In ein geschlossenes Polygon klicken"
                  : hatchConstruction === "diagonal"
                    ? "Zwei gegenüberliegende Ecken anklicken"
                    : "Zwei Seitenpunkte, danach Höhe anklicken"}{" "}
              · Esc verwirft
            </span>
            <Button size="sm" variant="ghost" onClick={() => selectTool("select")}>
              Zeichnen abbrechen
            </Button>
          </>
        )}
      </section>
    ) : owner === "drawing" ? (
      <DrawingToolFields
        documents={(realProject.drawingDocuments ?? []).map((doc) => ({
          id: doc.id,
          label: `${doc.name} · 1:${doc.denominator}`,
          placeable: !!drawingSource(doc.id),
        }))}
        layers={project.layers}
        value={toolDefaults.drawing}
        onChange={(value) => {
          toolDefaults.setDrawing(value);
          // A section chosen for placing keeps its frame from now on (ZW5).
          if (value.documentId) fitSectionFrame(value.documentId);
        }}
      />
    ) : owner === "line" ? (
      <section aria-label="Linienwerkzeug" className="flex flex-wrap items-end gap-3">
        <label className="text-xs">
          Zeichenmodus
          <select
            aria-label="Zeichenmodus"
            className="block rounded border bg-background p-1"
            value={lineKind}
            onChange={(e) => {
              setLineKind(e.target.value as "line" | "polyline");
              setPathPoints([]);
              setModelError("");
            }}
          >
            <option value="line">Linie</option>
            <option value="polyline">Polylinie</option>
          </select>
        </label>
        {/* Order of docs/EIGENSCHAFTENLEISTE.md: creation, layer, look, specific. */}
        <label className="text-xs">
          Ebene
          <select
            aria-label="Linien-Zielebene"
            className="block h-8 rounded border bg-background"
            value={toolDefaults.line.layerId}
            onChange={(e) =>
              toolDefaults.setLine({ ...toolDefaults.line, layerId: e.target.value })
            }
          >
            {project.layers.map((layer) => (
              <option key={layer.id} value={layer.id}>
                {layer.name}
              </option>
            ))}
          </select>
        </label>
        <LineStyleFields
          value={lineAppearance}
          onChange={(appearance) => toolDefaults.setLine({ ...toolDefaults.line, ...appearance })}
        />
        <label className="text-xs">
          Hover-Referenz
          <select
            aria-label="Hover-Verweildauer"
            className="block rounded border bg-background p-1"
            value={hoverDwellMs}
            onChange={(e) => setHoverDwellMs(Number(e.target.value))}
          >
            <option value={200}>0,2 Sekunden</option>
            <option value={400}>0,4 Sekunden</option>
            <option value={600}>0,6 Sekunden</option>
            <option value={1000}>1 Sekunde</option>
          </select>
        </label>
        {place === "bar" && (
          <>
            <span className="text-xs">{pathPoints.length} Punkte · Esc verwirft</span>
            {lineKind === "polyline" && (
              <span className="text-xs">
                Doppelklick zum Abschließen · Enter im Feld: nächster Punkt · Enter im Grundriss:
                Abschluss
              </span>
            )}
            <Button size="sm" variant="ghost" onClick={() => selectTool("select")}>
              Zeichnen abbrechen
            </Button>
          </>
        )}
      </section>
    ) : null;
  /** Right click "Werkzeugeinstellungen…": on an element its own window, else the window of
   * the active tool. */
  const openToolSettings = (target: NonNullable<Selection> | null) => {
    if (target) return openElementSettings(target);
    openToolDefaults(tool);
  };
  // Trimming walls at a roof (docs/TRIMMEN_L04B.md, L04b): walls and exactly one roof selected,
  // then confirm. Shared by the right-click menu and the Modify menu.
  const [trimConfirm, setTrimConfirm] = useState<{ wallIds: string[]; roofId: string } | null>(
    null,
  );
  const trimRequest = (): { wallIds: string[]; roofId: string } | string => {
    const walls = selections.filter((s) => s.kind === "wall");
    const roofs = selections.filter((s) => s.kind === "roof");
    if (!walls.length || roofs.length !== 1) return "Wände und genau ein Dach auswählen.";
    if (walls.length + roofs.length !== selections.length)
      return "Nur Wände und ein Dach auswählen.";
    if (!canEditSelection) return "Gerade nicht möglich.";
    return { wallIds: walls.map((w) => w.id), roofId: roofs[0]!.id };
  };
  const trimmedSelection = () => {
    const ids = new Set(selections.filter((s) => s.kind === "wall").map((s) => s.id));
    return project.storeys.flatMap((s) =>
      s.walls.filter((w) => ids.has(w.id) && w.roofTrim).map((w) => w.id),
    );
  };
  const askTrim = () => {
    const request = trimRequest();
    if (typeof request === "string") return setModelError(request);
    setTrimConfirm(request);
  };
  const confirmTrim = () => {
    const request = trimConfirm;
    setTrimConfirm(null);
    if (!request) return;
    try {
      dispatchEditing({
        type: "project",
        project: trimWallsToRoof(project, request.wallIds, request.roofId),
      });
      showNotice(
        `${request.wallIds.length} ${request.wallIds.length === 1 ? "Wand" : "Wände"} getrimmt`,
      );
      setModelError("");
    } catch (error) {
      setModelError(error instanceof Error ? error.message : "Trimmen nicht möglich.");
    }
  };
  const untrimSelected = () => {
    const ids = trimmedSelection();
    if (!ids.length) return setModelError("Keine getrimmte Wand ausgewählt.");
    try {
      dispatchEditing({ type: "project", project: untrimWalls(project, ids) });
      showNotice("Trimmung aufgehoben");
      setModelError("");
    } catch (error) {
      setModelError(error instanceof Error ? error.message : "Aufheben nicht möglich.");
    }
  };
  /** "Strg+E | + Kopie: Strg+E+Strg": the command, then with the copy switch pressed after it. */
  const transformHint = (command: "move" | "rotate" | "mirror") => {
    const keys = resolvedHotkeys(project.hotkeys);
    const key = hotkeyLabel(keys[command]);
    return `${key} | + Kopie: ${key}+${hotkeyLabel(keys["copy-toggle"])}`;
  };
  const contextEntries = (target: NonNullable<Selection> | null): ContextMenuEntry[] => {
    const none = selections.length === 0 ? "Keine Auswahl." : false;
    const single = target ?? (selections.length === 1 ? selections[0]! : null);
    return [
      {
        id: "move",
        icon: Move,
        label: "Bewegen",
        shortcut: transformHint("move"),
        disabled:
          (!none && !canEditSelection && "Gerade nicht möglich.") ||
          (mode === "3D" && "Nur im Grundriss."),
        run: () => commandShortcut.current?.("move"),
      },
      {
        id: "rotate",
        icon: RotateCw,
        label: "Drehen",
        shortcut: transformHint("rotate"),
        disabled:
          (!none && !canEditSelection && "Gerade nicht möglich.") ||
          (mode === "3D" && "Nur im Grundriss."),
        run: () => commandShortcut.current?.("rotate"),
      },
      {
        id: "mirror",
        icon: FlipHorizontal2,
        label: "Spiegeln",
        shortcut: transformHint("mirror"),
        disabled:
          (!none && !canEditSelection && "Gerade nicht möglich.") ||
          (mode === "3D" && "Nur im Grundriss."),
        run: () => commandShortcut.current?.("mirror"),
      },
      "separator",
      {
        id: "cut",
        icon: Scissors,
        label: "Ausschneiden",
        shortcut: "Strg+X",
        disabled: none || (!canEditSelection && "Gerade nicht möglich."),
        run: () => copySelected(true),
      },
      {
        id: "copy",
        icon: Copy,
        label: "Kopieren",
        shortcut: "Strg+C",
        disabled: none,
        run: () => copySelected(),
      },
      {
        id: "paste",
        icon: ClipboardPaste,
        label: "Einfügen",
        shortcut: "Strg+V",
        disabled: clipboard.current ? false : "Zwischenablage ist leer.",
        run: pasteFromClipboard,
      },
      {
        id: "delete",
        icon: Trash2,
        label: selections.length > 1 ? "Auswahl löschen" : "Löschen",
        shortcut: "Entf",
        danger: true,
        disabled: none || (!canEditSelection && "Gerade nicht möglich."),
        run: deleteSelection,
      },
      "separator",
      {
        id: "pickup",
        icon: Pipette,
        label: "Parameter übernehmen (Pipette)",
        disabled: single ? false : "Ein Element auswählen.",
        run: () => single && pickupFrom(single),
      },
      {
        id: "similar",
        icon: ScanSearch,
        label: "Ähnliche auswählen",
        disabled:
          (filterPlace.kind !== "plan" && "Nur im Grundriss.") ||
          (single ? false : "Ein Element auswählen."),
        run: () =>
          single &&
          selectMany(
            filterElements(
              project,
              visibility,
              { kind: "storey" },
              similarCriteria(project, single),
            ),
          ),
      },
      {
        id: "tool-settings",
        icon: Settings2,
        label: "Werkzeugeinstellungen…",
        run: () => openToolSettings(target),
      },
      "separator",
      (() => {
        const request = trimRequest();
        return {
          id: "trim",
          icon: Crop,
          label: "Trimmen…",
          disabled: typeof request === "string" ? request : false,
          run: askTrim,
        };
      })(),
      {
        id: "untrim",
        icon: Unlink,
        label: "Trimmung aufheben",
        disabled: trimmedSelection().length ? false : "Keine getrimmte Wand ausgewählt.",
        run: untrimSelected,
      },
      {
        id: "order",
        icon: Layers,
        label: "Darstellungsreihenfolge",
        submenu: (["front", "forward", "backward", "back", "reset"] as const).map((step) => ({
          id: `order-${step}`,
          label: DISPLAY_ORDER_LABELS[step],
          disabled:
            none ||
            (!canEditSelection && "Gerade nicht möglich.") ||
            (!canChangeDisplayOrder(project, selections, step) && "Liegt schon so."),
          run: () => {
            try {
              const next = changeDisplayOrder(project, selections, step);
              if (next === project) return;
              dispatchEditing({ type: "project", project: next });
              showNotice(DISPLAY_ORDER_LABELS[step]);
              setModelError("");
            } catch (error) {
              setModelError(error instanceof Error ? error.message : "Reihenfolge nicht änderbar.");
            }
          },
        })),
      },
    ];
  };
  const openContextMenu = (target: NonNullable<Selection> | null, x: number, y: number) => {
    // A right click on an unselected element selects it first, like a left click.
    if (target && !selections.some((s) => s.kind === target.kind && s.id === target.id))
      selectElement(target, { x, y });
    setDemandOpen(false);
    setContextMenu({ x, y, target });
  };
  // Shortcuts of the project (docs/TASTENKUERZEL.md, B1).
  const hotkeysNow = useRef(project.hotkeys);
  hotkeysNow.current = project.hotkeys;
  const commandShortcut = useRef<((command: "move" | "rotate" | "mirror") => void) | null>(null);
  commandShortcut.current = (command) => {
    if (transformActive || editSession) return;
    if (mode === "3D")
      return setModelError(
        command === "rotate"
          ? "Drehen nur im Grundriss."
          : command === "mirror"
            ? "Spiegeln nur im Grundriss."
            : "Bewegen per Tastenkürzel nur im Grundriss.",
      );
    // Command first (docs/ANPASSUNGSLISTE.md, 9c): nothing selected, so the next click on an
    // element picks it and its point. A multi-selection works on the set right away.
    if (!selections.length) {
      setTool("select");
      setArmedCommand(command);
      setModelError("");
      return showNotice(ARMED_HINTS[command]);
    }
    if (selections.some((s) => s.kind === "terrain"))
      return setModelError("Das Gelände wird über seine Griffe geändert.");
    setCopyMove(false);
    if (command === "move" && selection) return startEdit("move");
    try {
      setDemandOpen(false);
      if (command === "mirror") groupMirror.begin();
      else if (command === "rotate") groupRotate.begin();
      else groupMove.begin();
      setModelError("");
    } catch (error) {
      setModelError(
        error instanceof Error
          ? error.message
          : command === "mirror"
            ? "Spiegeln nicht möglich."
            : command === "rotate"
              ? "Drehen nicht möglich."
              : "Bewegung nicht möglich.",
      );
    }
  };
  // The picked element is selected: start its command at the clicked point, then hand the point
  // to the step that asks for it (base point, pivot, first axis point).
  const runArmedPick = useRef<() => void>(() => undefined);
  runArmedPick.current = () => {
    const picked = armedPick.current;
    if (!picked) return;
    if (!transformActive) {
      if (!selections.length) return;
      setDemandOpen(false);
      setCopyMove(false);
      try {
        if (picked.command === "move") {
          armedPick.current = null;
          groupMove.begin(picked.point);
        } else if (picked.command === "rotate") groupRotate.begin();
        else groupMirror.begin();
      } catch (error) {
        armedPick.current = null;
        setModelError(error instanceof Error ? error.message : "Nicht möglich.");
      }
      return;
    }
    armedPick.current = null;
    if (picked.command === "rotate") groupRotate.pickPivot(picked.point);
    if (picked.command === "mirror") groupMirror.pickOrigin(picked.point);
  };
  useEffect(() => runArmedPick.current(), [selections, transformActive]);
  const copyToggleShortcut = useRef<(() => boolean) | null>(null);
  copyToggleShortcut.current = () => {
    if (!transformActive) return false;
    setCopyMove((on) => !on);
    return true;
  };
  // Strg+A (docs/FILTER.md): every visible element of the working storey, in the plan only.
  const selectAllShortcut = useRef<(() => boolean) | null>(null);
  selectAllShortcut.current = () => {
    if (filterPlace.kind !== "plan" || editSession || transformActive) return false;
    selectMany(filterElements(project, visibility, { kind: "storey" }, NO_CRITERIA));
    return true;
  };
  const clipboardShortcut = useRef<((key: string) => boolean) | null>(null);
  clipboardShortcut.current = (key) => {
    if (key === "v" && clipboard.current && !editSession && !transformActive) {
      pasteFromClipboard();
      return true;
    }
    if (!canEditSelection || !selections.length) return false;
    if (key === "c") copySelected();
    else if (key === "x") copySelected(true);
    else return false;
    return true;
  };

  // On-demand menu and length/angle input remember where the user moved them, also after a
  // reload (decision P1); until then they open beside the cursor.
  const {
    pinned: pinnedDemand,
    pin: pinDemand,
    unpin: unpinDemand,
  } = useRememberedPosition(DEMAND_MENU_KEY);
  const {
    pinned: pinnedInput,
    pin: pinInput,
    unpin: unpinInput,
  } = useRememberedPosition(PRECISION_INPUT_KEY);

  const changeProject = (next: Project, selected: Selection) => {
    if (referenceSelection.selecting) return;
    dispatchEditing({ type: "project", project: next });
    showSelection(selected);
    selectCommitted(next, selected);
    showNotice("Model updated");
  };

  const saveProject = () => {
    setExportMessage("");
    if (desktopFile.available) {
      void desktopFile.save();
      return;
    }
    try {
      const { filename } = requestProjectDownload(realProject, browserProjectDownload);
      fileState.markSaved(realProject);
      setExportMessage(
        `Download angefordert: ${filename} · Speicherung auf dem Datenträger nicht bestätigt. Noch nicht übernommene Eingaben sind nicht enthalten.`,
      );
      setModelError("");
    } catch {
      setModelError("Projekt konnte nicht exportiert werden. Das Modell bleibt erhalten.");
    }
  };

  // Ctrl+S / Cmd+S saves, with Shift "Speichern unter" on the desktop (docs/DESKTOP.md). In the
  // browser it requests the download instead of the browser saving the page.
  const saveKeys = useRef({ save: saveProject, saveAs: desktopFile.saveAs, desktop: false });
  useEffect(() => {
    saveKeys.current = {
      save: saveProject,
      saveAs: desktopFile.saveAs,
      desktop: desktopFile.available,
    };
  });
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.key.toLowerCase() !== "s")
        return;
      event.preventDefault();
      if (event.repeat) return;
      const keys = saveKeys.current;
      if (event.shiftKey && keys.desktop) void keys.saveAs();
      else keys.save();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  /**
   * Desktop: open through the system dialog or the recent list; then the same preparation.
   * `direct` (a project chosen in the client, docs/CLIENT.md CL4) loads at once unless the file
   * needs a word first (renamed rooms, large pictures); then the usual question appears.
   */
  const openDesktopProject = async (
    request: () => Promise<{
      path: string;
      name: string;
      size: number;
      text: string;
    } | null>,
    direct = false,
  ) => {
    if (readingFile) return;
    setReadingFile(true);
    setExportMessage("");
    setModelError("");
    try {
      const opened = await request();
      if (!opened) return;
      setPendingFile(null);
      const prepared = await prepareProjectOpen({
        name: opened.name,
        size: opened.size,
        text: async () => opened.text,
      });
      if (direct && !prepared.renamedRooms?.length && !rasterBudgetWarning(prepared.project)) {
        setLoadSource("file");
        desktopFile.setPath(opened.path);
        dispatchEditing({ type: "load-project", project: prepared.project });
        return;
      }
      setPendingFile({ ...prepared, path: opened.path });
    } catch (error) {
      setModelError(
        error instanceof Error ? error.message : "Projektdatei konnte nicht gelesen werden.",
      );
    } finally {
      setReadingFile(false);
    }
  };

  // Client (docs/CLIENT.md, CL4): the program window starts with what was chosen there, once.
  const [ifcStartOpen, setIfcStartOpen] = useState(false);
  const openFromClient = useRef(openDesktopProject);
  useEffect(() => {
    openFromClient.current = openDesktopProject;
  });
  useEffect(() => {
    const start = desktopBridge()?.start;
    if (!start) return;
    let active = true;
    void start.take().then((result) => {
      if (!active) return;
      if (!result.ok) {
        setModelError(`Projekt aus dem Startfenster nicht geöffnet: ${result.error}`);
        return;
      }
      const taken = result.value;
      if (taken?.kind === "file") void openFromClient.current(async () => taken.file, true);
      else if (taken?.kind === "recovery") setRecoveryOpen(true);
      else if (taken?.kind === "ifc") setIfcStartOpen(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const openProjectFile = async (file: File) => {
    if (readingFile) return;
    setReadingFile(true);
    setPendingFile(null);
    setExportMessage("");
    setModelError("");
    try {
      setPendingFile(await prepareProjectOpen(file));
    } catch (error) {
      setModelError(
        error instanceof Error ? error.message : "Projektdatei konnte nicht gelesen werden.",
      );
    } finally {
      setReadingFile(false);
    }
  };

  const finishPath = (points = pathPoints, base = drawingBase) => {
    if (tool === "terrain") {
      try {
        if (base !== project)
          throw new Error("Das Modell wurde geändert. Zeichnen erneut beginnen.");
        const { height, ...values } = toolDefaults.terrain;
        dispatchEditing({
          type: "project",
          project: addTerrain(project, {
            id: `terrain-${crypto.randomUUID()}`,
            outline: points.map((p) => ({ x: p.x, y: p.y, z: height })),
            ...values,
          }),
        });
        setModelError("");
        showNotice("Gelände gesetzt · jetzt Höhenpunkte klicken");
      } catch (error) {
        setModelError(readableError(error, "Geländeumriss prüfen: ohne Kreuzungen."));
      }
      setPathPoints([]);
      setDrawingBase(null);
      return;
    }
    // Railing (docs/GELAENDER.md, G2): a model element along the drawn line, one undo step.
    if (tool === "railing") {
      try {
        if (base !== project)
          throw new Error("Das Modell wurde geändert. Zeichnen erneut beginnen.");
        const id = `railing-${crypto.randomUUID()}`;
        dispatchEditing({
          type: "project",
          project: addRailing(project, { id, points, ...railingValues(toolDefaults.railing) }),
        });
        setModelError("");
        showNotice("Geländer gesetzt");
      } catch (error) {
        setModelError(
          error instanceof Error && !error.message.startsWith("[")
            ? error.message
            : "Geländer prüfen: mindestens zwei Punkte, kein Abschnitt kürzer als 1 cm.",
        );
      }
      setPathPoints([]);
      setDrawingBase(null);
      return;
    }
    try {
      const kind =
        tool === "hatch"
          ? "hatch"
          : tool === "slab"
            ? "slab"
            : tool === "slabOpening"
              ? "slabOpening"
              : tool === "roof"
                ? "roof"
                : tool === "room"
                  ? "room"
                  : "line";
      const id = `${kind === "slabOpening" ? "slab-opening" : kind}-${crypto.randomUUID()}`;
      changeProject(
        createDrawing(
          base!,
          project,
          id,
          tool === "hatch"
            ? {
                kind: "hatch",
                points,
                ...toolDefaults.hatch,
                ...(space ? { areaDeduction: undefined } : {}),
              }
            : tool === "slab"
              ? { kind: "slab", points, ...toolDefaults.slab }
              : tool === "slabOpening"
                ? circleTool
                  ? {
                      kind: "slabOpening",
                      circle: {
                        center: points[0]!,
                        diameter:
                          2 * Math.hypot(points[1]!.x - points[0]!.x, points[1]!.y - points[0]!.y),
                      },
                    }
                  : { kind: "slabOpening", points }
                : tool === "room"
                  ? {
                      kind: "room",
                      points,
                      ...(toolDefaults.room.name.trim()
                        ? { name: toolDefaults.room.name.trim() }
                        : {}),
                      ...(toolDefaults.room.floorBuildUpEnabled
                        ? { floorBuildUp: toolDefaults.room.floorBuildUp }
                        : {}),
                      ...(isDefaultHeightLineList(toolDefaults.room.heightLines)
                        ? {}
                        : { heightLines: toolDefaults.room.heightLines }),
                      ...(toolDefaults.room.areaUse === "living"
                        ? {}
                        : { livingArea: { use: toolDefaults.room.areaUse } }),
                      layerId: toolDefaults.room.layerId,
                    }
                  : tool === "roof"
                    ? {
                        kind: "roof",
                        points,
                        referenceLine: roofLine!,
                        rise: roofRise!,
                        ...toolDefaults.roof,
                      }
                    : {
                        kind: "line",
                        lineKind,
                        points,
                        appearance: lineAppearance,
                        layerId: toolDefaults.line.layerId,
                      },
          viewContext.binding,
        ),
        { kind, id },
      );
      setRoofLine(null);
      setRoofRise(null);
    } catch (error) {
      setModelError(
        tool === "roof" || tool === "room"
          ? roofErrorMessage(error)
          : tool === "slabOpening"
            ? error instanceof Error && !error.message.startsWith("[")
              ? error.message
              : "Deckendurchbruch prüfen: mindestens drei Eckpunkte ohne Kreuzungen, ganz innerhalb einer Decke."
            : tool === "slab"
              ? readableError(
                  error,
                  "Decke prüfen: mindestens drei verschiedene Eckpunkte ohne Kreuzungen.",
                )
              : tool === "hatch"
                ? readableError(
                    error,
                    "Schraffur prüfen: mindestens drei verschiedene Eckpunkte ohne Kreuzungen.",
                  )
                : "Linie benötigt unterschiedliche Punkte und eine Strichstärke von 0,05 bis 2 mm.",
      );
    }
  };

  /** The readable German message of a refused roof, also from a schema (Zod) issue list. */
  const roofErrorMessage = (error: unknown) =>
    readableError(error, "Dach prüfen: Umriss ohne Kreuzungen, passende Abschlüsse.");
  const readableError = (error: unknown, fallback: string) => {
    if (!(error instanceof Error)) return fallback;
    if (!error.message.startsWith("[")) return error.message;
    try {
      return (JSON.parse(error.message) as { message?: string }[])[0]?.message ?? fallback;
    } catch {
      return fallback;
    }
  };

  /** Places the typed text; empty content just closes the editor. */
  const commitText = () => {
    const draft = textDraft;
    setTextDraft(null);
    if (!draft || !draft.content.trim()) return;
    const { content } = draft;
    try {
      dispatchEditing({
        type: "project",
        project: addText(project, {
          id: `text-${crypto.randomUUID()}`,
          position: draft.position,
          content,
          ...toolDefaults.text,
        }),
      });
      setModelError("");
      showNotice("Text gesetzt");
    } catch (error) {
      setModelError(error instanceof Error ? error.message : "Text nicht möglich.");
    }
  };
  /** Chain edits from the demand menu: the dimension tool runs on the existing chain. */
  const startChainEdit = (mode: "add" | "remove" | "line") => {
    const chain =
      selection?.kind === "dimension"
        ? storeyOf(project).dimensions?.find((d) => d.id === selection.id)
        : undefined;
    if (!chain) return;
    cancelInteraction();
    setDemandOpen(false);
    setTool("dimension");
    setMode("2D");
    const line =
      chain.orientation === "horizontal"
        ? { x: chain.points[0]!.x, y: chain.offset }
        : { x: chain.offset, y: chain.points[0]!.y };
    setDimensionDraft({
      line,
      points: chain.points.map((p) => ({ ...p })),
      lastAt: 0,
      edit: { id: chain.id, mode, orientation: chain.orientation, count: chain.points.length },
    });
    showNotice(
      mode === "add"
        ? "Neue Punkte anklicken · Doppelklick ins Leere oder Enter: übernehmen · Esc: abbrechen"
        : mode === "remove"
          ? "Den zu entfernenden Messpunkt anklicken · Esc: abbrechen"
          : "Neue Lage der Maßlinie anklicken · Esc: abbrechen",
    );
  };
  /** Back to selecting with the edited chain selected. */
  const endChainEdit = (next: Project, id: string, notice: string) => {
    dispatchEditing({ type: "project", project: next });
    setDimensionDraft(null);
    setTool("select");
    selectCommitted(next, { kind: "dimension", id });
    setModelError("");
    showNotice(notice);
  };
  /** Ends a running chain: the first click of the finishing double click is no point. */
  const finishDimension = () => {
    const draft = dimensionDraft;
    if (!draft?.line || referenceSelection.selecting) return;
    const points =
      draft.points.length > (draft.edit?.count ?? 0) && Date.now() - draft.lastAt < 600
        ? draft.points.slice(0, -1)
        : draft.points;
    if (draft.edit) {
      if (draft.edit.mode !== "add") return;
      if (points.length === draft.edit.count) {
        setDimensionDraft(null);
        setTool("select");
        return;
      }
      try {
        endChainEdit(
          updateDimension(project, draft.edit.id, { points }),
          draft.edit.id,
          `${points.length - draft.edit.count} Punkt(e) hinzugefügt`,
        );
      } catch (error) {
        setModelError(error instanceof Error ? error.message : "Punkte nicht möglich.");
      }
      return;
    }
    if (points.length < 2) {
      setModelError("Mindestens zwei Punkte für die Maßkette anklicken.");
      return;
    }
    const { orientation, layerId, terminator, units, textSize, extension } = toolDefaults.dimension;
    if (orientation === "height") return;
    try {
      dispatchEditing({
        type: "project",
        project: addDimension(project, {
          id: `dimension-${crypto.randomUUID()}`,
          orientation,
          offset: orientation === "horizontal" ? draft.line.y : draft.line.x,
          points,
          layerId,
          ...(terminator ? { terminator } : {}),
          // Without a unit of its own a new chain follows „Längen anzeigen als“ (ZR2).
          units: units ?? dimensionUnitsFor(numbers.lengthDisplay),
          ...(textSize ? { textSize } : {}),
          ...(extension ? { extension } : {}),
        }),
      });
      setDimensionDraft(null);
      setModelError("");
      showNotice("Maßkette erstellt");
    } catch (error) {
      setModelError(error instanceof Error ? error.message : "Maßkette nicht möglich.");
    }
  };
  /**
   * Kubatur (docs/AUTO_BEMASSUNG.md, PR-K2): while the preview of the automatic dimensioning is
   * open, a click on a wall takes it out of the building's hull or takes its face on the
   * clicked side in. The command runs again with the changed selection; "Übernehmen" stores it
   * with the chains (PR-D1). True when the preview is open, so the click starts no chain by hand.
   */
  const toggleKubaturWall = (point: Point): boolean => {
    if (
      !commandPreview ||
      commandPreview.base !== project ||
      commandPreview.command !== "dimension.auto"
    )
      return false;
    const storey = storeyOf(project);
    const scope = commandPreview.params["storey"];
    if (scope !== undefined && scope !== storey.id) return true;
    const hit = autoWallAt(storey, point, 0.3);
    if (!hit) return true;
    const SIDES = {
      bottom: "includeBottom",
      top: "includeTop",
      left: "includeLeft",
      right: "includeRight",
    } as const;
    // Without wall lists the preview shows the correction stored in the storey (PR-D1).
    const given =
      commandPreview.params["hull"] !== undefined ||
      ["exclude", ...Object.values(SIDES)].some((name) => commandPreview.params[name]);
    const stored = given ? undefined : storeyWallSelection(storey);
    const list = (name: string) =>
      given
        ? ((commandPreview.params[name] as readonly { id: string }[] | undefined) ?? []).map(
            (t) => t.id,
          )
        : name === "exclude"
          ? [...(stored?.excluded ?? [])]
          : (stored?.included ?? []).filter((i) => SIDES[i.side] === name).map((i) => i.wallId);
    let exclude = list("exclude");
    const include = Object.fromEntries(
      Object.values(SIDES).map((name) => [name, list(name)]),
    ) as Record<(typeof SIDES)[keyof typeof SIDES], string[]>;
    const included = Object.values(include).some((ids) => ids.includes(hit.wallId));
    const active = commandPreview.marks.some(
      (m) => m.storeyId === storey.id && m.target?.id === hit.wallId,
    );
    if (included)
      for (const name of Object.values(SIDES))
        include[name] = include[name].filter((id) => id !== hit.wallId);
    else if (active) exclude = [...exclude, hit.wallId];
    else if (exclude.includes(hit.wallId)) exclude = exclude.filter((id) => id !== hit.wallId);
    else include[SIDES[hit.side]] = [...include[SIDES[hit.side]], hit.wallId];
    const walls = (ids: string[]) => ids.map((id) => ({ kind: "wall" as const, id }));
    setCommandSubmit({
      request: {
        command: "dimension.auto",
        params: {
          ...(scope !== undefined ? { storey: scope } : {}),
          // Nothing left: the stored correction goes, too.
          ...(!exclude.length && Object.values(include).every((ids) => !ids.length)
            ? { hull: "reset" }
            : {}),
          ...(exclude.length ? { exclude: walls(exclude) } : {}),
          ...Object.fromEntries(
            Object.entries(include)
              .filter(([, ids]) => ids.length)
              .map(([name, ids]) => [name, walls(ids)]),
          ),
        },
      },
      text: commandSubmit?.text ?? commandPreview.title,
      nonce: Date.now(),
    });
    return true;
  };
  const drawPoint = (point: Point, candidate?: SnapCandidate | null, raw?: Point | null) => {
    setModelError("");
    // The side of the wall is where the pointer is, not where snapping put the point.
    if (tool === "dimension" && toggleKubaturWall(raw ?? point)) return;
    // A click on an automatic chain opens the preview of its storey again, with the stored
    // correction of the Kubatur (docs/AUTO_BEMASSUNG.md, PR-D1).
    if (
      tool === "dimension" &&
      !dimensionDraft &&
      autoDimensionAt(storeyOf(project), raw ?? point, 0.3)
    ) {
      const storey = storeyOf(project);
      setCommandSubmit({
        request: { command: "dimension.auto", params: { storey: storey.id } },
        text: `${storey.name} bemaßen`,
        nonce: Date.now(),
      });
      return;
    }
    // Dimension chain (docs/MASSKETTE.md): the first click places the dimension line, every
    // further click adds a measured point; a double click or Enter finishes.
    // Text tool (docs/TEXT.md): the click sets the insertion point; the editor opens there.
    if (tool === "text") {
      setTextDraft({ position: { ...point }, screen: { ...lastPointer.current }, content: "" });
      return;
    }
    // Tool „Zeichnung“ (docs/ZEICHNUNG.md, ZW2): the click sets the drawing's centre.
    if (tool === "drawing") {
      const source = drawingSource(toolDefaults.drawing.documentId);
      if (!source) return showNotice("Zuerst im Werkzeug ein Abbild wählen.");
      try {
        // The first drawing gives the title block its drawing name and scale (decision 3).
        const layout = layoutSpace?.layout;
        if (layout && !layout.documentId) {
          const action = {
            kind: "layout-settings" as const,
            id: layout.id,
            name: layout.name,
            folderId: layout.folderId,
            masterId: layout.masterId ?? null,
            ...(layout.sheet ? { sheet: layout.sheet } : {}),
            documentId: source.document.id,
          };
          dispatchEditing({ type: "layout", base: realProject, action });
        }
        dispatchEditing({
          type: "project",
          project: placeDrawing(project, {
            id: crypto.randomUUID(),
            documentId: source.document.id,
            position: { ...point },
            frame: source.framing,
            denominator: source.document.denominator,
            layerId: toolDefaults.drawing.layerId,
          }),
        });
        showNotice(`Zeichnung „${source.document.name}“ platziert`);
      } catch (error) {
        setModelError(error instanceof Error ? error.message : "Zeichnung nicht möglich.");
      }
      return;
    }
    if (tool === "dimension" && dimensionDraft?.edit && dimensionDraft.edit.mode !== "add") {
      const { id, mode, orientation } = dimensionDraft.edit;
      const chain = storeyOf(project).dimensions?.find((d) => d.id === id);
      if (!chain) return setDimensionDraft(null);
      try {
        if (mode === "line") {
          endChainEdit(
            updateDimension(project, id, {
              offset: orientation === "horizontal" ? point.y : point.x,
            }),
            id,
            "Maßlinie verschoben",
          );
          return;
        }
        const index = dimensionPointAt(chain, point, 0.3);
        if (index === null) {
          setModelError(
            "Keinen Messpunkt getroffen: auf einen Punkt oder sein Linienende klicken.",
          );
          return;
        }
        endChainEdit(
          updateDimension(project, id, { points: chain.points.filter((_, i) => i !== index) }),
          id,
          "Punkt entfernt",
        );
      } catch {
        setModelError(
          "Eine Maßkette braucht mindestens zwei verschiedene Punkte. Zum Entfernen die ganze Kette löschen.",
        );
      }
      return;
    }
    if (tool === "dimension" && toolDefaults.dimension.orientation === "height") {
      setModelError(
        "Höhenkoten im Schnitt- oder Ansichts-Tab setzen (Tab über den Navigator öffnen).",
      );
      return;
    }
    if (tool === "dimension") {
      setDimensionDraft((draft) =>
        draft?.line
          ? { ...draft, points: [...draft.points, { ...point }], lastAt: Date.now() }
          : { line: { ...point }, points: [], lastAt: 0 },
      );
      return;
    }
    if (tool === "terrain") {
      if (project.groundStoreyId !== storeyOf(project).id) {
        setModelError("Das Gelände im Erdgeschoss zeichnen.");
        return;
      }
      if (terrainNow) {
        try {
          dispatchEditing({
            type: "project",
            project: addTerrainPoint(project, {
              x: point.x,
              y: point.y,
              z: toolDefaults.terrain.height,
            }),
          });
          setModelError("");
          showNotice("Höhenpunkt gesetzt");
        } catch (error) {
          setModelError(readableError(error, "Höhenpunkt nicht möglich."));
        }
        return;
      }
    }
    // Section tool (docs/SCHNITT.md, SC2): click 1 start, click 2 end, click 3 the viewing side;
    // in any storey, the section belongs to the building.
    if (tool === "section" || tool === "elevation") {
      const elevation = tool === "elevation";
      const defaults = elevation ? elevationDefaults : sectionDefaults;
      if (!sectionStart) {
        setSectionStart({ x: point.x, y: point.y });
        setDemandPosition({ x: lastPointer.current.x + 16, y: lastPointer.current.y + 16 });
        return;
      }
      if (!sectionEnd) {
        if (Math.hypot(point.x - sectionStart.x, point.y - sectionStart.y) < 1e-6) {
          setModelError("Zweiter Klick: Ende der Schnittlinie, nicht auf den Anfang.");
          return;
        }
        setSectionEnd({ x: point.x, y: point.y });
        return;
      }
      try {
        const { name } = nextSectionLabel(project, defaults, elevation ? "elevation" : "section");
        dispatchEditing({
          type: "project",
          project: addSection(
            project,
            {
              id: `section-${crypto.randomUUID()}`,
              start: sectionStart,
              end: sectionEnd,
              look: sectionLookTo(sectionStart, sectionEnd, point),
              ...(elevation ? { kind: "elevation" as const } : {}),
            },
            defaults,
          ),
        });
        setSectionStart(null);
        setSectionEnd(null);
        showNotice(`${name} gesetzt`);
      } catch (error) {
        setModelError(error instanceof Error ? error.message : "Schnitt nicht möglich.");
      }
      return;
    }
    // Stair tool (docs/TREPPE.md, TR2/TR3): click 1 on the drawing axis, click 2 sets the run
    // direction and, by its distance, the length of the run (TR4: the tread follows, the riser
    // count stays with the height); for L and U click 3 the side of the turn.
    if (tool === "stair") {
      if (!stairStart) {
        setStairStart({ x: point.x, y: point.y });
        setDemandPosition({ x: lastPointer.current.x + 16, y: lastPointer.current.y + 16 });
        return;
      }
      const values = stairValues(toolDefaults.stair);
      const direction = stairDirection ?? stairDirectionTo(stairStart, point);
      if (direction === null) {
        setModelError("Zweiter Klick: Laufrichtung zeigen, nicht auf den Antritt.");
        return;
      }
      const drawn =
        stairDirection === null
          ? stairTreadForLength(
              values,
              storeyOf(project).height ?? null,
              Math.hypot(point.x - stairStart.x, point.y - stairStart.y),
            )
          : stairTread;
      if (values.shape !== "straight" && stairDirection === null) {
        setStairDirection(direction);
        setStairTread(drawn);
        return;
      }
      try {
        dispatchEditing({
          type: "project",
          project: addStair(project, {
            id: `stair-${crypto.randomUUID()}`,
            start: stairStart,
            direction,
            ...values,
            ...(drawn !== null ? { tread: drawn } : {}),
            ...(values.shape !== "straight"
              ? { turn: stairTurnTo(stairStart, direction, point) }
              : {}),
          }),
        });
        setStairStart(null);
        setStairDirection(null);
        setStairTread(null);
        showNotice("Treppe gesetzt");
      } catch (error) {
        setModelError(error instanceof Error ? error.message : "Treppe nicht möglich.");
      }
      return;
    }
    // Roof window tool: a click into a roof sets a window, centre on the point
    // (docs/DACHFLAECHENFENSTER.md, D2); the topmost roof under the point takes it.
    if (tool === "roofWindow") {
      const roof = (storeyOf(project).roofs ?? [])
        .filter((r) => visibleLayerTarget(project, visibility, { kind: "roof", id: r.id }))
        .filter((r) => polygonContains(r.points, point))
        .at(-1);
      if (!roof) {
        setModelError("Dachflächenfenster: in eine sichtbare Dachfläche klicken.");
        return;
      }
      try {
        dispatchEditing({
          type: "project",
          project: addRoofWindowAt(
            project,
            {
              id: `roof-window-${crypto.randomUUID()}`,
              roofId: roof.id,
              ...roofWindowValues(toolDefaults.roofWindow),
            },
            point,
          ),
        });
        setModelError("");
        showNotice("Dachflächenfenster gesetzt");
      } catch (error) {
        setModelError(
          error instanceof Error && !error.message.startsWith("[")
            ? error.message
            : "Dachflächenfenster nicht möglich.",
        );
      }
      return;
    }
    // Library tool: each click sets the chosen object, centre on the point (M1).
    if (tool === "library") {
      try {
        dispatchEditing({
          type: "project",
          project: addObject(project, {
            id: `object-${crypto.randomUUID()}`,
            position: { x: point.x, y: point.y },
            ...objectValues(toolDefaults.object),
          }),
        });
        showNotice(`${objectDefinition(toolDefaults.object.catalogId).name} gesetzt`);
      } catch (error) {
        setModelError(error instanceof Error ? error.message : "Objekt nicht möglich.");
      }
      return;
    }
    // Column tool: each click sets a column, centre on the point (docs/STUETZEN.md, P2).
    if (tool === "column") {
      try {
        dispatchEditing({
          type: "project",
          project: addColumn(project, {
            id: `column-${crypto.randomUUID()}`,
            position: { x: point.x, y: point.y },
            ...columnValues(toolDefaults.column),
          }),
        });
        showNotice("Stütze gesetzt");
      } catch (error) {
        setModelError(error instanceof Error ? error.message : "Stütze nicht möglich.");
      }
      return;
    }
    // Room by a click between walls (docs/ROOM_ELEMENT.md, R2).
    if (roomByWalls) {
      try {
        setDrawingBase(project);
        finishPath(enclosedRoomOutline(project, point), project);
      } catch (error) {
        setModelError(roofErrorMessage(error));
      }
      return;
    }
    // Roof phase 2: the click side of the reference line is the side the roof rises to.
    if (roofPhase === "side" && roofLine) {
      const { start, end } = roofLine;
      const side =
        (end.x - start.x) * (point.y - start.y) - (end.y - start.y) * (point.x - start.x);
      if (side === 0) setModelError("Neben die Bezugslinie klicken, auf die Seite des Anstiegs.");
      else setRoofRise(side > 0 ? "left" : "right");
      return;
    }
    if (areaTool && construction === "boundary") {
      const points = findHatchBoundary?.(point) ?? [];
      if (points.length) finishPath(points, project);
      else
        setModelError(
          "Keine geschlossene sichtbare Polygonkontur an dieser Stelle. In die Kontur klicken.",
        );
      return;
    }
    if (pathDrawing) {
      if (pathPoints.length === 0) {
        setDrawingBase(project);
        setDemandPosition({ x: lastPointer.current.x + 16, y: lastPointer.current.y + 16 });
      } else if (drawingBase !== project) {
        setModelError("Das Modell wurde geändert. Zeichnen erneut beginnen.");
        return;
      }
      // A second click on the same point adds nothing; no message needed.
      const previous = pathPoints.at(-1);
      if (previous && Math.hypot(point.x - previous.x, point.y - previous.y) === 0) return;
      if (pathClosure !== "none" && returnsToStart(pathPoints, point)) {
        showNotice(`Zum Abschließen mindestens ${MIN_CLOSING_POINTS} Punkte setzen.`);
        return;
      }
      const click = resolvePathClick(pathPoints, point, pathClosure);
      if (click.kind === "finish") {
        finishPath(click.points);
        return;
      }
      const next = click.points;
      if (circleTool && next.length === 2) finishPath(next);
      else if (
        areaTool &&
        construction !== "polygon" &&
        next.length === (construction === "diagonal" ? 2 : 3)
      ) {
        try {
          finishPath(rectangleContour(construction as "diagonal" | "side-height", next));
        } catch (e) {
          setModelError(e instanceof Error ? e.message : "Ungültiges Rechteck.");
        }
      } else if (tool === "line" && lineKind === "line" && next.length === 2) finishPath(next);
      else if (roofPhase === "line" && next.length === 2) {
        setRoofLine({ start: next[0]!, end: next[1]! });
        setPathPoints([]);
      } else setPathPoints(next);
      return;
    }
    try {
      if (!activeChain) {
        setDrawingBase(project);
        setDemandPosition({ x: lastPointer.current.x + 16, y: lastPointer.current.y + 16 });
        setWallChain(beginWallChain(project, point, candidate, toolDefaults.wall));
      } else {
        // A click on the first corner closes the run, like a polygon (docs/ANPASSUNGSLISTE.md, 5).
        const closes = closesAtStart(activeChain.points, point, "polygon");
        if (!closes && returnsToStart(activeChain.points, point)) {
          showNotice(`Zum Abschließen mindestens ${MIN_CLOSING_POINTS} Ecken setzen.`);
          return;
        }
        const next = appendWallChain(
          activeChain,
          project,
          `wall-${crypto.randomUUID()}`,
          point,
          candidate,
        );
        if (closes) finishChain(next);
        else setWallChain(next);
      }
    } catch (error) {
      setModelError(error instanceof Error ? error.message : "Ungültige Wand.");
    }
  };

  const finishChain = (chain = activeChain) => {
    if (!chain) return;
    try {
      const next = finishWallChain(chain, project);
      changeProject(next, { kind: "wall", id: chain.wallIds.at(-1)! });
    } catch (error) {
      setModelError(error instanceof Error ? error.message : "Ungültige Wandkette.");
    }
  };

  const windowTool = useWindowPlacement(
    tool === "window",
    project,
    visibility,
    (next, id) => {
      changeProject(next, { kind: "window", id });
      setTool("select");
    },
    () => selectTool("select"),
    toolDefaults.window,
    toolDefaults.setWindow,
  );
  const doorTool = useDoorPlacement(
    tool === "door",
    project,
    visibility,
    (next, id) => {
      changeProject(next, { kind: "door", id });
      setTool("select");
    },
    () => selectTool("select"),
    toolDefaults.door,
    toolDefaults.setDoor,
  );
  const imageTool = useImageImport(project, visibility, (next, id, message) => {
    changeProject(next, id ? { kind: "reference", id } : null);
    if (message) showNotice(message);
    // Placed: the tool hands over to selecting, with the new underlay chosen (B1).
    setTool("select");
  });
  cancelImage.current = imageTool.cancel;
  const calibration = useReferenceCalibration(
    project,
    selections,
    visibility,
    (next, target, mode, result) => {
      changeProject(next, target);
      const id = target.id;
      // An import layer (docs/PDF_VEKTORIMPORT.md, PV3): the factor or the turn.
      if (target.kind !== "reference") {
        const layer = importLayerOf(project, target)?.name ?? "";
        showNotice(
          mode === "align"
            ? `„${layer}“ ausgerichtet: gedreht um ${result.turnDegrees.toLocaleString("de-DE", { maximumFractionDigits: 2 })}°`
            : `„${layer}“ kalibriert: Faktor ${result.factor.toLocaleString("de-DE", { maximumFractionDigits: 5 })}`,
        );
        return;
      }
      // Say what changed (docs/BILDUNTERLAGE.md, B3/B4): the width before and after, or the turn.
      const before = storeyOf(project).references.find((r) => r.id === id);
      const after = storeyOf(next).references.find((r) => r.id === id);
      const asset = after && next.assets.find((a) => a.id === after.assetId);
      if (before && after && asset) {
        const m = (v: number) =>
          v.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const degrees = (r: number) =>
          ((r * 180) / Math.PI).toLocaleString("de-DE", { maximumFractionDigits: 2 });
        showNotice(
          mode === "align"
            ? `Bildunterlage ausgerichtet: Drehung ${degrees(before.rotation)}° → ${degrees(after.rotation)}°`
            : `Bildunterlage kalibriert: Breite ${m(asset.pixelWidth * before.metresPerPixel)} m → ${m(asset.pixelWidth * after.metresPerPixel)} m`,
        );
      }
    },
  );
  cancelCalibration.current = calibration.cancel;
  const recoveryBusy =
    !!pendingSession ||
    transformActive ||
    tool !== "select" ||
    readingFile ||
    !!pendingFile ||
    imageTool.busy ||
    imageTool.active ||
    !!calibration.adapter ||
    exportingIfc;
  const holdRecovery = autosave.hold;
  useEffect(() => {
    holdRecovery("workspace", recoveryBusy);
    return () => holdRecovery("workspace", false);
  }, [recoveryBusy, holdRecovery]);
  const measurementContext = useMemo(
    () => ({ project, visibility, mode, tool, measurementMode }),
    [project, visibility, mode, tool, measurementMode],
  );
  const measurement = useMeasurement(
    tool === "measure" && mode === "2D",
    measurementContext,
    measurementMode,
    () => selectTool("select"),
  );
  cancelMeasurement.current = measurement.reset;
  escapeState.current = {
    running:
      tool !== "select" ||
      !!pendingSession ||
      transformActive ||
      imageTool.active ||
      calibration.active ||
      // The on-demand menu opens with every selection; it closes with the selection.
      !!wallChain ||
      pathPoints.length > 0 ||
      !!roofLine ||
      !!roofRise ||
      !!dimensionDraft ||
      !!textDraft ||
      !!stairStart ||
      stairDirection !== null ||
      stairTread !== null ||
      !!sectionStart ||
      !!sectionEnd,
    selected: selections.length > 0,
  };
  const windowPlacement =
    measurement.adapter ??
    calibration.adapter ??
    imageTool.adapter ??
    windowTool.adapter ??
    doorTool.adapter;
  const interaction = useToolInteraction(
    windowPlacement ??
      groupMove.adapter ??
      groupRotate.adapter ??
      groupMirror.adapter ??
      (editSession
        ? editInteraction(
            editSession,
            project,
            selection,
            (point, candidate) => {
              const current = visibilityNow.current;
              if (
                current.visibility !== visibility ||
                !visibleLayerTarget(current.project, current.visibility, editSession.target)
              )
                return;
              dispatchEditing({
                type: "confirm",
                session: editSession,
                selection,
                point,
                candidate,
              });
            },
            cancelInteraction,
          )
        : drawingOrigin && (drawingBase || typedOrigin)
          ? drawingInteraction(
              typedOrigin ? project : drawingBase!,
              project,
              drawingOrigin,
              drawPoint,
              cancelInteraction,
              tool === "wall" ? activeChain?.points : pathDrawing ? pathPoints : undefined,
              tool === "wall" ? (activeChain ?? undefined) : undefined,
            )
          : null),
    referenceSelection.selecting,
  );

  const downloadIfc = async () => {
    if (exportingIfc) return;
    setExportingIfc(true);
    setExportMessage("");
    setModelError("");
    try {
      const content = await exportIfc(realProject);
      const url = URL.createObjectURL(new Blob([content], { type: "application/x-step" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "novikov-project.ifc";
      document.body.appendChild(anchor);
      try {
        anchor.click();
      } finally {
        anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      setExportMessage(
        "IFC export ready · download requested" +
          (storeyOf(project).lines?.length || storeyOf(project).hatches.length
            ? " · 2D-Linien und Schraffuren sind nur in der JSON-Projektdatei enthalten."
            : ""),
      );
    } catch {
      setModelError("IFC export failed. The model is unchanged; please try again.");
    } finally {
      setExportingIfc(false);
    }
  };

  // Canvas tabs (docs/SCHNITT.md): a view without a tab opens one; tabs of removed sections go.
  const sections = realProject.sections;
  // The open section document, only while it still shows the active section.
  const shownSectionDocument = (() => {
    const doc = realProject.drawingDocuments?.find((d) => d.id === sectionDocumentId);
    const view = realProject.modelViews?.find((v) => v.id === doc?.modelViewId);
    return doc && view?.kind === "section" && view.sectionId === activeSectionId ? doc : null;
  })();
  const sectionIds = new Set((sections ?? []).map((s) => s.id));
  const activeSection = activeSectionId && sectionIds.has(activeSectionId) ? activeSectionId : null;
  if (activeSectionId && !activeSection) setActiveSectionId(null);
  const layoutNames = [
    ...projectMasterLayouts(realProject),
    ...projectLayouts(realProject),
    ...(realProject.titleBlocks ?? []),
  ].map((l) => ({
    id: l.id,
    name: l.name,
  }));
  const layoutIds = new Set(layoutNames.map((l) => l.id));
  const activeLayout = activeLayoutId && layoutIds.has(activeLayoutId) ? activeLayoutId : null;
  if (activeLayoutId && !activeLayout) setActiveLayoutId(null);
  const activeView = activeCalculation
    ? calculationTab(activeCalculation)
    : activeBlock
      ? titleBlockTab(activeBlock.id)
      : activeLayout
        ? layoutTab(activeLayout)
        : activeSection
          ? sectionTab(activeSection)
          : canvasViewOf(mode);
  const shownTabs = existingCanvasTabs(
    withCanvasTab(canvasTabs, activeView),
    sectionIds,
    layoutIds,
  );
  if (shownTabs.join("|") !== canvasTabs.join("|")) setCanvasTabs(shownTabs);
  if (keptSplit(canvasSplit, shownTabs) !== canvasSplit) setCanvasSplit(null);
  const split = shownSplit(canvasSplit, shownTabs, activeView);
  const activeKind = canvasTabKind(activeView);
  /** The field a kind takes in the split: 0 or 1, null when it is not shown in it. */
  const splitField = (kind: CanvasTabKind): 0 | 1 | null =>
    !split ? null : split.kinds[0] === kind ? 0 : split.kinds[1] === kind ? 1 : null;
  const splitSectionTab = splitField("section") !== null && splitFieldTab(shownTabs, "section");
  /** The section drawn: the active one, or the split's section field beside the active field. */
  const fieldSectionId = activeSection ?? (splitSectionTab ? tabSectionId(splitSectionTab) : null);
  const splitTab = (view: CanvasView, direction: SplitDirection) => {
    const next = openSplit(shownTabs, view, activeView, direction);
    if (!next) return;
    setCanvasSplit(next);
    if (view !== activeView) selectCanvasTab(view);
  };
  /** The tab a click into an inactive field activates (docs/SPLITSCREEN.md). */
  const activateField = (kind: CanvasTabKind) => {
    const view = splitFieldTab(shownTabs, kind);
    if (view && kind !== activeKind) selectCanvasTab(view);
  };
  /** Props of a split field's wrapper: its place, its frame and the click that activates it. */
  const fieldProps = (kind: CanvasTabKind) => {
    const field = splitField(kind);
    if (field === null || !split) return null;
    const active = kind === activeKind;
    return {
      style: splitFieldRect(split, field),
      "data-split-field": field,
      "data-split-active": active || undefined,
      className: cn(
        "absolute overflow-hidden",
        active ? "ring-2 ring-inset ring-primary/60" : "ring-1 ring-inset ring-border",
      ),
      // The first click into the inactive field only activates it, as in every viewport.
      onClickCapture: active
        ? undefined
        : (event: ReactMouseEvent) => {
            event.stopPropagation();
            activateField(kind);
          },
    };
  };
  const shownSection = activeSection ? sections!.find((s) => s.id === activeSection)! : null;
  const filterPlace: FilterPlace =
    activeBlock || activeLayout || (!shownSection && mode === "3D")
      ? { kind: "blocked", reason: "Der Filter wirkt nur im Grundriss, Schnitt oder Ansicht." }
      : shownSection
        ? {
            kind: "section",
            label: shownSection.kind === "elevation" ? "dieser Ansicht" : "diesem Schnitt",
            ids: sectionShownIds(cachedSectionDrawing(project, shownSection)),
          }
        : { kind: "plan" };
  function selectCanvasTab(view: CanvasView) {
    const sectionId = tabSectionId(view),
      layoutId = tabLayoutId(view),
      blockId = tabTitleBlockId(view);
    setCanvasTabs((tabs) => withCanvasTab(tabs, view));
    const calculationId = tabCalculationId(view);
    if (calculationId !== null) {
      // The list lies over the drawing area; what is open below stays as it is.
      cancelInteraction();
      setDemandOpen(false);
      setModelError("");
      return setActiveCalculation(calculationId);
    }
    setActiveCalculation(null);
    setSectionDocumentId(null);
    if (blockId !== null) {
      // The Plankopfplaner: the plan with the title block's sheet (docs/PLANKOPF.md, PK2).
      cancelInteraction();
      setActiveSectionId(null);
      setActiveLayoutId(null);
      setActiveDocumentId(null);
      setSelection(null);
      if (mode !== "2D") changeMode("2D");
      if (!TITLE_BLOCK_TOOLS.has(tool)) setTool("select");
      setLastTitleBlockId(blockId);
      return dispatchEditing({
        type: "space",
        space: { kind: "title-block", id: blockId },
      });
    }
    if (space) dispatchEditing({ type: "space", space: null });
    if (layoutId !== null) {
      // Layouts are drawn on with the plan tools (docs/LAYOUTS.md, LZ1).
      cancelInteraction();
      setActiveSectionId(null);
      setActiveDocumentId(null);
      setSelection(null);
      if (mode !== "2D") changeMode("2D");
      if (!LAYOUT_TOOLS.has(tool)) setTool("select");
      setActiveLayoutId(layoutId);
      return dispatchEditing({ type: "space", space: { kind: "layout", id: layoutId } });
    }
    setActiveLayoutId(null);
    if (sectionId === null) return changeMode(canvasModeOf(view as "plan" | "3d"));
    cancelInteraction();
    setActiveSectionId(sectionId);
  }
  // The last content of each tab kind (docs/TABS.md): the menu opens a kind with it again.
  lastOfKind.current.set(canvasTabKind(activeView), activeView);
  const firstLayout = projectLayouts(realProject)[0] ?? projectMasterLayouts(realProject)[0];
  const availableKinds = new Set<CanvasTabKind>([
    "plan",
    "3d",
    ...(sectionIds.size ? (["section"] as const) : []),
    ...(layoutIds.size ? (["layout"] as const) : []),
  ]);
  const openCanvasKind = (kind: CanvasTabKind) => {
    const open = shownTabs.find((t) => canvasTabKind(t) === kind);
    const last = lastOfKind.current.get(kind);
    const lastExists = last && existingCanvasTabs([last], sectionIds, layoutIds).length > 0;
    const fallback =
      kind === "section"
        ? sections?.[0] && sectionTab(sections[0].id)
        : kind === "layout"
          ? firstLayout && layoutTab(firstLayout.id)
          : kind;
    const view = open ?? (lastExists ? last : fallback);
    if (view) selectCanvasTab(view);
  };
  /**
   * The drawing areas of the plan, 3D and layout book tabs (docs/TABS.md). The shown one
   * renders with the current state; the others stay mounted, invisible and inert with the content
   * they last showed, so a tab that comes back appears without being built anew. Behind the
   * section tab the shown one stays as it was, too. A new project drops them.
   */
  const keepViewport = (viewport: ReactElement<ComponentProps<typeof ViewportManager>>) => {
    const kept = keptViewports.current;
    if (keptProjectId.current !== realProject.id) {
      kept.clear();
      keptProjectId.current = realProject.id;
    }
    const shown = space ? "layout" : mode === "3D" ? "3d" : "plan";
    const live = splitField(shown) !== null;
    if (!activeSection || !kept.has(shown) || live)
      kept.set(
        shown,
        live && activeKind !== shown
          ? cloneElement(viewport, { active: false, onActivate: () => activateField(shown) })
          : viewport,
      );
    // A split field of the other model kind stays live too (docs/SPLITSCREEN.md): the same
    // viewport in the other mode, without input until the field is activated.
    const other = shown === "plan" ? "3d" : shown === "3d" ? "plan" : null;
    if (other && splitField(other) !== null)
      kept.set(
        other,
        cloneElement(viewport, {
          key: other === "3d" ? "building-3d" : "plan",
          cameraKey: other === "3d" ? "building-3d" : "plan",
          mode: other === "3d" ? "3D" : "2D",
          active: activeKind === other,
          onActivate: () => activateField(other),
        }),
      );
    return [...kept].map(([kind, element]) => {
      const field = fieldProps(kind);
      const visible = field ? true : !split && kind === shown;
      return (
        <div
          key={kind}
          // content-visibility, not display: the browser skips a hidden area's rendering work but
          // keeps its state, so showing it again needs no new layout of its many SVG elements.
          className={field?.className ?? "absolute inset-0"}
          style={visible ? field?.style : { contentVisibility: "hidden" }}
          aria-hidden={!visible || undefined}
          inert={!visible}
          data-canvas-kind={kind}
          data-hidden-tab={!visible || undefined}
          data-split-field={field?.["data-split-field"]}
          data-split-active={field?.["data-split-active"]}
        >
          {element}
        </div>
      );
    });
  };
  /** A section or elevation document opens the tab of its section (docs/ABBILDER.md). */
  const openSectionDocument = (documentId: string) => {
    const doc = realProject.drawingDocuments?.find((d) => d.id === documentId);
    const view = realProject.modelViews?.find((v) => v.id === doc?.modelViewId);
    if (view?.kind !== "section") return;
    selectCanvasTab(sectionTab(view.sectionId));
    setSectionDocumentId(documentId);
  };
  const openSectionWindow = (id: string) => {
    cancelInteraction();
    setModelError("");
    setSectionWindow(id);
    setSelectedSectionId(id);
  };
  const selectSection = (id: string | null) => {
    if (id === null) return setSelectedSectionId(null);
    cancelInteraction();
    setSelection(null);
    setDemandOpen(false);
    setModelError("");
    setSelectedSectionId(id);
  };
  // Height marks in a section or elevation tab (docs/SCHNITT.md, BS2): each change one undo step.
  const changeHeightMarks = (change: () => Project, notice: string) => {
    try {
      dispatchEditing({ type: "project", project: change() });
      setModelError("");
      showNotice(notice);
    } catch (error) {
      setModelError(error instanceof Error ? error.message : "Höhenkoten nicht möglich.");
    }
  };
  /** Wall build-up library (docs/WANDAUFBAU.md): one undo step, walls follow their assembly. */
  const changeAssemblyLibrary = (library: Parameters<typeof saveAssemblyLibrary>[1]) => {
    try {
      dispatchEditing({ type: "project", project: saveAssemblyLibrary(project, library) });
      setModelError("");
    } catch (error) {
      setModelError(error instanceof Error ? error.message : "Änderung nicht möglich.");
    }
  };
  const moveSectionLine = (id: string, line: { start: Point; end: Point }) => {
    try {
      dispatchEditing({ type: "project", project: updateSection(project, id, line) });
    } catch (error) {
      setModelError(error instanceof Error ? error.message : "Änderung nicht möglich.");
    }
  };
  function changeMode(next: ViewMode) {
    setActiveCalculation(null);
    setActiveSectionId(null);
    setActiveLayoutId(null);
    if (space) dispatchEditing({ type: "space", space: null });
    if (activeDocumentId && next === "3D") {
      showNotice("Dieses Abbild ist ein 2D-Grundriss.");
      return;
    }
    if (next === mode) return;
    groupMove.cancel();
    dispatchEditing({ type: "cancel" });
    setMode(next);
    setWallChain(null);
    setPathPoints([]);
    if (next === "3D") setTool("select");
  }

  return (
    <CadAppearanceProvider projectId={project.id} penSet={project.penSet ?? defaultPenSet}>
      <HotkeySettings
        open={hotkeysOpen}
        onClose={() => setHotkeysOpen(false)}
        hotkeys={project.hotkeys}
        onChange={(command, combo) =>
          dispatchEditing({ type: "project", project: setHotkey(project, command, combo) })
        }
        onReset={() => dispatchEditing({ type: "project", project: resetHotkeys(project) })}
      />
      <McpSettings open={mcpOpen} onClose={() => setMcpOpen(false)} onStatus={setMcpStatus} />
      <CopyCursorBadge active={transformActive && copyMove} />
      {libraryOpen && tool === "library" && (
        <LibraryWindow
          value={toolDefaults.object}
          onChange={toolDefaults.setObject}
          onPlace={() => setLibraryOpen(false)}
          onClose={() => setLibraryOpen(false)}
          layers={project.layers}
          materials={projectMaterials(project)}
        />
      )}
      <CanvasDisplaySettings
        open={displaySettingsOpen}
        onOpenChange={setDisplaySettingsOpen}
        wallWidth={wallWidth}
        onWallWidth={setWallWidth}
        cutFill={cutFill}
        onCutFill={setCutFill}
        showRenovation={showRenovation}
        onShowRenovation={setShowRenovation}
        pictograms={pictograms}
        onPictograms={setPictograms}
        onResetPictograms={resetPictograms}
      />
      <AlertDialog open={!!trimConfirm} onOpenChange={(open) => !open && setTrimConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Wände trimmen</AlertDialogTitle>
            <AlertDialogDescription>
              {trimConfirm &&
                `${trimConfirm.wallIds.length} ${trimConfirm.wallIds.length === 1 ? "Wand" : "Wände"} an Dach „${trimConfirm.roofId}“ trimmen? Die Wände reichen dann bis zur Dachunterseite; die gespeicherte Höhe bleibt für „Trimmung aufheben“ erhalten.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction onClick={confirmTrim}>Trimmen</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {settingsWindow &&
        (() => {
          if (settingsWindow.mode === "tool") {
            // Roof and room render their own windows below, in the same single slot.
            if (settingsWindow.tool === "roof" || settingsWindow.tool === "room") return null;
            const name = SETTINGS_TOOLS[settingsWindow.tool] ?? settingsWindow.tool;
            return (
              <ToolSettingsWindow
                // A new key per tool or element: sections start fresh on every switch.
                key={`tool:${settingsWindow.tool}`}
                title={`${name} – Einstellungen`}
                subtitle={`Werkzeug ${name}: Vorgaben für neue Elemente. Doppelklick auf ein vorhandenes Element öffnet dieses Fenster für genau dieses Element.`}
                sections={[
                  {
                    id: "defaults",
                    label: name,
                    content: toolFields(settingsWindow.tool, "window"),
                  },
                  // The underlays of the storey, a locked one included (B1).
                  ...(settingsWindow.tool === "underlay"
                    ? [
                        {
                          id: "underlays",
                          label: "Unterlagen im Geschoss",
                          content: (
                            <UnderlayList
                              project={project}
                              onChange={(next) => changeProject(next, null)}
                              onOpen={(id) => openElementSettings({ kind: "reference", id })}
                            />
                          ),
                        },
                        // IFC references of the project (docs/IFC_REFERENZ.md, I3).
                        {
                          id: "ifc-references",
                          label: "IFC-Referenzen",
                          content: (
                            <IfcReferenceList
                              project={project}
                              onChange={(next) => changeProject(next, null)}
                            />
                          ),
                        },
                      ]
                    : []),
                  // Element set into new openings (docs/FENSTER_TUEREN.md, FT1).
                  ...(settingsWindow.tool === "window"
                    ? [
                        {
                          id: "insert",
                          label: "Fensterelement",
                          content: (
                            <OpeningInsertFields
                              kind="window"
                              clickedExterior
                              value={
                                toolDefaults.window.insert === undefined
                                  ? WINDOW_INSERT_DEFAULTS
                                  : toolDefaults.window.insert
                              }
                              onChange={(insert) => {
                                const checked = insert && checkedWindowInsert(insert);
                                cancelInteraction();
                                toolDefaults.setWindow({ ...toolDefaults.window, insert: checked });
                              }}
                              hint="Vorgabe für neue Fenster. Ob es in eine Wand passt, wird beim Platzieren geprüft."
                            />
                          ),
                        },
                      ]
                    : settingsWindow.tool === "door"
                      ? [
                          {
                            id: "insert",
                            label: "Türelement",
                            content: (
                              <OpeningInsertFields
                                kind="door"
                                value={
                                  toolDefaults.door.insert === undefined
                                    ? DOOR_INSERT_DEFAULTS
                                    : toolDefaults.door.insert
                                }
                                onChange={(insert) => {
                                  const checked = insert && checkedDoorInsert(insert);
                                  cancelInteraction();
                                  toolDefaults.setDoor({ ...toolDefaults.door, insert: checked });
                                }}
                                hint="Vorgabe für neue Türen. Ob sie in eine Wand passt, wird beim Platzieren geprüft."
                              />
                            ),
                          },
                        ]
                      : []),
                  ...(settingsWindow.tool === "wall" ||
                  settingsWindow.tool === "column" ||
                  settingsWindow.tool === "library" ||
                  settingsWindow.tool === "railing" ||
                  settingsWindow.tool === "roofWindow" ||
                  settingsWindow.tool === "stair"
                    ? [
                        {
                          id: "renovation",
                          label: "Bauzustand",
                          content: (
                            <WallRenovationFields
                              value={
                                settingsWindow.tool === "column"
                                  ? toolDefaults.column.renovation
                                  : settingsWindow.tool === "library"
                                    ? toolDefaults.object.renovation
                                    : settingsWindow.tool === "railing"
                                      ? toolDefaults.railing.renovation
                                      : settingsWindow.tool === "roofWindow"
                                        ? toolDefaults.roofWindow.renovation
                                        : settingsWindow.tool === "stair"
                                          ? toolDefaults.stair.renovation
                                          : (toolDefaults.wall.renovation ?? "existing")
                              }
                              onChange={(renovation) => {
                                cancelInteraction();
                                if (settingsWindow.tool === "column")
                                  toolDefaults.setColumn({ ...toolDefaults.column, renovation });
                                else if (settingsWindow.tool === "library")
                                  toolDefaults.setObject({ ...toolDefaults.object, renovation });
                                else if (settingsWindow.tool === "railing")
                                  toolDefaults.setRailing({ ...toolDefaults.railing, renovation });
                                else if (settingsWindow.tool === "roofWindow")
                                  toolDefaults.setRoofWindow({
                                    ...toolDefaults.roofWindow,
                                    renovation,
                                  });
                                else if (settingsWindow.tool === "stair")
                                  toolDefaults.setStair({ ...toolDefaults.stair, renovation });
                                else toolDefaults.setWall({ ...toolDefaults.wall, renovation });
                              }}
                              hint="Vorgabe für neue Wände."
                              showColors={showRenovation}
                              onShowColors={setShowRenovation}
                            />
                          ),
                        },
                      ]
                    : []),
                  ...(settingsWindow.tool === "wall"
                    ? [
                        {
                          id: "assembly",
                          label: "Wandaufbau",
                          content: (
                            <WallAssemblyFields
                              project={project}
                              value={toolDefaults.wall.assemblyId ?? null}
                              onChange={(assemblyId) => {
                                cancelInteraction();
                                const { assemblyId: _old, ...wall } = toolDefaults.wall;
                                const assembly = projectWallAssemblies(project).find(
                                  (a) => a.id === assemblyId,
                                );
                                const thickness = assembly
                                  ? assemblyThickness(assembly)
                                  : wall.thickness;
                                toolDefaults.setWall({
                                  ...wall,
                                  ...(assembly ? { assemblyId: assembly.id } : {}),
                                  thickness,
                                  bodyOffset: offsetAtThickness(wall, thickness),
                                });
                              }}
                              onLibrary={changeAssemblyLibrary}
                              hint="Vorgabe für neue Wände. Mit Aufbau ergibt sich die Wandstärke aus den Schichten (außen = Achsseite bei Achslage Außen, rechts in Zeichenrichtung)."
                            />
                          ),
                        },
                      ]
                    : []),
                ]}
                onClose={() => setSettingsWindow(null)}
              />
            );
          }
          const target = settingsWindow.target;
          const exists = project.storeys.some((s) =>
            [...storeyElements(s, target.kind)].some((e) => e.id === target.id),
          );
          if (!exists) return null;
          const caption = planElementCaption(project, target);
          return (
            <ToolSettingsWindow
              key={`element:${target.kind}:${target.id}`}
              title={`${caption} – Einstellungen`}
              subtitle={`Element ${caption} (${target.id}): Jede Änderung wirkt sofort und ist ein Rückgängig-Schritt.`}
              sections={[
                {
                  id: "element",
                  label: ELEMENT_KINDS[target.kind].label,
                  content:
                    target.kind === "drawing" ? (
                      drawingElementFields(target.id)
                    ) : (
                      <BimInspector
                        renovationField={false}
                        key={propertyFormKey(project, target)}
                        project={project}
                        selection={target}
                        onChange={changeProject}
                        onWallOffset={(base, wallId, offset) =>
                          dispatchEditing({
                            type: "wall-offset",
                            base,
                            selection: target,
                            request: { projectId: base.id, wallId, offset },
                          })
                        }
                      />
                    ),
                },
                ...(target.kind === "window" || target.kind === "door"
                  ? [
                      {
                        id: "insert",
                        label: target.kind === "window" ? "Fensterelement" : "Türelement",
                        content: (() => {
                          const storey = storeyOf(project);
                          const hint = "Gilt für dieses Element; ein Rückgängig-Schritt.";
                          if (target.kind === "window") {
                            const opening = storey.windows.find((w) => w.id === target.id);
                            return (
                              <OpeningInsertFields
                                kind="window"
                                value={opening?.insert ?? null}
                                onChange={(insert) =>
                                  changeProject(
                                    setOpeningInsert(project, {
                                      kind: "window",
                                      id: target.id,
                                      insert: insert && checkedWindowInsert(insert),
                                    }),
                                    target,
                                  )
                                }
                                hint={hint}
                              />
                            );
                          }
                          const door = (storey.doors ?? []).find((d) => d.id === target.id);
                          return (
                            <OpeningInsertFields
                              kind="door"
                              value={door?.insert ?? null}
                              onChange={(insert) =>
                                changeProject(
                                  setOpeningInsert(project, {
                                    kind: "door",
                                    id: target.id,
                                    insert: insert && checkedDoorInsert(insert),
                                  }),
                                  target,
                                )
                              }
                              hint={hint}
                            />
                          );
                        })(),
                      },
                    ]
                  : []),
                ...(target.kind === "wall" ||
                target.kind === "column" ||
                target.kind === "object" ||
                target.kind === "railing" ||
                target.kind === "roofWindow" ||
                target.kind === "stair"
                  ? [
                      {
                        id: "renovation",
                        label: "Bauzustand",
                        content: (
                          <WallRenovationFields
                            value={wallRenovation(
                              (target.kind === "wall"
                                ? project.storeys.flatMap((s) => s.walls)
                                : target.kind === "object"
                                  ? project.storeys.flatMap((s) => s.objects ?? [])
                                  : target.kind === "stair"
                                    ? project.storeys.flatMap((s) => s.stairs ?? [])
                                    : target.kind === "railing"
                                      ? project.storeys.flatMap((s) => s.railings ?? [])
                                      : target.kind === "roofWindow"
                                        ? project.storeys.flatMap((s) => s.roofWindows ?? [])
                                        : project.storeys.flatMap((s) => s.columns ?? [])
                              ).find((e) => e.id === target.id) ?? {},
                            )}
                            onChange={(renovation) => {
                              // All selected elements of this kind follow, the double-clicked
                              // one included.
                              const ids = new Set([
                                target.id,
                                ...selections
                                  .filter((s) => s.kind === target.kind)
                                  .map((s) => s.id),
                              ]);
                              try {
                                dispatchEditing({
                                  type: "project",
                                  project:
                                    target.kind === "wall"
                                      ? setWallRenovation(project, [...ids], renovation)
                                      : [...ids].reduce(
                                          (p, id) =>
                                            target.kind === "object"
                                              ? updateObject(p, id, { renovation })
                                              : target.kind === "stair"
                                                ? updateStair(p, id, { renovation })
                                                : target.kind === "railing"
                                                  ? updateRailing(p, id, { renovation })
                                                  : target.kind === "roofWindow"
                                                    ? updateRoofWindow(p, id, { renovation })
                                                    : updateColumn(p, id, { renovation }),
                                          project,
                                        ),
                                });
                                setModelError("");
                              } catch (error) {
                                setModelError(
                                  error instanceof Error ? error.message : "Nicht möglich.",
                                );
                              }
                            }}
                            hint={
                              selections.filter((s) => s.kind === target.kind).length > 1
                                ? "Gilt für alle gewählten Elemente dieser Art; ein Rückgängig-Schritt."
                                : "Ein Rückgängig-Schritt."
                            }
                            showColors={showRenovation}
                            onShowColors={setShowRenovation}
                          />
                        ),
                      },
                    ]
                  : []),
                ...(target.kind === "wall"
                  ? [
                      {
                        id: "assembly",
                        label: "Wandaufbau",
                        content: (() => {
                          const wall = project.storeys
                            .flatMap((s) => s.walls)
                            .find((w) => w.id === target.id);
                          // All selected walls follow, the double-clicked one included.
                          const ids = [
                            ...new Set([
                              target.id,
                              ...selections.filter((s) => s.kind === "wall").map((s) => s.id),
                            ]),
                          ];
                          const apply = (change: () => Project) => {
                            try {
                              dispatchEditing({ type: "project", project: change() });
                              setModelError("");
                            } catch (error) {
                              setModelError(
                                error instanceof Error ? error.message : "Nicht möglich.",
                              );
                            }
                          };
                          return (
                            <WallAssemblyFields
                              project={project}
                              value={wall?.assemblyId ?? null}
                              flipped={wall?.assemblyFlipped}
                              onChange={(assemblyId) =>
                                apply(() => setWallAssembly(project, ids, assemblyId))
                              }
                              onFlip={() =>
                                apply(() =>
                                  flipWallAssembly(
                                    project,
                                    ids.filter(
                                      (id) =>
                                        project.storeys
                                          .flatMap((s) => s.walls)
                                          .find((w) => w.id === id)?.assemblyId,
                                    ),
                                  ),
                                )
                              }
                              onLibrary={changeAssemblyLibrary}
                              hint={
                                ids.length > 1
                                  ? "Gilt für alle gewählten Wände; ein Rückgängig-Schritt. Die Wandstärke ergibt sich aus den Schichten."
                                  : "Ein Rückgängig-Schritt. Die Wandstärke ergibt sich aus den Schichten; die Achse bleibt an ihrer Stelle."
                              }
                            />
                          );
                        })(),
                      },
                    ]
                  : []),
                {
                  id: "layer",
                  label: "Ebene",
                  content: (
                    <LayerProperties
                      key={`layer:${propertyFormKey(project, target)}`}
                      project={project}
                      selection={target}
                      disabled={referenceSelection.selecting}
                      onAssign={(base, assigned, layerId) => {
                        dispatchEditing({
                          type: "assign-layer",
                          base,
                          target: assigned,
                          selection: currentSelection.current,
                          layerId,
                        });
                        setModelError("");
                      }}
                    />
                  ),
                },
              ]}
              onClose={() => setSettingsWindow(null)}
            />
          );
        })()}
      {textDraft && tool === "text" && (
        <TextEditorOverlay
          position={textDraft.screen}
          content={textDraft.content}
          onContent={(content) => setTextDraft((d) => (d ? { ...d, content } : d))}
          settings={toolDefaults.text}
          onSettings={toolDefaults.setText}
          layers={project.layers}
          denominator={planDenominator(project)}
          autoTexts={!!space}
          onCommit={commitText}
          onCancel={() => setTextDraft(null)}
        />
      )}
      {ifcImport && (
        <IfcImportWindow
          name={ifcImport.name}
          content={ifcImport.content}
          project={realProject}
          onImport={(next, message) => {
            changeProject(next, null);
            showNotice(message);
            setIfcImport(null);
          }}
          onClose={() => setIfcImport(null)}
        />
      )}
      {projectInfoOpen && (
        <ProjectInfoWindow
          project={realProject}
          onApply={(info) => {
            setProjectInfo(realProject, realProject, info);
            dispatchEditing({ type: "project-info", base: realProject, info });
          }}
          onClose={() => setProjectInfoOpen(false)}
        />
      )}
      {contextMenu && (
        <CanvasContextMenu
          position={contextMenu}
          onRepeat={() => {
            const target = contextMenu.target;
            setContextMenu(null);
            if (target) pickupFrom(target);
          }}
          title={
            contextMenu.target
              ? selections.length > 1
                ? `${selections.length} Elemente`
                : planElementCaption(project, contextMenu.target)
              : "Zeichenfläche"
          }
          pictogram={
            contextMenu.target && selections.length <= 1
              ? pictogramOf(contextMenu.target.kind)
              : undefined
          }
          entries={contextEntries(contextMenu.target)}
          onClose={() => setContextMenu(null)}
        />
      )}
      <LivingAreaPanel
        open={livingListOpen}
        onOpenChange={setLivingListOpen}
        project={realProject}
        onSelectRoom={(id) => selectElement({ kind: "room", id })}
      />
      <FilterWindow
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        project={project}
        policy={visibility}
        place={filterPlace}
        selection={selections}
        onSelect={(targets) => {
          selectMany(targets);
          showNotice(`${targets.length} Element(e) ausgewählt`);
        }}
      />
      <ElementListPanel
        open={elementListOpen}
        onOpenChange={setElementListOpen}
        project={realProject}
        onSelect={(target) => selectElement(target)}
      />
      {roomSettingsOpen && (
        <RoomSettingsPanel
          open={roomSettingsOpen}
          section={roomSettingsSection}
          onOpenChange={(open) => !open && setSettingsWindow(null)}
          construction={roomConstruction}
          onConstruction={(next) => {
            setPathPoints([]);
            setRoomConstruction(next);
          }}
          value={toolDefaults.room}
          onChange={toolDefaults.setRoom}
          layers={project.layers}
        />
      )}
      {roofSettingsOpen && (
        <RoofSettingsPanel
          open={roofSettingsOpen}
          onOpenChange={(open) => !open && setSettingsWindow(null)}
          construction={hatchConstruction}
          onConstruction={(construction) => {
            setPathPoints([]);
            setHatchConstruction(construction);
          }}
          value={toolDefaults.roof}
          onChange={toolDefaults.setRoof}
          layers={project.layers}
        />
      )}
      <main
        onPointerDownCapture={(event) => {
          lastPointer.current = { x: event.clientX, y: event.clientY };
        }}
        className="cad-shell relative h-dvh min-h-[560px] overflow-hidden text-foreground"
      >
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          aria-label="Projektdatei auswählen"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void openProjectFile(file);
          }}
        />
        {recoveryOpen && (
          <RecoveryPanel
            autosave={autosave}
            onClose={() => setRecoveryOpen(false)}
            onPrepare={(candidate) => {
              setPendingFile({ ...candidate, source: "recovery" });
              setModelError("");
              setExportMessage("");
            }}
          />
        )}
        <FloatingPanel
          open={!!pendingFile}
          title="Projektdatei laden?"
          width={520}
          height={300}
          onClose={() => setPendingFile(null)}
        >
          <div className="min-h-0 flex-1 overflow-auto space-y-4 p-4">
            <p className="text-xs text-muted-foreground">
              {pendingFile?.name} · {projectElementCounts(pendingFile?.project).walls} Wände ·{" "}
              {projectElementCounts(pendingFile?.project).windows} Fenster ·{" "}
              {projectElementCounts(pendingFile?.project).doors} Türen ·{" "}
              {projectElementCounts(pendingFile?.project).slabs} Decken ·{" "}
              {projectElementCounts(pendingFile?.project).roofs} Dächer ·{" "}
              {projectElementCounts(pendingFile?.project).rooms} Räume ·{" "}
              {projectElementCounts(pendingFile?.project).lines ?? 0} Linien ·{" "}
              {projectElementCounts(pendingFile?.project).hatches ?? 0} Schraffuren ·{" "}
              {projectElementCounts(pendingFile?.project).references ?? 0} Bildreferenzen. Ersetzt
              das aktuelle Modell. Mit Undo kannst du zum vorherigen Modell zurückkehren. Nicht
              übernommene Formulareingaben werden verworfen.
            </p>
            {!!pendingFile?.renamedRooms?.length && (
              <div role="status" className="rounded border px-2 py-1 text-xs">
                <p className="font-semibold">
                  Raumnummern vergibt jetzt das Programm (R-001, R-002 …). Umbenannt beim Laden:
                </p>
                <ul>
                  {pendingFile.renamedRooms.map((room) => (
                    <li key={room.to}>
                      {room.storeyName}: „{room.from}“{room.name ? ` ${room.name}` : ""} → {room.to}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <RasterBudgetNotice project={pendingFile?.project} />
            {pendingFile && pendingFile.source !== "recovery" && (
              <ExistingRecoveryNotice projectId={pendingFile.project.id} />
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPendingFile(null)}>
                Abbrechen
              </Button>
              <Button
                onClick={() => {
                  if (pendingFile) {
                    setLoadSource(pendingFile.source ?? "file");
                    desktopFile.setPath(
                      pendingFile.source === "recovery" ? null : (pendingFile.path ?? null),
                    );
                    dispatchEditing({
                      type: "load-project",
                      project: pendingFile.project,
                    });
                  }
                }}
              >
                Projekt laden
              </Button>
            </div>
          </div>
        </FloatingPanel>
        {/* IFC chosen in the client: the file dialog needs a click in this window (CL4). */}
        <FloatingPanel
          open={ifcStartOpen}
          title="IFC importieren"
          width={380}
          height={170}
          onClose={() => setIfcStartOpen(false)}
        >
          <div className="flex min-h-0 flex-1 flex-col gap-4 p-4">
            <p className="text-xs text-muted-foreground">
              Wähle die IFC-Datei, deren Modell übernommen werden soll.
            </p>
            <div className="mt-auto flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIfcStartOpen(false)}>
                Abbrechen
              </Button>
              <Button
                onClick={() => {
                  setIfcStartOpen(false);
                  if (!readingIfc) ifcInput.current?.click();
                }}
              >
                IFC-Datei wählen …
              </Button>
            </div>
          </div>
        </FloatingPanel>
        {penSetsOpen && (
          <PenSetManager
            selected={project.penSet ?? defaultPenSet}
            onClose={() => setPenSetsOpen(false)}
            onSelect={(set) => changeProject(assignPenSet(project, project, set), selection)}
          />
        )}
        {lineCreatorOpen && <LineStyleCreator onClose={() => setLineCreatorOpen(false)} />}
        <HatchPatternCreator open={hatchLibraryOpen} onOpenChange={setHatchLibraryOpen} />
        {/* Header floats over the sheet (V1). */}
        <div className="absolute inset-x-4 top-3 z-40">
          <TopToolbar
            storeyName={storeyOf(project).name}
            unsaved={fileState.unsaved}
            layerCount={project.layers.length}
            hiddenLayerCount={visibility.context.hiddenLayerIds.length}
            onPenSets={() => setPenSetsOpen(true)}
            onLineCreator={() => setLineCreatorOpen(true)}
            onHatchLibrary={() => setHatchLibraryOpen(true)}
            onMeasure={() => selectTool("measure")}
            onFilter={() => setFilterOpen((o) => !o)}
            filterOpen={filterOpen}
            filterBlocked={filterPlace.kind === "blocked" ? filterPlace.reason : undefined}
            measuring={tool === "measure"}
            onImportImage={() => selectTool("underlay")}
            onCanvasDisplay={() => setDisplaySettingsOpen(true)}
            onHotkeys={() => setHotkeysOpen(true)}
            onMcp={desktopBridge()?.mcp ? () => setMcpOpen(true) : undefined}
            onLayers={() => {
              cancelInteraction();
              setDemandOpen(false);
              setModelError("");
              setLayersOpen(true);
            }}
            onPipette={() => selections.length === 1 && pickupFrom(selections[0]!)}
            canPipette={selections.length === 1}
            onTrim={askTrim}
            canTrim={typeof trimRequest() !== "string"}
            onUntrim={untrimSelected}
            canUntrim={trimmedSelection().length > 0}
            onRoomList={() => {
              cancelInteraction();
              setDemandOpen(false);
              selectCanvasTab(calculationTab("rooms"));
            }}
            onLivingList={() => {
              cancelInteraction();
              setDemandOpen(false);
              setModelError("");
              setLivingListOpen(true);
            }}
            onElementList={() => {
              cancelInteraction();
              setDemandOpen(false);
              setModelError("");
              setElementListOpen(true);
            }}
            onProjectInfo={() => {
              setDemandOpen(false);
              setModelError("");
              setProjectInfoOpen(true);
            }}
            onTitleBlockPlanner={() => {
              setDemandOpen(false);
              setModelError("");
              // The last one edited, else the first; without any, a new „Plankopf“ (PK2).
              const blocks = realProject.titleBlocks ?? [];
              const open = blocks.find((t) => t.id === lastTitleBlockId) ?? blocks[0] ?? null;
              if (open) return selectCanvasTab(titleBlockTab(open.id));
              try {
                const id = crypto.randomUUID();
                const action = { kind: "create" as const, id, name: "Plankopf" };
                changeTitleBlocks(realProject, realProject, action);
                dispatchEditing({ type: "title-block", base: realProject, action });
                selectCanvasTab(titleBlockTab(id));
              } catch (cause) {
                setModelError((cause as Error).message);
              }
            }}
            navigatorOpen={navigatorOpen}
            onNavigator={() => setNavigatorOpen((value) => !value)}
            onAction={showNotice}
            onExportIfc={downloadIfc}
            exportingIfc={exportingIfc}
            onSave={saveProject}
            onSaveAs={desktopFile.available ? () => void desktopFile.saveAs() : undefined}
            recentFiles={desktopFile.available ? desktopFile.recent : undefined}
            onOpenRecent={(file) => void openDesktopProject(() => desktopFile.openRecent(file))}
            onRecovery={() => setRecoveryOpen(true)}
            onOpen={() => {
              if (desktopFile.available) void openDesktopProject(desktopFile.open);
              else if (!readingFile) fileInput.current?.click();
            }}
            onImportDxf={() => {
              pendingDxf.current = true;
              selectTool("underlay");
            }}
            onImportPdf={() => {
              pendingPdf.current = true;
              selectTool("underlay");
            }}
            onImportIfc={() => {
              if (activeDocumentId) showNotice("Zum Importieren Arbeitsmodell öffnen.");
              else if (!readingIfc) ifcInput.current?.click();
            }}
            onUndo={() => navigateHistory("undo")}
            onRedo={() => navigateHistory("redo")}
            selectedLayer={project.layers.find((l) => l.id === selectedLayerId) ?? null}
            onLayerVisibility={(action) =>
              dispatchEditing({ type: "visibility", base: project, action, scope: visibilityScope })
            }
            canUndoVisibility={Boolean(visibilityHistory?.past.length)}
            canRedoVisibility={Boolean(visibilityHistory?.future.length)}
            canUndo={history.past.length > 0}
            canRedo={history.future.length > 0}
            historyTrimmed={Boolean(history.trimmed)}
          />
        </div>
        <input
          ref={imageInput}
          type="file"
          accept="image/png,image/jpeg,application/pdf,.pdf"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void imageTool.begin(file);
          }}
        />
        <input
          ref={pdfVectorInput}
          type="file"
          accept="application/pdf,.pdf"
          aria-label="PDF-Datei zum Zerlegen auswählen"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void imageTool.beginVectors(file);
          }}
        />
        <input
          ref={dxfInput}
          type="file"
          accept=".dxf"
          aria-label="DXF-Datei auswählen"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void imageTool.begin(file);
          }}
        />
        <input
          ref={ifcInput}
          type="file"
          accept=".ifc"
          aria-label="IFC-Datei auswählen"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setReadingIfc(true);
            showNotice("IFC wird gelesen…");
            void import("@/interop/ifc-import/browser")
              .then(({ readIfcFile }) =>
                readIfcFile(file, (step) => showNotice(`IFC wird gelesen… ${step}`)),
              )
              .then((content) => setIfcImport({ name: file.name, content }))
              .catch((error) =>
                setModelError(error instanceof Error ? error.message : "IFC nicht lesbar."),
              )
              .finally(() => setReadingIfc(false));
          }}
        />
        <LayerManager
          hiddenLayerIds={visibility.context.hiddenLayerIds}
          project={project}
          onVisibility={(base, action) =>
            dispatchEditing({ type: "visibility", base, action, scope: visibilityScope })
          }
          canUndoVisibility={Boolean(visibilityHistory?.past.length)}
          canRedoVisibility={Boolean(visibilityHistory?.future.length)}
          open={layersOpen}
          onOpenChange={setLayersOpen}
          error={editing.error}
          onManage={(base, request) => dispatchEditing({ type: "manage-layer", base, request })}
        />
        {demandOpen &&
          !imageTool.active &&
          !transformActive &&
          !referenceSelection.selecting &&
          (mode === "2D" || (tool === "select" && selections.length > 0 && !editSession)) && (
            <DemandMenu
              calibrationControls={
                selections.length === 1 &&
                (selection?.kind === "reference" || importLayerOf(project, selection)) ? (
                  <ReferenceCalibrationControls
                    calibration={calibration}
                    beforeBegin={cancelInteraction}
                    importLayer={
                      selection?.kind === "reference"
                        ? undefined
                        : importLayerOf(project, selection)?.name
                    }
                  />
                ) : undefined
              }
              project={project}
              solid={mode === "3D"}
              selectionCount={selections.length}
              onMoveSelection={
                selections.length > 1 || selection?.kind === "reference"
                  ? () => {
                      cancelInteraction();
                      try {
                        groupMove.begin();
                        setDemandOpen(false);
                        setModelError("");
                      } catch (error) {
                        setModelError(
                          error instanceof Error ? error.message : "Bewegung nicht möglich.",
                        );
                      }
                    }
                  : undefined
              }
              onDeleteSelection={
                tool === "select" && !editSession && selections.length ? deleteSelection : undefined
              }
              selection={tool === "select" && !editSession ? selection : null}
              position={pinnedDemand ?? demandPosition}
              onPosition={pinDemand}
              onResetPosition={unpinDemand}
              pointIndex={pickedPoint.index}
              edgeIndex={pickedPoint.edgeIndex ?? null}
              onChainAction={startChainEdit}
              onReferences={
                mode === "2D"
                  ? () => {
                      setDemandOpen(false);
                      referenceSelection.begin();
                    }
                  : undefined
              }
              onAction={startEdit}
              onInfo={() => {
                propertiesRef.current?.focus();
              }}
            />
          )}
        {sectionWindow &&
          (() => {
            const section = sections?.find((s) => s.id === sectionWindow);
            if (!section) return null;
            return (
              <FloatingPanel
                open
                title={`${section.name} – ${section.kind === "elevation" ? "Ansicht" : "Schnitt"}`}
                width={380}
                height={470}
                onClose={() => setSectionWindow(null)}
              >
                <SectionProperties
                  key={`${section.id}:${section.name}:${section.mark}:${JSON.stringify(section.symbolSize)}`}
                  section={section}
                  sections={sections ?? []}
                  denominator={planDenominator(project)}
                  onChange={(changes) => {
                    try {
                      dispatchEditing({
                        type: "project",
                        project: updateSection(project, section.id, changes),
                      });
                    } catch (error) {
                      setModelError(
                        error instanceof Error ? error.message : "Änderung nicht möglich.",
                      );
                    }
                  }}
                  onDelete={() => {
                    setSectionWindow(null);
                    dispatchEditing({
                      type: "project",
                      project: removeSection(project, section.id),
                    });
                    showNotice(`${section.name} gelöscht`);
                  }}
                  onOpen={() => selectCanvasTab(sectionTab(section.id))}
                />
              </FloatingPanel>
            );
          })()}
        {cornerWall && (
          <CornerPreviewDialog
            viewContext={viewContext}
            project={project}
            firstId={cornerWall}
            visibility={visibility}
            onClose={() => setCornerWall(null)}
          />
        )}
        {/* One drawing surface over the whole stage; tool properties, tool rail and navigator
            float above it as glass palettes (docs/GLAS_PALETTEN.md). */}
        <div ref={stageRef} className="absolute inset-0 overflow-hidden bg-workspace">
          {/* The free part between the palettes: notices and view controls live here. */}
          <div className="absolute" style={insets}>
            <div>
              <div className="absolute left-3 top-12 z-40 max-w-lg">
                <RasterBudgetNotice project={project} />
              </div>
              <div className="absolute left-1/2 top-3 z-40 max-w-[50%] -translate-x-1/2">
                <CanvasTabs
                  tabs={shownTabs}
                  active={activeView}
                  storeyName={storeyOf(realProject).name}
                  sections={sections ?? []}
                  layouts={layoutNames}
                  onSelect={selectCanvasTab}
                  onOpenKind={openCanvasKind}
                  available={availableKinds}
                  canSplit={(view) => openSplit(shownTabs, view, activeView, "row") !== null}
                  onSplit={splitTab}
                  split={split !== null}
                  onUnsplit={() => setCanvasSplit(null)}
                  onClose={(view) => {
                    const next = closeCanvasTab(shownTabs, view, activeView);
                    setCanvasTabs(next.tabs);
                    if (next.active !== activeView) selectCanvasTab(next.active);
                  }}
                />
              </div>
              {activeCalculation && (
                // Over the whole stage: the drawing area below is covered and takes no input.
                <div
                  className="absolute z-10 bg-workspace"
                  style={{
                    left: -insets.left,
                    top: -insets.top,
                    right: -insets.right,
                    bottom: -insets.bottom,
                  }}
                  data-canvas-kind="calculation"
                >
                  <div
                    className="glass-panel-strong absolute overflow-hidden rounded-2xl"
                    style={{
                      left: insets.left + 12,
                      top: insets.top + 48,
                      right: insets.right + 12,
                      bottom: insets.bottom + 12,
                    }}
                  >
                    <RoomList
                      key={activeCalculation}
                      mode={activeCalculation === "rooms-simple" ? "simple" : "woflv"}
                      project={realProject}
                      onRenumber={() => {
                        const next = renumberRooms(realProject);
                        if (next === realProject)
                          return showNotice("Die Räume sind schon lückenlos nummeriert.");
                        dispatchEditing({ type: "project", project: next });
                        showNotice("Räume neu nummeriert.");
                      }}
                      onStraighten={(next, message) => {
                        if (next === realProject) return;
                        dispatchEditing({ type: "project", project: next });
                        showNotice(message);
                      }}
                      onSelectRoom={(id) => {
                        // The room is shown in its plan; the list stays in its tab.
                        selectCanvasTab("plan");
                        selectElement({ kind: "room", id });
                      }}
                    />
                  </div>
                </div>
              )}
              {split && (
                <SplitDivider
                  split={split}
                  onRatio={(ratio) => setCanvasSplit((s) => (s ? { ...s, ratio } : s))}
                />
              )}
              {activeBlock && (
                <TitleBlockBar
                  block={activeBlock}
                  onPdf={() => exportPdf("block", activeBlock.id)}
                  onPrint={() => exportPdf("block", activeBlock.id, "print")}
                  onSheet={(sheet) => {
                    const action = { kind: "sheet" as const, id: activeBlock.id, sheet };
                    try {
                      changeTitleBlocks(realProject, realProject, action);
                      dispatchEditing({ type: "title-block", base: realProject, action });
                    } catch (cause) {
                      setModelError((cause as Error).message);
                    }
                  }}
                />
              )}
              {sectionDocumentWindow && (
                <SectionDocumentWindow
                  project={realProject}
                  sectionId={sectionDocumentWindow}
                  denominator={planDenominator(realProject)}
                  onApply={(request) => {
                    // The document keeps the section's frame as it is saved (ZW5).
                    const section = realProject.sections?.find(
                      (s) => s.id === sectionDocumentWindow,
                    );
                    const framing =
                      request.kind === "create-section" && section
                        ? sectionFraming(realProject, section, request.denominator)
                        : null;
                    const action = framing ? { ...request, framing } : request;
                    changeDrawingDocument(realProject, realProject, action);
                    dispatchEditing({ type: "document", base: realProject, action });
                    if (action.kind === "create-section") setSectionDocumentId(action.id);
                  }}
                  onClose={() => setSectionDocumentWindow(null)}
                />
              )}
              {layoutSpace && (
                <LayoutBar
                  onPdf={() => exportPdf("layout", layoutSpace.id)}
                  onPrint={() => exportPdf("layout", layoutSpace.id, "print")}
                  name={(layoutSpace.layout ?? layoutSpace.master)!.name}
                  kind={layoutSpace.layout ? "Layout" : "Masterlayout"}
                  sheet={layoutSpace.sheet}
                  master={layoutSpace.layout ? (layoutSpace.master?.name ?? null) : undefined}
                  onSettings={() =>
                    setLayoutWindow(
                      layoutSpace.layout
                        ? {
                            kind: "layout",
                            id: layoutSpace.layout.id,
                            folderId: layoutSpace.layout.folderId,
                            name: layoutSpace.layout.name,
                          }
                        : { kind: "master", id: layoutSpace.id, name: layoutSpace.master!.name },
                    )
                  }
                />
              )}
              {layoutWindow && (
                <LayoutSettingsWindow
                  key={(layoutWindow.id ?? "new") + layoutWindow.kind}
                  project={realProject}
                  target={layoutWindow}
                  folders={layoutFolderTree(realProject)}
                  onApply={(action) => {
                    changeLayouts(realProject, realProject, action);
                    dispatchEditing({ type: "layout", base: realProject, action });
                  }}
                  onClose={() => setLayoutWindow(null)}
                />
              )}
              {fieldSectionId &&
                (() => {
                  const section = sections!.find((s) => s.id === fieldSectionId)!;
                  // In a split the section field stays live beside the other one; only the
                  // active field takes the height tool (docs/SPLITSCREEN.md).
                  const field = fieldProps("section");
                  const sectionActive = section.id === activeSection;
                  return (
                    <div
                      role="tabpanel"
                      aria-label={section.name}
                      className={cn("z-30", field?.className ?? "absolute inset-0")}
                      style={field?.style}
                      data-split-field={field?.["data-split-field"]}
                      data-split-active={field?.["data-split-active"]}
                      onClickCapture={field?.onClickCapture}
                    >
                      <ViewErrorBoundary label={section.name} resetKey={project}>
                        <SectionDrawingView
                          key={section.id}
                          project={project}
                          section={section}
                          cutFill={cutFill}
                          denominator={
                            shownSectionDocument?.denominator ?? planDenominator(project)
                          }
                          document={
                            shownSectionDocument
                              ? {
                                  name: shownSectionDocument.name,
                                  scale: drawingInfo(realProject, shownSectionDocument.id).scale,
                                }
                              : null
                          }
                          onSaveDocument={() => setSectionDocumentWindow(section.id)}
                          selectedIds={selectedIdSet}
                          snap={snap}
                          onSettings={() => openSectionWindow(section.id)}
                          heightTool={
                            sectionActive &&
                            tool === "dimension" &&
                            toolDefaults.dimension.orientation === "height"
                              ? { kind: toolDefaults.dimension.heightKind ?? "shell" }
                              : null
                          }
                          onAddHeightMarks={(marks) =>
                            changeHeightMarks(
                              () => addHeightMarks(project, section.id, marks),
                              `${marks.points.length} Höhenkote(n) erstellt`,
                            )
                          }
                          onUpdateHeightMarks={(id, changes) =>
                            changeHeightMarks(
                              () => updateHeightMarks(project, section.id, id, changes),
                              changes.kind ? "Kotenart geändert" : "Höhenkoten verschoben",
                            )
                          }
                          onRemoveHeightMarks={(id) =>
                            changeHeightMarks(
                              () => removeHeightMarks(project, section.id, id),
                              "Höhenkoten gelöscht",
                            )
                          }
                        />
                      </ViewErrorBoundary>
                    </div>
                  );
                })()}
              {layerActivation && (
                <DocumentLayerNotice
                  key={layerActivation.layerIds.join(":")}
                  project={project}
                  activeDocumentId={activeDocumentId}
                  activation={layerActivation}
                />
              )}
              {activeDocumentId && !activeDocument ? (
                <p role="alert" className="p-4">
                  Das Abbild ist nicht vorhanden. Mit Projekt-Undo wiederherstellen oder
                  Arbeitsmodell öffnen.
                </p>
              ) : (
                <>
                  <div
                    className="absolute isolate"
                    inert={activeCalculation !== null}
                    style={
                      !split
                        ? {
                            left: -insets.left,
                            top: -insets.top,
                            right: -insets.right,
                            bottom: -insets.bottom,
                          }
                        : { inset: 0 }
                    }
                  >
                    <ViewErrorBoundary label="Diese Ansicht" resetKey={project}>
                      {keepViewport(
                        <ViewportManager
                          safe={split ? undefined : insets}
                          startupNotice={
                            autosave.startupOffer && autosave.startupOffer.kind !== "empty" ? (
                              <RecoveryStartupNotice
                                offer={autosave.startupOffer}
                                onContinue={autosave.continueStartup}
                                onOpen={() => setRecoveryOpen(true)}
                              />
                            ) : undefined
                          }
                          key={viewKey}
                          cameraKey={viewKey}
                          pdfRequest={
                            pdfRequest && space && pdfRequest.target === `${space.kind}:${space.id}`
                              ? pdfRequest
                              : null
                          }
                          backdrop={space ? spaceBackdrop(realProject, space) : undefined}
                          underlay={
                            activeBlock
                              ? titleBlockUnderlay(activeBlock.sheet)
                              : layoutSpace
                                ? layoutUnderlay(layoutSpace.sheet)
                                : undefined
                          }
                          documentFraming={activeDocument?.framing}
                          onPlanCapture={onPlanCapture}
                          viewContext={viewContext}
                          onScale={(denominator) =>
                            viewContext.binding.kind === "drawing-document"
                              ? dispatchEditing({
                                  type: "document",
                                  base: project,
                                  action: {
                                    kind: "scale",
                                    id: viewContext.binding.documentId,
                                    denominator,
                                  },
                                })
                              : dispatchEditing({
                                  type: "view-scale",
                                  view: viewContext.binding,
                                  denominator,
                                })
                          }
                          pickupScope={measurementContext}
                          onPickup={pickupFrom}
                          onContextMenu={openContextMenu}
                          onElementSettings={openElementSettings}
                          zoomSlot={zoomSlot}
                          placement={
                            windowPlacement
                              ? {
                                  measurement:
                                    measurement.adapter && measurementMode === "distance"
                                      ? measurement.value
                                      : (calibration.measurement ?? undefined),
                                  angleMeasurement:
                                    measurement.adapter && measurementMode === "angle"
                                      ? measurement.angle
                                      : undefined,
                                  areaMeasurement:
                                    measurement.adapter && measurementMode === "area"
                                      ? measurement.area
                                      : undefined,
                                  finish:
                                    measurement.adapter && measurementMode === "area"
                                      ? measurement.finish
                                      : undefined,
                                  target: interaction.target,
                                  previewProject: windowPlacement.previewProject,
                                  aim: interaction.draft.move,
                                  pick: (point, candidate) => {
                                    interaction.pick(point, candidate);
                                    if (windowTool.pickingHost || doorTool.pickingHost)
                                      setDemandPosition({
                                        x: lastPointer.current.x + 16,
                                        y: lastPointer.current.y + 16,
                                      });
                                  },
                                }
                              : groupMove.active
                                ? {
                                    target: interaction.target,
                                    geometryPreview: groupMove.adapter?.geometryPreview,
                                    axisConstraint: groupMove.adapter?.axisConstraint,
                                    aim: interaction.draft.move,
                                    pick: groupMove.pickingOrigin
                                      ? (point) => {
                                          groupMove.pickOrigin(point);
                                          setDemandPosition({
                                            x: lastPointer.current.x + 16,
                                            y: lastPointer.current.y + 16,
                                          });
                                        }
                                      : interaction.pick,
                                  }
                                : groupRotate.active
                                  ? {
                                      target: interaction.target,
                                      geometryPreview: groupRotate.adapter?.geometryPreview,
                                      rotationGuide: groupRotate.pivot
                                        ? {
                                            pivot: groupRotate.pivot,
                                            reference: groupRotate.session?.reference ?? null,
                                          }
                                        : undefined,
                                      aim: interaction.draft.move,
                                      pick:
                                        groupRotate.stage === "pivot"
                                          ? (point) => groupRotate.pickPivot(point)
                                          : interaction.pick,
                                    }
                                  : groupMirror.active
                                    ? {
                                        target: interaction.target,
                                        geometryPreview: groupMirror.adapter?.geometryPreview,
                                        mirrorGuide: groupMirror.origin
                                          ? { origin: groupMirror.origin }
                                          : undefined,
                                        aim: interaction.draft.move,
                                        pick:
                                          groupMirror.stage === "origin"
                                            ? (point) => {
                                                try {
                                                  groupMirror.pickOrigin(point);
                                                  setModelError("");
                                                } catch (error) {
                                                  setModelError(
                                                    error instanceof Error
                                                      ? error.message
                                                      : "Spiegeln nicht möglich.",
                                                  );
                                                }
                                              }
                                            : interaction.pick,
                                      }
                                    : undefined
                          }
                          project={project}
                          objectGhost={
                            tool === "library" && !libraryOpen ? toolDefaults.object : undefined
                          }
                          drawingPreview={activeChain?.preview}
                          drawingProjectAt={
                            drawingOrigin ? interaction.adapter?.previewProject : undefined
                          }
                          referenceSelection={referenceSelection}
                          selection={selection}
                          selections={selections}
                          onSelectMany={selectMany}
                          snapping={
                            interaction.adapter?.snapping ??
                            (tool === "wall"
                              ? wallStartSnapPolicy
                              : (tool === "section" || tool === "elevation") &&
                                  sectionStart &&
                                  !sectionEnd
                                ? // Shift holds the line level or plumb, like any drawing.
                                  drawingSnapPolicy(sectionStart)
                                : null)
                          }
                          drawing={
                            (tool === "wall" ||
                              tool === "terrain" ||
                              tool === "column" ||
                              tool === "library" ||
                              tool === "roofWindow" ||
                              tool === "stair" ||
                              tool === "section" ||
                              tool === "elevation" ||
                              tool === "dimension" ||
                              tool === "text" ||
                              tool === "drawing" ||
                              pathDrawing ||
                              tool === "roof" ||
                              tool === "room") &&
                            mode === "2D"
                          }
                          endpointSnap={
                            pathDrawing ||
                            tool === "terrain" ||
                            tool === "roof" ||
                            tool === "measure" ||
                            tool === "select" ||
                            tool === "wall" ||
                            tool === "column" ||
                            tool === "library" ||
                            tool === "roofWindow" ||
                            tool === "stair" ||
                            tool === "section" ||
                            tool === "elevation" ||
                            tool === "dimension" ||
                            tool === "text" ||
                            tool === "drawing" ||
                            tool === "window" ||
                            tool === "door" ||
                            // The corner of a new underlay snaps like any point (B1).
                            tool === "underlay"
                          }
                          hoverDwellMs={hoverDwellMs}
                          start={
                            pathDrawing
                              ? (pathPoints.at(-1) ?? null)
                              : tool === "section" || tool === "elevation"
                                ? sectionEnd
                                  ? null
                                  : sectionStart
                                : tool === "stair"
                                  ? // After the run direction only the side of the turn is chosen.
                                    stairDirection === null
                                    ? stairStart
                                    : null
                                  : wallStart
                          }
                          draftPoints={pathDrawing ? pathPoints : []}
                          draftFinishable={
                            tool === "dimension"
                              ? (dimensionDraft?.points.length ?? 0) >= 2
                              : tool === "wall"
                                ? (activeChain?.wallIds.length ?? 0) > 0
                                : pathPoints.length >= 2
                          }
                          onArmedPick={
                            armedCommand
                              ? (target, point) => {
                                  armedPick.current = { command: armedCommand, point };
                                  setArmedCommand(null);
                                  selectElement(target);
                                }
                              : undefined
                          }
                          closeAtStart={pathClosure !== "none" || !!activeChain}
                          closeFrom={activeChain?.points}
                          roofGuide={roofLine ? { ...roofLine, rise: roofRise } : null}
                          draftFill={
                            tool === "hatch"
                              ? hatchFill
                              : tool === "drawing"
                                ? { color: "#0284c7", opacity: 0.08 }
                                : undefined
                          }
                          placedDrawings={placedDrawingViews}
                          onDrawingMask={(id, mask) => {
                            const view = placedDrawingViews?.find((v) => v.id === id);
                            if (!view) return;
                            try {
                              dispatchEditing({
                                type: "project",
                                project: setDrawing(project, id, { mask }, view.limit),
                              });
                              setModelError("");
                            } catch (error) {
                              setModelError(
                                error instanceof Error ? error.message : "Maske nicht möglich.",
                              );
                            }
                          }}
                          draftPattern={
                            tool === "hatch" ? toolDefaults.hatch.patternDefinition : undefined
                          }
                          draftShape={
                            tool === "slab"
                              ? "slab"
                              : tool === "slabOpening"
                                ? "slabOpening"
                                : tool === "room" && !roomByWalls
                                  ? "room"
                                  : roofPhase === "outline"
                                    ? "roof"
                                    : undefined
                          }
                          draftCircle={
                            circleTool
                              ? (point) =>
                                  pathPoints[0]
                                    ? {
                                        center: pathPoints[0],
                                        diameter:
                                          2 *
                                          Math.hypot(
                                            point.x - pathPoints[0].x,
                                            point.y - pathPoints[0].y,
                                          ),
                                      }
                                    : null
                              : undefined
                          }
                          draftPatternRotation={toolDefaults.hatch.patternRotation}
                          draftPatternSize={toolDefaults.hatch.patternSize}
                          draftContour={
                            tool === "drawing" && drawingSource(toolDefaults.drawing.documentId)
                              ? (point) => {
                                  const source = drawingSource(toolDefaults.drawing.documentId)!;
                                  return maskOnPaper({
                                    position: point,
                                    mask: frameMask(source.framing, source.document.denominator),
                                  });
                                }
                              : areaTool && construction !== "polygon"
                                ? (point) =>
                                    circleTool
                                      ? slabOpeningOutline({
                                          circle: {
                                            center: pathPoints[0] ?? point,
                                            diameter:
                                              2 *
                                              Math.hypot(
                                                point.x - (pathPoints[0] ?? point).x,
                                                point.y - (pathPoints[0] ?? point).y,
                                              ),
                                          },
                                        })
                                      : construction === "boundary"
                                        ? (findHatchBoundary?.(point) ?? [])
                                        : rectangleContour(construction, [...pathPoints, point])
                                : undefined
                          }
                          wallOutlineWidth={wallWidth}
                          cutFill={cutFill}
                          showRenovation={showRenovation}
                          gridSettings={gridSettings}
                          snap={snap}
                          ortho={ortho}
                          onSelect={selectElement}
                          onContourStretch={(target, index, anchor) => {
                            if (
                              target.kind === "reference" ||
                              target.kind === "door" ||
                              target.kind === "column" ||
                              target.kind === "dimension" ||
                              target.kind === "text" ||
                              target.kind === "stair" ||
                              target.kind === "railing" ||
                              target.kind === "roofWindow" ||
                              target.kind === "object" ||
                              target.kind === "freeElement" ||
                              target.kind === "terrain"
                            )
                              return;
                            if (
                              referenceSelection.selecting ||
                              !visibleLayerTarget(
                                visibilityNow.current.project,
                                visibilityNow.current.visibility,
                                target,
                              )
                            )
                              return;
                            // Mask edges of a placed drawing come with ZW3.
                            if (target.kind === "drawing") return;
                            cancelInteraction();
                            setSelection(target);
                            setTool("select");
                            setDemandOpen(false);
                            setModelError("");
                            dispatchEditing({
                              type: "begin",
                              target,
                              action: "edge",
                              index,
                              anchor,
                            });
                          }}
                          onCornerPick={(target, index, anchor) => {
                            // E1: columns and stairs move whole, with the clicked corner as handle.
                            if (target.kind === "column" || target.kind === "stair") {
                              if (
                                referenceSelection.selecting ||
                                !visibleLayerTarget(
                                  visibilityNow.current.project,
                                  visibilityNow.current.visibility,
                                  target,
                                )
                              )
                                return false;
                              cancelInteraction();
                              setDemandOpen(false);
                              setModelError("");
                              groupMove.begin(anchor);
                              return true;
                            }
                            if (
                              !(target.kind === "wall" || isVertexTarget(target)) ||
                              referenceSelection.selecting ||
                              !visibleLayerTarget(
                                visibilityNow.current.project,
                                visibilityNow.current.visibility,
                                target,
                              )
                            )
                              return false;
                            cancelInteraction();
                            setPickedPoint({ index, anchor, edgeIndex: null });
                            setTool("select");
                            setDemandOpen(false);
                            setModelError("");
                            dispatchEditing({
                              type: "begin",
                              target,
                              action: "point",
                              index,
                              anchor,
                            });
                            return true;
                          }}
                          onEditCancel={() =>
                            measurement.adapter
                              ? interaction.cancel()
                              : dispatchEditing({ type: "cancel" })
                          }
                          onPoint={(point, candidate, raw) =>
                            referenceSelection.selecting
                              ? undefined
                              : interaction.adapter
                                ? interaction.pick(point, candidate)
                                : drawPoint(point, candidate, raw)
                          }
                          editSession={editSession?.base === project ? editSession : null}
                          numericTarget={editSession ? interaction.target : undefined}
                          drawingTarget={drawingOrigin ? interaction.target : undefined}
                          onDrawingAim={drawingOrigin ? interaction.draft.move : undefined}
                          onEditAim={(_session, point) => interaction.draft.move(point)}
                          onEditDirection={(_session, point, candidate) =>
                            interaction.pick(point, candidate)
                          }
                          onEditCommit={(_session, point, candidate) =>
                            interaction.pick(point, candidate)
                          }
                          {...(tool === "dimension" ? { onFinish: finishDimension } : {})}
                          textPreview={
                            tool === "text" && textDraft?.content.trim()
                              ? {
                                  ...toolDefaults.text,
                                  position: textDraft.position,
                                  content: textDraft.content,
                                }
                              : undefined
                          }
                          // Section symbols belong to the building plan, not to a sheet (ZW4).
                          sections={space ? undefined : sections}
                          onSectionSettings={openSectionWindow}
                          onGuestWall={(id, open) => {
                            if (open) return openElementSettings({ kind: "wall", id });
                            const home = project.storeys.find((s) =>
                              s.walls.some((w) => w.id === id),
                            );
                            showNotice(
                              `Wand aus ${home?.name ?? "anderem Geschoss"} · Doppelklick öffnet sie dort`,
                            );
                          }}
                          selectedSectionId={tool === "select" ? selectedSectionId : null}
                          onSectionSelect={tool === "select" ? selectSection : undefined}
                          onSectionLine={moveSectionLine}
                          onTerrainPoint={(list, index, to) => {
                            try {
                              // The terrain stays selected, so the next grip is at hand.
                              changeProject(moveTerrainPoint(project, list, index, to), selection);
                              setModelError("");
                            } catch (error) {
                              setModelError(readableError(error, "Punkt nicht verschiebbar."));
                            }
                          }}
                          selectionAnchor={pickedPoint.anchor}
                          tracing={tracingView}
                          placedSnap={placedSnap}
                          onLineLength={(lineId, segment, length, direction) => {
                            try {
                              dispatchEditing({
                                type: "project",
                                project: setLineSegmentLength(
                                  project,
                                  lineId,
                                  segment,
                                  length,
                                  direction,
                                ),
                              });
                              setModelError("");
                            } catch (error) {
                              setModelError(
                                error instanceof Error ? error.message : "Länge nicht möglich.",
                              );
                            }
                          }}
                          sectionDraft={
                            tool === "section" && sectionStart
                              ? {
                                  start: sectionStart,
                                  end: sectionEnd,
                                  mark: nextSectionLabel(project, sectionDefaults).mark,
                                  symbolSize: sectionDefaults.symbolSize,
                                }
                              : tool === "elevation" && sectionStart
                                ? {
                                    start: sectionStart,
                                    end: sectionEnd,
                                    mark: nextSectionLabel(project, elevationDefaults, "elevation")
                                      .mark,
                                    symbolSize: elevationDefaults.symbolSize,
                                    kind: "elevation" as const,
                                  }
                                : undefined
                          }
                          stairDraft={
                            tool === "stair" && stairStart
                              ? {
                                  start: stairStart,
                                  direction: stairDirection,
                                  values:
                                    stairTread !== null
                                      ? { ...stairValues(toolDefaults.stair), tread: stairTread }
                                      : stairValues(toolDefaults.stair),
                                  storeyHeight: storeyOf(project).height ?? null,
                                }
                              : undefined
                          }
                          dimensionPreview={dimensionPreview}
                          staleDimensionIds={dimensionStale?.set}
                          dimensionDraft={
                            tool === "dimension" &&
                            dimensionDraft &&
                            (dimensionDraft.edit || toolDefaults.dimension.orientation !== "height")
                              ? {
                                  orientation:
                                    dimensionDraft.edit?.orientation ??
                                    (toolDefaults.dimension.orientation === "height"
                                      ? "horizontal"
                                      : toolDefaults.dimension.orientation),
                                  line: dimensionDraft.line,
                                  points: dimensionDraft.points,
                                  mode: dimensionDraft.edit?.mode,
                                  style: dimensionDraft.edit
                                    ? (storeyOf(project).dimensions?.find(
                                        (d) => d.id === dimensionDraft.edit!.id,
                                      ) ?? {})
                                    : {
                                        ...toolDefaults.dimension,
                                        units:
                                          toolDefaults.dimension.units ??
                                          dimensionUnitsFor(numbers.lengthDisplay),
                                      },
                                }
                              : undefined
                          }
                          {...(tool === "wall" ||
                          (tool === "line" && lineKind === "polyline") ||
                          tool === "railing" ||
                          (areaTool && construction === "polygon")
                            ? {
                                onFinish: () => {
                                  if (!referenceSelection.selecting) {
                                    if (tool === "wall") finishChain();
                                    else finishPath();
                                  }
                                },
                              }
                            : {})}
                          mode={mode}
                          grid={grid && !layoutSpace}
                        />,
                      )}
                    </ViewErrorBoundary>
                  </div>
                  {(groupMove.adapter ||
                    (editSession && ["move", "point"].includes(editSession.action))) &&
                    mode === "3D" && (
                      <MovementAxisControls
                        project={project}
                        targets={selections}
                        vertical={groupMove.axis === "z"}
                        onVertical={groupMove.canUseZ ? () => groupMove.setAxis("z") : undefined}
                        onDirection={(angle) => {
                          groupMove.setAxis("xy", angle);
                          interaction.draft.change(angle, interaction.draft.length);
                        }}
                      />
                    )}
                  {groupMirror.active && (
                    <p
                      role="status"
                      className="pointer-events-none absolute bottom-12 left-3 rounded bg-popover px-2 py-1 text-xs"
                    >
                      {groupMirror.stage === "origin"
                        ? "Spiegeln: ersten Achspunkt anklicken · Esc verwirft"
                        : `Spiegeln: Achsrichtung anklicken · Tab: Achswinkel · Umschalt 45° · ${hotkeyLabel(resolvedHotkeys(project.hotkeys)["copy-toggle"])}: Kopie · Esc verwirft`}
                    </p>
                  )}
                  {groupRotate.active && (
                    <p
                      role="status"
                      className="pointer-events-none absolute bottom-12 left-3 rounded bg-popover px-2 py-1 text-xs"
                    >
                      {groupRotate.stage === "pivot"
                        ? "Drehen: Drehpunkt anklicken · Esc verwirft"
                        : groupRotate.stage === "reference"
                          ? "Drehen: Bezugsrichtung anklicken · Umschalt 45° · Esc verwirft"
                          : `Drehen: Zielrichtung anklicken · Tab: Winkel · Umschalt 45° · ${hotkeyLabel(resolvedHotkeys(project.hotkeys)["copy-toggle"])}: Kopie · Esc verwirft`}
                    </p>
                  )}
                  {groupMove.active && (
                    <p
                      role="status"
                      className="pointer-events-none absolute bottom-12 left-3 rounded bg-popover px-2 py-1 text-xs"
                    >
                      {groupMove.pickingOrigin
                        ? mode === "3D"
                          ? "Ursprung frei anklicken · sichtbare Wandecken aller Geschosse rasten ein"
                          : "Bewegungsursprung im Grundriss anklicken"
                        : groupMove.axis === "z"
                          ? "Z: Maus oder signierten Versatz eingeben · Klick platziert · Esc verwirft"
                          : "Klick platziert die Auswahl · Tab: Länge/Winkel · Esc verwirft"}
                    </p>
                  )}
                  {tool === "wall" && (
                    <p
                      role="status"
                      className="pointer-events-none absolute bottom-12 left-3 rounded bg-popover px-2 py-1 text-xs"
                    >
                      Wandkette: Klick setzt Abschnitt · Doppelklick/Enter beendet · Esc verwirft
                    </p>
                  )}
                  <InteractionInput
                    interaction={interaction}
                    position={pinnedInput ?? demandPosition}
                    onPosition={pinInput}
                    onResetPosition={unpinInput}
                  />
                </>
              )}
              {(modelError || editing.error) && (
                <p
                  role="alert"
                  className="absolute left-3 top-20 z-30 max-w-sm rounded bg-popover p-2 text-xs text-destructive"
                >
                  {modelError || editing.error}
                </p>
              )}
              {exportMessage && (
                <p
                  role="status"
                  className="pointer-events-none absolute left-3 top-14 z-40 max-w-sm rounded border border-border bg-popover/95 px-3 py-2 text-xs text-foreground shadow-lg"
                >
                  {exportMessage}
                </p>
              )}
              <DimensionRuleDialog
                open={dimensionRuleOpen}
                rule={projectDimensionRule(project)}
                officeRule={officeDimensionRule}
                onClose={() => setDimensionRuleOpen(false)}
                onSave={(rule) => {
                  try {
                    dispatchEditing({ type: "project", project: setDimensionRule(project, rule) });
                    setDimensionRuleOpen(false);
                    showNotice("Bemaßungsvorlage im Projekt gespeichert");
                  } catch (error) {
                    setModelError(
                      error instanceof Error ? error.message : "Vorlage nicht gespeichert.",
                    );
                  }
                }}
                onSaveOffice={(rule) => {
                  writeOfficeDimensionRule(window.localStorage, rule);
                  setOfficeDimensionRule(rule);
                }}
              />
              {!referenceSelection.selecting && (
                <AiCommandBar
                  revision={revision}
                  submit={commandSubmit}
                  onPreviewCommand={setCommandPreview}
                  onResetHull={
                    commandPreview?.command === "dimension.auto" &&
                    commandPreview.notes.some((note) => note.endsWith(KUBATUR_STORED_NOTE))
                      ? () =>
                          setCommandSubmit({
                            request: {
                              command: "dimension.auto",
                              params: {
                                ...(commandPreview.params["storey"] !== undefined
                                  ? { storey: commandPreview.params["storey"] }
                                  : {}),
                                hull: "reset",
                              },
                            },
                            text: commandSubmit?.text ?? commandPreview.title,
                            nonce: Date.now(),
                          })
                      : undefined
                  }
                  calibration={calibration.commandContext}
                  targets={selections}
                  visibility={visibility}
                  project={project}
                  onSelectTargets={(targets) => {
                    // Answered elements of one other storey: that storey becomes the working
                    // storey first, as with clicking them (docs/MODELLFRAGEN.md).
                    const owners = new Set(targets.map((t) => workingStoreyForTarget(project, t)));
                    const owner = owners.size === 1 ? [...owners][0] : null;
                    if (owner && owner !== storeyOf(project).id) {
                      try {
                        const active = selectWorkingStorey(project, project, owner);
                        setActiveDocumentId(null);
                        dispatchEditing({ type: "working-storey", base: project, storeyId: owner });
                        selectMany(targets, active);
                        return;
                      } catch {
                        /* Storey without height: select in place. */
                      }
                    }
                    selectMany(targets);
                  }}
                  onApplyCommand={(preview, checked) => {
                    // A catalogue command (docs/BEFEHLSSCHICHT.md): only for the revision and
                    // model it was checked on, one Undo step.
                    assertRevision(checked);
                    const next = applyCommand({ project, revision }, preview, { visibility });
                    cancelInteraction();
                    setDemandOpen(false);
                    // An open proposal of the AI is decided by this click (docs/MCP.md, part 2).
                    const proposed =
                      mcpOpenTicket.current && mcpProposals.current.get(mcpOpenTicket.current);
                    if (proposed)
                      storeMcpProposal(
                        proposalAfterApply(proposed.proposal, {
                          command: preview.command,
                          params: preview.params,
                        }),
                      );
                    dispatchEditing({ type: "project", project: next });
                  }}
                  onApplyChange={(preview, scope, checked) => {
                    assertRevision(checked);
                    // One checked model state, one Undo step (docs/MODELLAENDERUNGEN.md); all or
                    // nothing unless the user chose "Nur die passenden" (docs/BEFEHLSSCHICHT.md).
                    const next = applyModelChange(project, visibility, preview, scope);
                    cancelInteraction();
                    setDemandOpen(false);
                    dispatchEditing({ type: "project", project: next });
                  }}
                  onExecute={(preview, checked) => {
                    assertRevision(checked);
                    const next = applySelectionCommand(
                      project,
                      selections,
                      visibility,
                      preview,
                      calibration.commandContext,
                    );
                    cancelInteraction();
                    setDemandOpen(false);
                    dispatchEditing({ type: "project", project: next });
                  }}
                />
              )}
              {dimensionStale && commandPreview?.command !== "dimension.auto" && (
                <div
                  role="status"
                  aria-label="Bemaßung nicht mehr aktuell"
                  className="absolute left-1/2 top-24 z-30 flex -translate-x-1/2 items-center gap-2 rounded-md border border-amber-500/50 bg-popover/90 px-3 py-1.5 text-xs shadow-sm backdrop-blur"
                >
                  <span>
                    Bemaßung nicht mehr aktuell
                    <span className="text-muted-foreground">
                      {" · "}
                      {storeyOf(project).name}
                    </span>
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-xs"
                    title="Zeigt die neue Bemaßung als Vorschau mit der Gebäudehülle"
                    onClick={() => {
                      const storey = storeyOf(project);
                      setCommandSubmit({
                        request: { command: "dimension.auto", params: { storey: storey.id } },
                        text: `${storey.name} bemaßen`,
                        nonce: Date.now(),
                      });
                    }}
                  >
                    Anzeigen
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-6 px-2 text-xs"
                    title="Bemaßt das Geschoss neu, ein Rückgängig-Schritt"
                    onClick={() => {
                      try {
                        const state = { project, revision };
                        const preview = runCommand(
                          state,
                          {
                            command: "dimension.auto",
                            params: { storey: storeyOf(project).id },
                          },
                          { visibility, newId: (kind) => `${kind}-${crypto.randomUUID()}` },
                        );
                        const next = applyCommand(state, preview, { visibility });
                        cancelInteraction();
                        dispatchEditing({ type: "project", project: next });
                        setModelError("");
                        showNotice("Bemaßung aktualisiert.");
                      } catch (error) {
                        setModelError(readableError(error, "Bemaßung nicht möglich."));
                      }
                    }}
                  >
                    Aktualisieren
                  </Button>
                </div>
              )}
              {mcpStatus?.running && (
                <button
                  type="button"
                  className="absolute right-3 top-12 z-30 rounded-md border border-amber-500/50 bg-popover/90 px-2 py-1 text-[11px] shadow-sm backdrop-blur"
                  title="Eine KI kann sich mit diesem Programm verbinden und das offene Modell lesen. Klick öffnet die Einstellungen."
                  onClick={() => setMcpOpen(true)}
                >
                  KI-Anschluss an
                </button>
              )}
              <div
                className="pointer-events-none absolute left-3 top-12 z-30 rounded border border-border bg-popover/70 px-2 py-1 font-mono text-[9px] text-muted-foreground opacity-0 backdrop-blur transition-opacity data-[visible=true]:opacity-100"
                data-visible={notice !== "Ready"}
              >
                {notice}
              </div>
              {!navigatorOpen && (
                <Button
                  variant="outline"
                  size="icon"
                  className="absolute right-3 top-12 z-30 size-8 bg-popover/75"
                  onClick={() => setNavigatorOpen(true)}
                  aria-label="Open project navigator"
                >
                  <PanelRightOpen />
                </Button>
              )}
            </div>
          </div>
          <section
            ref={propertiesRef}
            tabIndex={-1}
            aria-label="Werkzeugeigenschaften"
            className="glass-panel-strong props-inline absolute z-20 overflow-hidden rounded-[14px] outline-none focus-visible:ring-2 focus-visible:ring-primary"
            style={{
              height: PROPERTIES_HEIGHT,
              top: CHROME_TOP,
              left: CHROME_MARGIN,
              // Ends before the navigator, as in Variante 2 (V3).
              right: navigatorShown
                ? CHROME_MARGIN + clampNavigatorWidth(navigatorWidth) + PALETTE_GAP
                : CHROME_MARGIN,
            }}
          >
            {/* One row across the whole width (UI1); what does not fit scrolls sideways by wheel,
                touchpad or dragging a free spot, without a visible bar, and fades out on the side
                where more waits (UI2). Fields that wrap or stack elsewhere stay in the row. */}
            <div
              ref={propertiesRow}
              data-more={propertiesMore}
              className="edge-fade scrollbar-none flex h-full items-center gap-4 overflow-x-auto overflow-y-hidden whitespace-nowrap px-3 py-1 [&_.flex-wrap]:flex-nowrap [&_.grid]:auto-cols-max [&_.grid]:grid-flow-col [&>*]:shrink-0"
              onScroll={(event) => measurePropertiesRow(event.currentTarget)}
              onWheel={(event) => {
                const row = event.currentTarget;
                if (event.deltaX || !event.deltaY || row.scrollWidth <= row.clientWidth) return;
                row.scrollLeft += event.deltaY;
              }}
              onPointerDown={(event) => {
                // Dragging a free spot (not a field or button) scrolls the row.
                if (
                  event.button !== 0 ||
                  (event.target as Element).closest(
                    "input,select,textarea,button,label,a,[role=button]",
                  )
                )
                  return;
                rowDrag.current = {
                  id: event.pointerId,
                  x: event.clientX,
                  left: event.currentTarget.scrollLeft,
                };
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                const drag = rowDrag.current;
                if (drag?.id === event.pointerId)
                  event.currentTarget.scrollLeft = drag.left - (event.clientX - drag.x);
              }}
              onPointerUp={() => (rowDrag.current = null)}
              onPointerCancel={() => (rowDrag.current = null)}
            >
              <>
                <div className="flex shrink-0 items-center gap-3">
                  {/* Pictogram of the tool, or of the selected element (M3), instead of a title. */}
                  {(() => {
                    // Pictogram and name of the tool or the selected element, then a divider (P4).
                    const kind = tool === "select" && selection ? selection.kind : tool;
                    const name = pictogramOf(kind);
                    const label = kindName(kind);
                    return name ? (
                      <span className="flex shrink-0 items-center gap-2 border-r border-[rgb(14_40_60/8%)] pr-3.5">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--akzent-weich)]">
                          <Pictogram group="werkzeuge" name={name} active size={18} />
                        </span>
                        {label && (
                          <span className="text-[12px] font-semibold text-foreground">{label}</span>
                        )}
                      </span>
                    ) : null;
                  })()}
                  <h2 className="sr-only">Werkzeugeigenschaften</h2>
                  {tool === "select" && (
                    <LayerProperties
                      key={`layer:${propertyFormKey(project, selection)}`}
                      project={project}
                      selection={selection}
                      disabled={referenceSelection.selecting}
                      onAssign={(base, target, layerId) => {
                        if (referenceSelection.selecting) return;
                        dispatchEditing({
                          type: "assign-layer",
                          base,
                          target,
                          selection: currentSelection.current,
                          layerId,
                        });
                        setDemandOpen(false);
                        setModelError("");
                      }}
                    />
                  )}
                </div>
                {tool === "underlay" || imageTool.active || imageTool.busy || imageTool.error ? (
                  toolFields("underlay")
                ) : tool === "measure" ? (
                  <div className="flex items-center gap-3 text-xs">
                    <label>
                      Messart{" "}
                      <select
                        aria-label="Messart"
                        value={measurementMode}
                        onChange={(e) => setMeasurementMode(e.target.value as MeasurementMode)}
                        className="rounded border bg-background p-1"
                      >
                        <option value="distance">Strecke</option>
                        <option value="area">Fläche</option>
                        <option value="angle">Winkel</option>
                      </select>
                    </label>
                    <span role="status">
                      {measurementMode === "angle"
                        ? "Schenkelpunkt → Scheitel → Schenkelpunkt · Esc: Beenden"
                        : measurementMode === "area"
                          ? "Punkte setzen · Doppelklick schließt · Danach Klick für neue Messung · Esc: Beenden"
                          : "Zwei Punkte anklicken · Danach Klick für neue Messung · Esc: Beenden"}
                    </span>
                    <Button size="sm" variant="ghost" onClick={measurement.reset}>
                      Neue Messung
                    </Button>
                    {measurement.error && <span role="alert">{measurement.error}</span>}
                  </div>
                ) : tool === "drawing" ? (
                  toolFields("drawing")
                ) : tool === "wall" ||
                  tool === "column" ||
                  tool === "library" ||
                  tool === "railing" ||
                  tool === "terrain" ||
                  tool === "roofWindow" ||
                  tool === "stair" ||
                  tool === "section" ||
                  tool === "elevation" ||
                  tool === "dimension" ||
                  tool === "text" ||
                  tool === "window" ||
                  tool === "door" ? (
                  toolFields(tool)
                ) : tool === "room" && mode === "2D" ? (
                  <RoomToolFields
                    construction={roomConstruction}
                    onConstruction={(next) => {
                      setPathPoints([]);
                      setRoomConstruction(next);
                    }}
                    value={toolDefaults.room}
                    onChange={toolDefaults.setRoom}
                    layers={project.layers}
                    nextNumber={nextProjectRoomNumber(project)}
                    onOpenSettings={() => {
                      setSettingsWindow({ mode: "tool", tool: "room", section: "height-lines" });
                    }}
                  />
                ) : tool === "roof" && mode === "2D" ? (
                  <RoofToolFields
                    construction={hatchConstruction}
                    onConstruction={(construction) => {
                      setPathPoints([]);
                      setHatchConstruction(construction);
                    }}
                    value={toolDefaults.roof}
                    onChange={toolDefaults.setRoof}
                    layers={project.layers}
                    phase={roofPhase ?? "line"}
                  />
                ) : (tool === "slab" ||
                    tool === "slabOpening" ||
                    tool === "hatch" ||
                    tool === "line") &&
                  mode === "2D" ? (
                  toolFields(tool)
                ) : selection?.kind === "drawing" && selections.length === 1 ? (
                  drawingElementFields(selection.id, true)
                ) : selections.length > 1 ? (
                  <p className="p-3 text-xs text-muted-foreground" role="status">
                    {selections.length} Elemente ausgewählt.{" "}
                    {mode === "3D"
                      ? "Gemeinsam bewegen: im Grundriss, direkt in 3D oder per Modellbefehl."
                      : "Im Elementmenü „Auswahl frei bewegen“ wählen, dann Ursprung und Ziel anklicken."}
                  </p>
                ) : (
                  <BimInspector
                    key={propertyFormKey(project, selection)}
                    project={project}
                    selection={selection}
                    onChange={changeProject}
                    onWallOffset={(base, wallId, offset) =>
                      dispatchEditing({
                        type: "wall-offset",
                        base,
                        selection,
                        request: { projectId: base.id, wallId, offset },
                      })
                    }
                  />
                )}
                {/* A button of the selected wall: after its fields (docs/EIGENSCHAFTENLEISTE.md). */}
                {tool === "select" && selection?.kind === "wall" && (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={referenceSelection.selecting}
                    onClick={() => {
                      cancelInteraction();
                      setDemandOpen(false);
                      setCornerWall(selection.id);
                    }}
                  >
                    Wandanschluss vorschauen
                  </Button>
                )}
              </>
            </div>
          </section>
          <ToolDock
            dock={toolDock}
            onDock={setToolDock}
            stage={stageRef}
            top={CHROME_TOP + PROPERTIES_HEIGHT + PALETTE_GAP}
            right={insets.right}
          >
            {(grip, orientation) => (
              <ToolRail
                allowed={spaceTools ?? undefined}
                activeTool={tool}
                layout={toolLayout}
                onSelect={selectTool}
                onSettings={openToolDefaults}
                onCustomize={() => setRailCustomizing(true)}
                orientation={orientation}
                grip={grip}
              />
            )}
          </ToolDock>
          {railCustomizing && (
            <FloatingPanel
              open
              title="Werkzeugleiste anpassen"
              width={560}
              height={520}
              onClose={() => setRailCustomizing(false)}
            >
              <ToolRailCustomizer layout={toolLayout} onChange={setToolLayout} />
            </FloatingPanel>
          )}
          {navigatorShown && (
            <div
              className="absolute z-20 flex flex-col gap-2"
              style={{
                width: clampNavigatorWidth(navigatorWidth),
                top: CHROME_TOP,
                right: CHROME_MARGIN,
                bottom: STATUS_SPACE,
              }}
            >
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Navigatorbreite ziehen"
                title="Ziehen: Breite des Navigators"
                className="absolute -left-2 bottom-0 top-0 w-2 cursor-col-resize rounded hover:bg-primary/30"
                onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
                onPointerMove={(event) => {
                  if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
                  const stage = stageRef.current?.getBoundingClientRect();
                  if (stage) setNavigatorWidth(stage.right - CHROME_MARGIN - event.clientX);
                }}
              />
              <div className="min-h-0 flex-1">
                <ProjectNavigator
                  onBuildingChange={(base, change) =>
                    dispatchEditing({ type: "building", base, change })
                  }
                  onRenameStorey={(base, name) =>
                    dispatchEditing({
                      type: "rename-storey",
                      base,
                      request: { projectId: base.id, storeyId: storeyOf(base).id, name },
                    })
                  }
                  getPlanCapture={getPlanCapture}
                  activeDocumentId={activeDocumentId}
                  activeSectionId={activeSection}
                  onCreateSectionDocument={(id) => setSectionDocumentWindow(id)}
                  onOpenDocument={(id) => {
                    if (space && id) dispatchEditing({ type: "space", space: null });
                    cancelInteraction();
                    setSelection(null);
                    setDemandOpen(false);
                    setTool("select");
                    setMode("2D");
                    const doc = realProject.drawingDocuments?.find((d) => d.id === id);
                    const source = realProject.modelViews?.find((v) => v.id === doc?.modelViewId);
                    if (!source) return;
                    // A section or elevation document opens in its tab (docs/ABBILDER.md).
                    if (source.kind === "section") return openSectionDocument(doc!.id);
                    try {
                      selectWorkingStorey(realProject, realProject, source.storeyId);
                    } catch {
                      dispatchEditing({
                        type: "working-storey",
                        base: realProject,
                        storeyId: source.storeyId,
                      });
                      return;
                    }
                    dispatchEditing({
                      type: "working-storey",
                      base: realProject,
                      storeyId: source.storeyId,
                    });
                    setActiveDocumentId(id);
                  }}
                  onDocumentVisibility={(base, documentId, layerId, visible) =>
                    dispatchEditing({
                      type: "visibility",
                      base,
                      action: { kind: "set", layerId, visible },
                      scope: { kind: "drawing-document", documentId },
                    })
                  }
                  onDocumentAction={(base, action) =>
                    dispatchEditing({ type: "document", base, action })
                  }
                  onLayoutAction={(base, action) =>
                    dispatchEditing({ type: "layout", base, action })
                  }
                  onOpenLayout={(id) => selectCanvasTab(layoutTab(id))}
                  onTitleBlockAction={(base, action) =>
                    dispatchEditing({ type: "title-block", base, action })
                  }
                  onOpenTitleBlock={(id) => selectCanvasTab(titleBlockTab(id))}
                  onExportPdf={exportPdf}
                  staleLayouts={staleLayouts}
                  onRefreshLayout={(id) => {
                    refreshLayout(id);
                    showNotice("Plan aktualisiert.");
                  }}
                  activeTitleBlockId={space?.id ?? null}
                  activeLayoutId={activeLayout}
                  project={realProject}
                  active={
                    activeCalculation
                      ? [calculationTab(activeCalculation)]
                      : selectedSection
                        ? [selectedSection.id]
                        : selections.length
                          ? selections.map((t) => t.id)
                          : [storeyOf(project).id]
                  }
                  onClose={() => setNavigatorOpen(false)}
                  onSectionSettings={openSectionWindow}
                  onSelect={(id, _label, toggle) => {
                    if (
                      id === SECTIONS_FOLDER_ID ||
                      id === ELEVATIONS_FOLDER_ID ||
                      id === CALCULATIONS_FOLDER_ID
                    )
                      return;
                    const calculationId = tabCalculationId(id);
                    if (calculationId !== null)
                      return selectCanvasTab(calculationTab(calculationId));
                    if (sectionIds.has(id)) return selectCanvasTab(sectionTab(id));
                    if (realProject.storeys.some((s) => s.id === id)) {
                      // A storey always shows its plan: layout, section or Plankopf tab close.
                      if (space) dispatchEditing({ type: "space", space: null });
                      setActiveCalculation(null);
                      setActiveSectionId(null);
                      setActiveLayoutId(null);
                      setSectionDocumentId(null);
                      cancelInteraction();
                      setSelection(null);
                      setDemandOpen(false);
                      setTool("select");
                      setActiveDocumentId(null);
                      dispatchEditing({ type: "working-storey", base: realProject, storeyId: id });
                      return;
                    }
                    if (activeDocumentId) return;
                    selectElement(
                      selectionIndex(project).get(id) ?? null,
                      undefined,
                      undefined,
                      undefined,
                      undefined,
                      toggle,
                    );
                  }}
                />
              </div>
              <TracingPanel project={project} value={tracing} onChange={setTracing} />
            </div>
          )}
        </div>
        <div className="absolute inset-x-4 bottom-2 z-40">
          <StatusBar
            storeyName={storeyOf(project).name}
            recoveryStatus={
              <LocalRecoveryStatus
                autosave={autosave.state}
                project={project}
                context={editing.projectLoad ?? project.id}
                onOpen={() => setRecoveryOpen(true)}
              />
            }
            zoomSlot={setZoomSlot}
            zoomKind={space ? "layout" : mode === "3D" ? "solid" : "plan"}
            gridSettings={gridSettings}
            onGridSettings={space ? setPaperGridSettings : setPlanGridSettings}
            grid={grid}
            snap={snap}
            ortho={ortho}
            selection={selections.length}
            onGrid={() => setGrid((value) => !value)}
            onSnap={() => setSnap((value) => !value)}
            onOrtho={() => setOrtho((value) => !value)}
          />
        </div>
      </main>
    </CadAppearanceProvider>
  );
}
