import { PROJECT_SCHEMA_VERSION } from "../../domain/project/format.ts";
import { createImageAssetHandle } from "../../domain/elements/reference/model.ts";
import { assertProjectFileSize } from "./size.ts";
import { defaultHatchAppearance } from "../../domain/elements/hatch/model.ts";
import {
  validateLegacyProject,
  validateProject,
  validateProjectV2,
  validateProjectV3,
  validateProjectV4,
  validateProjectV5,
  validateProjectV6,
  validateProjectV7,
  validateProjectV8,
  validateProjectV9,
  validateProjectV10,
  validateProjectV11,
  validateProjectV12,
  validateProjectV13,
  validateProjectV14,
  validateProjectV15,
  validateProjectV16,
  validateProjectV17,
  validateProjectV18,
  projectV19Schema,
  projectV20Schema,
  projectV21Schema,
  projectV22Schema,
  projectV23Schema,
  projectV24Schema,
  projectV25Schema,
  projectV26Schema,
  projectV27Schema,
  projectV28Schema,
  projectV29Schema,
  projectV30Schema,
  projectV31Schema,
  projectV32Schema,
  projectV33Schema,
  projectV34Schema,
  projectV35Schema,
  projectV36Schema,
  projectV37Schema,
  projectV38Schema,
  projectV39Schema,
  projectV40Schema,
  projectV41Schema,
  projectV42Schema,
  projectV43Schema,
  projectV44Schema,
  projectV45Schema,
  projectV46Schema,
  projectV47Schema,
  projectV48Schema,
  projectV49Schema,
  projectV50Schema,
  projectV51Schema,
  projectV53Schema,
  projectV54Schema,
  projectV55Schema,
  projectV56Schema,
  projectV57Schema,
  projectV58Schema,
  projectV59Schema,
  projectV60Schema,
  projectV61Schema,
  projectV62Schema,
  projectV63Schema,
  projectV64Schema,
  projectV65Schema,
  projectV66Schema,
  projectV67Schema,
  projectV68Schema,
  projectV69Schema,
  projectV70Schema,
  projectV71Schema,
  projectV72Schema,
  projectV73Schema,
  projectV74Schema,
} from "../../domain/project/schema.ts";
import { withOpeningMarks } from "../../domain/elements/wall/opening-marks.ts";
import { withStoreyBindings } from "../../domain/elements/wall/height-binding.ts";
import type { Project } from "../../domain/project/schema.ts";
import {
  createStandardLayers,
  withColumnLayer,
  withStandardLayer,
} from "../../domain/layers/model.ts";
import { clearHeightLine } from "../../domain/elements/room/height-line.ts";

/** Own and fully storage-validate incoming assets once, before versioned project validation.
 * File inputs acquire handles here; recovery supplies its independently checked handles.
 * Handles are identity capabilities, never caller-supplied IDs or flags.
 */
export function loadProjectData(value: unknown): Project {
  if (
    typeof value === "object" &&
    value !== null &&
    "schemaVersion" in value &&
    typeof value.schemaVersion === "number" &&
    value.schemaVersion >= 9 &&
    value.schemaVersion <= PROJECT_SCHEMA_VERSION &&
    "assets" in value &&
    Array.isArray(value.assets)
  ) {
    value = { ...value, assets: value.assets.map(createImageAssetHandle) };
  }
  return migrateProjectData(value);
}

/** Parsing resolves a bound wall height to a placeholder 0; a chained step parses again, so the
 * disposable height is dropped as in stored files (gap found 29.10.2026 for schema 26/27).
 */
function withoutBoundHeights<
  T extends { storeys: { walls: { height: number; topBinding?: unknown }[] }[] },
>(project: T) {
  return {
    ...project,
    storeys: project.storeys.map((s) => ({
      ...s,
      walls: s.walls.map(({ height, ...w }) => (w.topBinding ? w : { ...w, height })),
    })),
  };
}

