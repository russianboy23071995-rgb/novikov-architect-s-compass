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
 * File → Importieren → IFC (docs/IFC_IMPORT.md, F0–K5): what the file holds, where its storeys
 * go, and walls, windows, doors, slabs and free elements taken over as the project's own
 * elements in one step; per IFC class whether it becomes a free element.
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
  // K5: which classes become free elements, and whether what cannot be converted does too.
  const [leftOut, setLeftOut] = useState<ReadonlySet<string>>(new Set());
  const [freeRefused, setFreeRefused] = useState(true);
  const all = useMemo(() => ifcWallInput(content, keep), [content, keep]);
  const read = useMemo(
    () =>
      ifcWallInput(content, keep, {
        types: new Set(Object.keys(all.others).filter((t) => !leftOut.has(t))),
        refused: freeRefused,
      }),
    [content, keep, all, leftOut, freeRefused],
  );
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
  const others = Object.entries(all.others).sort((a, b) => b[1] - a[1]);
  const refused = Object.entries(read.refused);
  const run = () => {
    try {
      const { project: next, report } = importIfcWalls(
        project,
        read.input,
        `ifc-${crypto.randomUUID().slice(0, 8)}`,
      );
      const parts = [
        `${report.walls} Wände, ${report.windows} Fenster, ${report.doors} Türen, ${report.slabs} Decken, ${report.free} Freie Bauteile`,
        report.addedStoreys.length ? `neue Geschosse: ${report.addedStoreys.join(", ")}` : "",
        `${report.corners} Ecken, ${report.tJunctions} T-Anschlüsse`,
        report.dropped ? `${report.dropped} Anschlüsse nicht möglich` : "",
        report.skippedElements ? `${report.skippedElements} Bauteile nicht möglich` : "",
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
            {read.input.slabs?.length ?? 0} Decken, {read.input.free?.length ?? 0} Freie Bauteile
            {refused.length
              ? ` · nicht übernommen: ${refused.map(([r, n]) => `${n} (${r})`).join(", ")}`
              : ""}
          </p>
          {(others.length > 0 || refused.length > 0) && (
            <fieldset className="mt-2 space-y-0.5">
              <legend className="mb-1">
                Als Freies Bauteil (fester Körper, verschieb- und löschbar)
              </legend>
              {others.map(([t, n]) => (
                <label key={t} className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    aria-label={`${t} als Freies Bauteil`}
                    checked={!leftOut.has(t)}
                    onChange={(e) =>
                      setLeftOut((old) => {
                        const next = new Set(old);
                        if (e.target.checked) next.delete(t);
                        else next.add(t);
                        return next;
                      })
                    }
                  />
                  {t} ({n})
                </label>
              ))}
              {refused.length > 0 && (
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    aria-label="Nicht umwandelbare als Freies Bauteil"
                    checked={freeRefused}
                    onChange={(e) => setFreeRefused(e.target.checked)}
                  />
                  Nicht umwandelbare ({refused.reduce((n, [, c]) => n + c, 0)}) als Freies Bauteil
                </label>
              )}
            </fieldset>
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
