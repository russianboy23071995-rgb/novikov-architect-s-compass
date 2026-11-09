import { useMemo, useState } from "react";
import { FloatingPanel } from "./FloatingPanel";
import { Button } from "@/components/ui/button";
import type { IfcContent } from "@/interop/ifc-import/read";
import { ifcWallInput, nearZero, type HeavyChoice } from "@/interop/ifc-import/walls";
import {
  ifcStoreyHeights,
  importIfcWalls,
  mapIfcStoreys,
  storeysAboveGroundEmpty,
} from "@/application/walls/ifc-walls";
import { PROJECT_FILE_LIMIT, validatedProjectByteLength } from "@/interop/project-file/size";
import { resolveStoreyLevels } from "@/domain/storeys/heights";
import type { Project } from "@/domain/project/schema";

const megabytes = (bytes: number) => `${Math.round(bytes / 1048576).toLocaleString("de-DE")} MB`;
const count = (n: number) => Math.round(n).toLocaleString("de-DE");
const HEAVY_LABELS: Record<HeavyChoice, string> = {
  keep: "vollständig",
  simplify: "vereinfacht",
  omit: "weglassen",
};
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
  // S5 (docs/GROSSE_MODELLE.md): the file's storey heights for the own storeys, offered by
  // default when the storeys above the ground storey are still empty.
  const adopted = useMemo(() => ifcStoreyHeights(project, content.storeys), [project, content]);
  const [adoptHeights, setAdoptHeights] = useState(
    () => adopted !== null && storeysAboveGroundEmpty(project),
  );
  const base = adoptHeights && adopted ? adopted : project;
  // S5: per heavy element whether it is taken whole, simplified (default) or left out.
  const [heavyChoice, setHeavyChoice] = useState<ReadonlyMap<string, HeavyChoice>>(new Map());
  // K3: per group of small parts whether it becomes one free element (default) or stays single.
  const [bundleChoice, setBundleChoice] = useState<ReadonlyMap<string, "bundle" | "single">>(
    new Map(),
  );
  // Only for the classes and their counts: no free element is built here.
  const all = useMemo(
    () => ifcWallInput(content, keep, { types: new Set(), refused: false }),
    [content, keep],
  );
  const read = useMemo(
    () =>
      ifcWallInput(content, keep, {
        types: new Set(Object.keys(all.others).filter((t) => !leftOut.has(t))),
        refused: freeRefused,
        heavy: heavyChoice,
        bundle: bundleChoice,
      }),
    [content, keep, all, leftOut, freeRefused, heavyChoice, bundleChoice],
  );
  // The free elements' triangles dominate the project file; the rest is small next to them.
  const own = useMemo(() => validatedProjectByteLength(project), [project]);
  const estimate = own + read.freeBytes;
  const tooLarge = estimate > PROJECT_FILE_LIMIT;
  const mapping = useMemo(() => {
    try {
      const m = mapIfcStoreys(base, content.storeys, (i) => `preview-${i}`);
      const levels = resolveStoreyLevels(m.storeys, base.groundStoreyId);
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
  }, [content.storeys, base]);
  const others = Object.entries(all.others).sort((a, b) => b[1] - a[1]);
  const refused = Object.entries(read.refused);
  const run = () => {
    try {
      const { project: next, report } = importIfcWalls(
        base,
        read.input,
        `ifc-${crypto.randomUUID().slice(0, 8)}`,
      );
      // Checked here, so a too large result is said in the window instead of failing silently.
      const size = validatedProjectByteLength(next);
      if (size > PROJECT_FILE_LIMIT) {
        setError(
          `Das Projekt würde ${megabytes(size)} groß (höchstens 128 MiB). Schwere Bauteile vereinfachen oder weglassen, oder Bauteilarten abwählen.`,
        );
        return;
      }
      const parts = [
        `${report.walls} Wände, ${report.windows} Fenster, ${report.doors} Türen, ${report.slabs} Decken, ${report.free} Freie Bauteile`,
        report.addedStoreys.length ? `neue Geschosse: ${report.addedStoreys.join(", ")}` : "",
        `${report.corners} Ecken, ${report.tJunctions} T-Anschlüsse`,
        report.dropped ? `${report.dropped} Anschlüsse nicht möglich` : "",
        report.skippedElements ? `${report.skippedElements} Bauteile nicht möglich` : "",
        read.heavy.some((h) => h.choice === "simplify")
          ? `vereinfacht: ${read.heavy
              .filter((h) => h.choice === "simplify")
              .map((h) => h.name || h.type)
              .join(", ")}`
          : "",
        adoptHeights && adopted ? "Geschosshöhen aus der IFC" : "",
        read.small.some((g) => g.choice === "bundle")
          ? `gebündelt: ${read.small
              .filter((g) => g.choice === "bundle")
              .map((g) => `${count(g.parts)} × ${g.name}`)
              .join(", ")}`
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
          {adopted && (
            <label className="mb-1 flex items-center gap-1">
              <input
                type="checkbox"
                aria-label="Geschosshöhen aus der IFC übernehmen"
                checked={adoptHeights}
                onChange={(e) => setAdoptHeights(e.target.checked)}
              />
              Geschosshöhen aus der IFC übernehmen (sonst landen Geschosse mit anderer Höhe im
              nächsten darunter)
            </label>
          )}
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
        {read.heavy.length > 0 && (
          <section aria-label="Schwere Bauteile">
            <h3 className="mb-1 font-semibold">Schwere Bauteile</h3>
            <ul className="space-y-1">
              {read.heavy.map((h) => (
                <li key={h.key} className="flex flex-wrap items-center gap-1">
                  <span>
                    {h.name || h.type} ({h.type}
                    {h.elements > 1 ? `, ${h.elements} Teile` : ""}): {count(h.triangles)} Dreiecke
                    {h.choice === "simplify" &&
                      ` → ${count(h.kept)} (Raster ${(h.cell * 100).toLocaleString("de-DE")} cm)`}
                  </span>
                  <select
                    aria-label={`${h.name || h.type} übernehmen`}
                    className="ml-auto rounded border border-border bg-background px-1"
                    value={h.choice}
                    onChange={(e) =>
                      setHeavyChoice((old) =>
                        new Map(old).set(h.key, e.target.value as HeavyChoice),
                      )
                    }
                  >
                    {(Object.keys(HEAVY_LABELS) as HeavyChoice[]).map((c) => (
                      <option key={c} value={c}>
                        {HEAVY_LABELS[c]}
                      </option>
                    ))}
                  </select>
                </li>
              ))}
            </ul>
          </section>
        )}
        {read.small.length > 0 && (
          <section aria-label="Kleinteile">
            <h3 className="mb-1 font-semibold">Kleinteile</h3>
            <p className="mb-1 text-muted-foreground">
              Viele gleichartige kleine Teile eines Geschosses. Gebündelt werden sie ein Freies
              Bauteil mit voller Geometrie; das hält Grundriss und Auswahl schnell.
            </p>
            <ul className="space-y-1">
              {read.small.map((g) => (
                <li key={g.key} className="flex flex-wrap items-center gap-1">
                  <span>
                    {g.name} ({g.type}): {count(g.parts)} Teile je bis {metres(g.partSize)} m,
                    Fläche {metres(g.width)} × {metres(g.depth)} m, Höhe {metres(g.bottom)} bis{" "}
                    {metres(g.top)} m
                    {g.choice === "bundle" &&
                      ` → ${g.elements} Freie${g.elements === 1 ? "s" : ""} Bauteil${g.elements === 1 ? "" : "e"}`}
                  </span>
                  <select
                    aria-label={`${g.name} bündeln`}
                    className="ml-auto rounded border border-border bg-background px-1"
                    value={g.choice}
                    onChange={(e) =>
                      setBundleChoice((old) =>
                        new Map(old).set(g.key, e.target.value as "bundle" | "single"),
                      )
                    }
                  >
                    <option value="bundle">bündeln</option>
                    <option value="single">einzeln</option>
                  </select>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className={tooLarge ? "text-destructive" : "text-muted-foreground"}>
          Geschätzte Projektgröße: {megabytes(estimate)} (höchstens 128 MiB)
          {tooLarge && " · zu groß: schwere Bauteile vereinfachen oder weglassen"}
        </p>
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
            disabled={!read.input.walls.length || typeof mapping === "string" || tooLarge}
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