/** Fully validating version migration for file/recovery boundaries; runtime edits stay schema 34. */
export function migrateProjectData(value: unknown): Project {
  if (typeof value !== "object" || value === null || !("schemaVersion" in value))
    throw new Error("Missing project version");
  if (value.schemaVersion === 10) {
    const old = validateProjectV10(value);
    return migrateProjectData({ ...old, schemaVersion: 11, hatchPatterns: [] });
  }
  if (value.schemaVersion === 9) {
    const old = validateProjectV9(value);
    return migrateProjectData({ ...old, schemaVersion: 10 });
  }
  if (value.schemaVersion === 11)
    return migrateProjectData({ ...validateProjectV11(value), schemaVersion: 12 });
  if (value.schemaVersion === 12)
    return migrateProjectData({ ...validateProjectV12(value), schemaVersion: 13 });
  if (value.schemaVersion === 13)
    return migrateProjectData({ ...validateProjectV13(value), schemaVersion: 14 });
  if (value.schemaVersion === 14)
    return migrateProjectData({ ...validateProjectV14(value), schemaVersion: 15 });
  if (value.schemaVersion === 15)
    return migrateProjectData({ ...validateProjectV15(value), schemaVersion: 16 });
  if (value.schemaVersion === 16)
    return migrateProjectData({ ...validateProjectV16(value), schemaVersion: 17 });
  if (value.schemaVersion === 17)
    return migrateProjectData({ ...validateProjectV17(value), schemaVersion: 18 });
  if (value.schemaVersion === 18)
    return migrateProjectData({ ...validateProjectV18(value), schemaVersion: 19 });
  if (value.schemaVersion === 19) {
    const old = projectV19Schema.parse(value);
    const documents = new Set((old.drawingDocuments ?? []).map((d) => d.id));
    const share = <T extends { documentId?: string | undefined }>(element: T) => {
      if (element.documentId && !documents.has(element.documentId))
        throw new Error("Unbekanntes Abbild für 2D-Zeichnung.");
      const { documentId: _owner, ...shared } = element;
      return shared;
    };
    return migrateProjectData({
      ...old,
      schemaVersion: 20,
      storey: {
        ...old.storey,
        ...(old.storey.lines ? { lines: old.storey.lines.map(share) } : {}),
        hatches: old.storey.hatches.map(share),
      },
    });
  }
  if (value.schemaVersion === 20) {
    const old = projectV20Schema.parse(value);
    return migrateProjectData({
      ...old,
      schemaVersion: 21,
      storey: { ...old.storey, name: "Level 01" },
    });
  }
  if (value.schemaVersion === 21) {
    const old = projectV21Schema.parse(value);
    return migrateProjectData({
      ...old,
      schemaVersion: 22,
      storey: { ...old.storey, height: null },
    });
  }
  if (value.schemaVersion === 22)
    return migrateProjectData({
      ...projectV22Schema.parse(value),
      schemaVersion: 23,
      groundDatum: 0,
    });
  if (value.schemaVersion === 23) {
    const { storey, ...old } = projectV23Schema.parse(value);
    return migrateProjectData({
      ...old,
      schemaVersion: 24,
      groundStoreyId: storey.id,
      storeys: [storey],
    });
  }
  if (value.schemaVersion === 24) {
    const old = projectV24Schema.parse(value);
    return migrateProjectData({ ...old, schemaVersion: 25, storeys: old.storeys });
  }
  if (value.schemaVersion === 25)
    return migrateProjectData({ ...projectV25Schema.parse(value), schemaVersion: 26 });
  if (value.schemaVersion === 26)
    return migrateProjectData(
      withoutBoundHeights({ ...projectV26Schema.parse(value), schemaVersion: 27 }),
    );
  // Existing windows and doors receive position numbers in stored order (user decision 25.10.2026).
  if (value.schemaVersion === 27)
    return migrateProjectData(
      withoutBoundHeights(
        withOpeningMarks({ ...projectV27Schema.parse(value), schemaVersion: 28 }),
      ),
    );
  // Schema 28 files carry no slabs; the strict v28 schema rejects smuggled slab lists.
  if (value.schemaVersion === 28)
    return migrateProjectData(
      withoutBoundHeights({ ...projectV28Schema.parse(value), schemaVersion: 29 }),
    );
  // Walls bound to an assumed raw slab keep their top as storey binding (29.10.2026).
  // Goes straight to the current format: bound walls carry no stored height here, and schema
  // 29 files have no roofs, so the v30 step (roofs added in 31) has nothing to add.
  if (value.schemaVersion === 29)
    return validateProject({
      ...withStoreyBindings({ ...projectV29Schema.parse(value), schemaVersion: 30 }),
      schemaVersion: PROJECT_SCHEMA_VERSION,
    });
  // Schema 30 files carry no roofs; the strict v30 schema rejects smuggled roof lists.
  if (value.schemaVersion === 30)
    return migrateProjectData(
      withoutBoundHeights({ ...projectV30Schema.parse(value), schemaVersion: 31 }),
    );
  // Schema 31 files carry no rooms; the strict v31 schema rejects smuggled room lists.
  // Straight to the current format: rooms (32) and their height lines (33) are both absent.
  if (value.schemaVersion === 31)
    return validateProject(
      withoutBoundHeights({
        ...projectV31Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 32 rooms carry no height lines; they keep the defaults (absent field).
  if (value.schemaVersion === 32)
    return validateProject(
      withoutBoundHeights({
        ...projectV32Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 33 height lines were clear heights only; they keep that meaning with the default look.
  if (value.schemaVersion === 33) {
    const old = projectV33Schema.parse(value);
    return validateProject(
      withoutBoundHeights({
        ...old,
        schemaVersion: PROJECT_SCHEMA_VERSION,
        storeys: old.storeys.map((storey) => ({
          ...storey,
          ...(storey.rooms
            ? {
                rooms: storey.rooms.map(({ heightLines, ...room }) =>
                  heightLines
                    ? {
                        ...room,
                        heightLines: heightLines.map((h, i) => clearHeightLine(`h${i + 1}`, h)),
                      }
                    : room,
                ),
              }
            : {}),
        })),
      }),
    );
  }
  // Schema 34 walls carry no roof trims; the strict v34 schema rejects smuggled ones.
  if (value.schemaVersion === 34)
    return validateProject(
      withoutBoundHeights({
        ...projectV34Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 35 walls carry no renovation status (= Bestand); the strict v35 schema rejects one.
  if (value.schemaVersion === 35)
    return migrateProjectData(
      withoutBoundHeights({ ...projectV35Schema.parse(value), schemaVersion: 36 }),
    );
  // Schema 36 files carry no columns; they get the standard Stütze layer (docs/STUETZEN.md).
  if (value.schemaVersion === 36)
    return migrateProjectData(
      withColumnLayer(withoutBoundHeights({ ...projectV36Schema.parse(value), schemaVersion: 37 })),
    );
  // Schema 74 hatch deductions have no kind (docs/WOFLV_SCHNITTSTELLE.md, WS3).
  if (value.schemaVersion === 74)
    return validateProject(
      withoutBoundHeights({
        ...projectV74Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 73 hatches take nothing off a room area (docs/RAUMLISTE.md, R6).
  if (value.schemaVersion === 73)
    return validateProject(
      withoutBoundHeights({
        ...projectV73Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 72 storeys hold no correction of the Kubatur (docs/AUTO_BEMASSUNG.md, PR-D1).
  if (value.schemaVersion === 72)
    return validateProject(
      withoutBoundHeights({
        ...projectV72Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 71 files hold no dimensioning rule (docs/AUTO_BEMASSUNG.md, Bemaßungsvorlage).
  if (value.schemaVersion === 71)
    return validateProject(
      withoutBoundHeights({
        ...projectV71Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 70 chains carry no automatic marker (docs/AUTO_BEMASSUNG.md).
  if (value.schemaVersion === 70)
    return validateProject(
      withoutBoundHeights({
        ...projectV70Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 69 files hold no free elements (docs/FREIES_BAUTEIL.md).
  if (value.schemaVersion === 69)
    return validateProject(
      withoutBoundHeights({
        ...projectV69Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 68 files hold no IFC references (docs/IFC_REFERENZ.md, I2).
  if (value.schemaVersion === 68)
    return validateProject(
      withoutBoundHeights({
        ...projectV68Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 67 files never show underlays on layouts; the strict v67 schema rejects the switch.
  if (value.schemaVersion === 67)
    return validateProject(
      withoutBoundHeights({
        ...projectV67Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 66 files carry no underlay display settings; the strict v66 schema rejects them.
  if (value.schemaVersion === 66)
    return validateProject(
      withoutBoundHeights({
        ...projectV66Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 65 files carry no wall spanning several storeys; the strict v65 schema rejects one.
  if (value.schemaVersion === 65)
    return validateProject(
      withoutBoundHeights({
        ...projectV65Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 64 files carry no living area data; the strict v64 schema rejects it.
  if (value.schemaVersion === 64)
    return validateProject(
      withoutBoundHeights({
        ...projectV64Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 63 files carry no terrain; the strict v63 schema rejects one.
  if (value.schemaVersion === 63)
    return validateProject(
      withoutBoundHeights({
        ...projectV63Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 62 files carry no display bands; the strict v62 schema rejects them.
  if (value.schemaVersion === 62)
    return validateProject(
      withoutBoundHeights({
        ...projectV62Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 61 files carry no kitchen or bathroom options; the strict v61 schema rejects them.
  if (value.schemaVersion === 61)
    return validateProject(
      withoutBoundHeights({
        ...projectV61Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 60 files know none of the M4 furniture; the strict v60 schema rejects it.
  if (value.schemaVersion === 60)
    return validateProject(
      withoutBoundHeights({
        ...projectV60Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 59 files know neither car nor television; the strict v59 schema rejects them.
  if (value.schemaVersion === 59)
    return validateProject(
      withoutBoundHeights({
        ...projectV59Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 58 files carry no object options or finishes; the strict v58 schema rejects them.
  if (value.schemaVersion === 58)
    return validateProject(
      withoutBoundHeights({
        ...projectV58Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 57 files carry no shortcuts (all defaults); the strict v57 schema rejects them.
  if (value.schemaVersion === 57)
    return validateProject(
      withoutBoundHeights({
        ...projectV57Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 56 files carry no objects; the strict v56 schema rejects smuggled ones
  // (docs/OBJEKTBIBLIOTHEK.md). Their Möblierung layer exists since version 1.
  if (value.schemaVersion === 56)
    return validateProject(
      withoutBoundHeights({
        ...projectV56Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 55 roof windows carry no reveal settings (square); the strict v55 schema rejects one.
  if (value.schemaVersion === 55)
    return validateProject(
      withoutBoundHeights({
        ...projectV55Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 54 files carry no roof windows; the strict v54 schema rejects smuggled ones.
  if (value.schemaVersion === 54)
    return validateProject(
      withoutBoundHeights({
        ...projectV54Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 53 files carry no railings; the strict v53 schema rejects smuggled ones. They get
  // the standard Geländer layer when it is missing (docs/GELAENDER.md).
  if (value.schemaVersion === 53)
    return validateProject(
      withStandardLayer(
        withoutBoundHeights({
          ...projectV53Schema.parse(value),
          schemaVersion: PROJECT_SCHEMA_VERSION,
        }),
        "railing",
      ),
    );
  // Schema 52 files have the same structure as 53; their slabs now are the floor of their
  // storey (docs/SLAB_ELEMENT.md, user decision 03.11.2026: no data moved, test projects only).
  if (value.schemaVersion === 52) return migrateProjectData({ ...value, schemaVersion: 53 });
  // Schema 51 files carry outlined slab openings only; the strict v51 schema rejects circles.
  if (value.schemaVersion === 51)
    return validateProject(
      withoutBoundHeights({
        ...projectV51Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 50 files carry no slab openings; the strict v50 schema rejects smuggled ones.
  if (value.schemaVersion === 50)
    return validateProject(
      withoutBoundHeights({
        ...projectV50Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 49 files carry no placed drawings; the strict v49 schema rejects smuggled ones.
  if (value.schemaVersion === 49)
    return validateProject(
      withoutBoundHeights({
        ...projectV49Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 48 files carry no project information or layout fields for automatic texts.
  if (value.schemaVersion === 48)
    return validateProject(
      withoutBoundHeights({
        ...projectV48Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 47 master layouts carry no title block; the strict v47 schema rejects one.
  if (value.schemaVersion === 47)
    return validateProject(
      withoutBoundHeights({
        ...projectV47Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 46 files carry no layout drawings; the strict v46 schema rejects smuggled ones.
  if (value.schemaVersion === 46)
    return validateProject(
      withoutBoundHeights({
        ...projectV46Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 45 files carry plan documents only; the strict v45 schema rejects section views.
  if (value.schemaVersion === 45)
    return validateProject(
      withoutBoundHeights({
        ...projectV45Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 44 files carry no title blocks; the strict v44 schema rejects smuggled ones.
  if (value.schemaVersion === 44)
    return validateProject(
      withoutBoundHeights({
        ...projectV44Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 43 files carry no layouts; the strict v43 schema rejects smuggled ones.
  if (value.schemaVersion === 43)
    return validateProject(
      withoutBoundHeights({
        ...projectV43Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 42 files carry no wall build-ups; the strict v42 schema rejects smuggled ones.
  if (value.schemaVersion === 42)
    return validateProject(
      withoutBoundHeights({
        ...projectV42Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 41 openings carry no window or door elements; the strict v41 schema rejects them.
  if (value.schemaVersion === 41)
    return validateProject(
      withoutBoundHeights({
        ...projectV41Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 40 files carry no sections; the strict v40 schema rejects smuggled ones.
  if (value.schemaVersion === 40)
    return validateProject(
      withoutBoundHeights({
        ...projectV40Schema.parse(value),
        schemaVersion: PROJECT_SCHEMA_VERSION,
      }),
    );
  // Schema 39 files carry no stairs; they get the standard Treppe layer (docs/TREPPE.md).
  if (value.schemaVersion === 39)
    return migrateProjectData(
      withStandardLayer(
        withoutBoundHeights({ ...projectV39Schema.parse(value), schemaVersion: 40 }),
        "stair",
      ),
    );
  // Schema 38 files carry no texts; the strict v38 schema rejects smuggled ones.
  if (value.schemaVersion === 38)
    return migrateProjectData(
      withoutBoundHeights({ ...projectV38Schema.parse(value), schemaVersion: 39 }),
    );
  // Schema 37 files carry no dimension chains; the strict v37 schema rejects smuggled ones.
  if (value.schemaVersion === 37)
    return migrateProjectData(
      withoutBoundHeights({ ...projectV37Schema.parse(value), schemaVersion: 38 }),
    );
  if (value.schemaVersion === PROJECT_SCHEMA_VERSION) return validateProject(value);
  if (value.schemaVersion === 8) {
    const old = validateProjectV8(value);
    return migrateProjectData({
      ...old,
      schemaVersion: 11,
      hatchPatterns: [],
      assets: [],
      storey: { ...old.storey, references: [] },
    });
  }
  if (value.schemaVersion === 7) {
    const old = validateProjectV7(value);
    return migrateProjectData({
      ...old,
      schemaVersion: 8,
      storey: { ...old.storey, wallTJunctions: [] },
    });
  }
  if (value.schemaVersion === 6) {
    const old = validateProjectV6(value);
    return migrateProjectData({
      ...old,
      schemaVersion: 7,
      storey: {
        ...old.storey,
        hatches: old.storey.hatches.map((h) => ({ ...h, ...defaultHatchAppearance })),
      },
    });
  }
  if (value.schemaVersion === 5) {
    const old = validateProjectV5(value);
    return migrateProjectData({
      ...old,
      schemaVersion: 6,
      storey: { ...old.storey, wallJoins: [] },
    });
  }
  if (value.schemaVersion === 4) {
    const old = validateProjectV4(value);
    return migrateProjectData({
      ...old,
      schemaVersion: 5,
      storey: { ...old.storey, walls: old.storey.walls.map((w) => ({ ...w, bodyOffset: 0 })) },
    });
  }
  if (value.schemaVersion === 3) {
    const old = validateProjectV3(value);
    return migrateProjectData({ ...old, schemaVersion: 4, storey: { ...old.storey, hatches: [] } });
  }
  if (value.schemaVersion === 2)
    return migrateProjectData({
      ...validateProjectV2(value),
      schemaVersion: 3,
      bimVisibility: { hiddenLayerIds: [] },
    });
  if (value.schemaVersion !== 1) throw new Error("Unsupported project version");
  const old = validateLegacyProject(value);
  const defaults = createStandardLayers([
    old.id,
    old.storey.id,
    ...old.storey.walls.map((e) => e.id),
    ...old.storey.windows.map((e) => e.id),
    ...(old.storey.lines ?? []).map((e) => e.id),
  ]);
  return migrateProjectData({
    ...old,
    schemaVersion: 3,
    bimVisibility: { hiddenLayerIds: [] },
    ...defaults,
    storey: {
      ...old.storey,
      walls: old.storey.walls.map((w) => ({ ...w, layerId: defaults.defaultLayerIds.wall })),
      windows: old.storey.windows.map((w) => ({ ...w, layerId: defaults.defaultLayerIds.window })),
      ...(old.storey.lines === undefined
        ? {}
        : {
            lines: old.storey.lines.map((l) => ({ ...l, layerId: defaults.defaultLayerIds.line })),
          }),
    },
  });
}

export function deserializeProject(json: string): Project {
  assertProjectFileSize(json);
  return loadProjectData(JSON.parse(json));
}
