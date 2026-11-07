import { ifcMeshArrays, type IfcReference } from "../../domain/elements/ifc-reference/model.ts";
import { joinSegments, sectionSegments } from "../../geometry/solids/mesh-section.ts";

/**
 * The plan cut of an IFC reference (docs/IFC_REFERENZ.md, I2): where its parts cross the cut
 * plane of the working storey, as one SVG path in plan coordinates (y down). Kept per reference
 * and cut height, so panning and zooming cut nothing again.
 */

/** One colour for every reference cut: IFC colours are often white or light grey. */
export const IFC_CUT_COLOR = "#7c3aed";

const cuts = new WeakMap<IfcReference, { z: number; d: string }>();
const round = (v: number) => Math.round(v * 1e5) / 1e5;

export function ifcReferenceCut(reference: IfcReference, cutHeight: number): string {
  const cached = cuts.get(reference);
  if (cached?.z === cutHeight) return cached.d;
  const { positions, indices } = ifcMeshArrays(reference.mesh);
  const z = cutHeight - reference.placement.z;
  const { x, y } = reference.placement;
  const pieces: string[] = [];
  for (const part of reference.mesh.parts) {
    const mesh = { positions, indices: indices.subarray(part.start, part.start + part.count) };
    for (const line of joinSegments(sectionSegments(mesh, z)))
      pieces.push(
        line.map((p, i) => `${i ? "L" : "M"}${round(p.x + x)} ${round(-(p.y + y))}`).join(""),
      );
  }
  const d = pieces.join("");
  cuts.set(reference, { z: cutHeight, d });
  return d;
}
