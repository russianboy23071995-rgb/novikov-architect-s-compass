import type { Project } from "@/domain/project/schema";
import { createDerivedCache } from "@/domain/project/derived-cache";
import type { Section } from "@/domain/views/sections";
import type { DocumentFraming } from "@/domain/views/documents";
import {
  rememberedSectionDrawing,
  sectionExtent,
  type SectionDrawing,
} from "@/rendering/viewport/section-drawing";

/** Storey marks outside the border (BS1): triangle 2,5 mm on paper like the section symbol. */
export const MARK_PAPER = 0.0025;
/** Hatch spacing of cut layers: 1,5 mm on paper. */
export const HATCH_PAPER = 0.0015;

/** The section drawing, remembered per project and section and reused while nothing it reads
 * changes (docs/performance/SECTION_PARTS.md); a layout draws it every frame. A drawing that
 * cannot be computed comes back empty with its reason, so the section tab, the layout and the
 * filter show a message instead of taking the program down (docs/GROSSE_MODELLE.md, S2). */
export function cachedSectionDrawing(project: Project, section: Section): SectionDrawing {
  try {
    return rememberedSectionDrawing(project, section);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    const known = failed.get(project)?.get(section);
    if (known) return known;
    const empty: SectionDrawing = {
      cuts: [],
      views: [],
      levels: [],
      width: 0,
      bounds: null,
      error: `Die Zeichnung konnte nicht berechnet werden (${reason}). Das Modell ist unverändert.`,
    };
    const bySection = failed.get(project) ?? new WeakMap<Section, SectionDrawing>();
    bySection.set(section, empty);
    failed.set(project, bySection);
    return empty;
  }
}
// One stable empty drawing per failed project and section, so views do not redraw in a loop.
const failed = createDerivedCache<Project, WeakMap<Section, SectionDrawing>>();

/** Extent of the drawing with its storey marks at this scale (BS1, ZW4). */
export const sectionGraphicExtent = (drawing: SectionDrawing, denominator: number) =>
  sectionExtent(drawing, MARK_PAPER * denominator * 8);

/**
 * The frame a section or elevation document keeps (docs/ZEICHNUNG.md, ZW5): its whole drawing
 * now, so it stays when the model grows. Null when the line sees nothing. The zoom is unused for
 * sections; it only satisfies the frame schema.
 */
export function sectionFraming(
  project: Project,
  section: Section,
  denominator: number,
): DocumentFraming | null {
  const drawing = cachedSectionDrawing(project, section);
  if (!drawing.bounds) return null;
  const e = sectionGraphicExtent(drawing, denominator);
  return {
    center: { x: (e.minX + e.maxX) / 2, y: (e.minY + e.maxY) / 2 },
    width: e.maxX - e.minX,
    height: e.maxY - e.minY,
    pixelsPerMetre: 100,
  };
}
