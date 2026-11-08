import { useMemo, useState } from "react";
import { FloatingPanel } from "./FloatingPanel";
import { Button } from "@/components/ui/button";
import type { IfcContent } from "@/interop/ifc-import/read";
import { ifcWallInput, nearZero } from "@/interop/ifc-import/walls";
import { importIfcWalls, mapIfcStoreys } from "@/application/walls/ifc-walls";
import { resolveStoreyLevels } from "@/domain/storeys/heights";
import type { Project } from "@/domain/project/schema";

const metres = (v: number) =>
  v.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * File → Importieren → IFC (docs/IFC_IMPORT.md, F0–K3): what the file holds, where its storeys
 * go, and walls, windows, doors and slabs taken over as the project's own elements in one step.
 */
export function IfcImportWindow({
  name,
  content,
  project,
  onImport,
  onClose,
}: {
  name: string;
  content: IfcContent;
  project: Project;
  onImport: (next: Project, message: string) => void;
  onClose: () => void;
}) {
  const [keep, setKeep] = useState(() => nearZero(content));
  const [error, setError] = useState("");
  const read = useMemo(() => ifcWallInput(content, keep), [content, keep]);
  const mapping = useMemo(() => {
    try {
      const m = mapIfcStoreys(project, content.storeys, (i) => `preview-${i}`);
      const levels = resolveStoreyLevels(m.storeys, project.groundStoreyId);
      return content.storeys.map((s, i) => {
        const index = m.storeys.findIndex((x) => x.id === m.target[i]);
        const target = m.storeys[index]!;
        return {
          ifc: `${s.name} (${metres(s.elevation)} m)`,
          own: `${target.name} (${metres(levels[index]!.elevation ?? 0)} m)`,
          state: m.added.includes(target.name)
            ? "neu"
            : m.approximated.includes(s.name)
              ? "nächstes darunter"
              : "vorhanden",
        };
      });
    } catch (e) {
      return e instanceof Error ? e.message : "Geschosse nicht zuzuordnen.";
    }
  }, [content.storeys, project]);
  const others = Object.entries(read.others).sort((a, b) => b[1] - a[1]);
  const refused = Object.entries(read.refused);
  const run = () => {
    try {
      const { project: next, report } = importIfcWalls(
        project,
        read.input,
        `ifc-${crypto.randomUUID().slice(0, 8)}`,
      );
      const parts = [
        `${report.walls} Wände, ${report.windows} Fenster, ${report.doors} Türen, ${report.slabs} Decken`,
        report.addedStoreys.length ? `neue Geschosse: ${report.addedStoreys.join(", ")}` : "",
        `${report.corners} Ecken, ${report.tJunctions} T-Anschlüsse`,
        report.dropped ? `${report.dropped} Anschlüsse nicht möglich` : "",
        report.skippedElements
          ? `${report.skippedElements} Fenster/Türen/Decken nicht möglich`
          : "",
      ].filter(Boolean);
      onImport(next, `IFC übernommen: ${parts.join(" · ")}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "IFC-Import fehlgeschlagen.");
    }
  };
  return (
    <FloatingPanel open centered title="IFC importieren" width={560} height={520} onClose={onClose}>
      <div className="space-y-3 p-3 text-xs" aria-label="IFC importieren">
        <p>
          {name} · {content.schema}
        </p>
        <section aria-label="Geschosse">
          <h3 className="mb-1 font-semibold">Geschosse</h3>
          {typeof mapping === "string" ? (
            <p role="alert" className="text-destructive">
              {mapping}
            </p>
          ) : (
            <ul className="space-y-0.5">
              {mapping.map((m) => (
                <li key={m.ifc}>
                  {m.ifc} → {m.own} · {m.state}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section aria-label="Bauteile">
          <h3 className="mb-1 font-semibold">Bauteile</h3>
          <p>
            Werden eigene Bauteile: {read.input.walls.length} Wände,{" "}
            {read.input.openings?.filter((o) => o.kind === "window").length ?? 0} Fenster,{" "}
            {read.input.openings?.filter((o) => o.kind === "door").length ?? 0} Türen,{" "}
            {read.input.slabs?.length ?? 0} Decken
            {refused.length
              ? ` · nicht übernommen: ${refused.map(([r, n]) => `${n} (${r})`).join(", ")}`
              : ""}
          </p>
          {others.length > 0 && (
            <p className="text-muted-foreground">
              Noch nicht übernommen (folgen in weiteren Stufen):{" "}
              {others.map(([t, n]) => `${t} ${n}`).join(", ")}
            </p>
          )}
        </section>
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            aria-label="Koordinaten der IFC behalten"
            checked={keep}
            onChange={(e) => setKeep(e.target.checked)}
          />
          Koordinaten der IFC behalten
          {!keep && " (sonst: linke untere Ecke auf den Nullpunkt)"}
        </label>
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <Button
            size="sm"
            onClick={run}
            disabled={!read.input.walls.length || typeof mapping === "string"}
          >
            Übernehmen
          </Button>
          <Button size="sm" variant="ghost" onClick={onClose}>
            Abbrechen
          </Button>
        </div>
      </div>
    </FloatingPanel>
  );
}
