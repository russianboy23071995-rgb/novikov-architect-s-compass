import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AUTO_DIMENSION_CHAINS,
  AUTO_DIMENSION_RULE,
  AUTO_DIMENSION_SIDES,
  autoDimensionRuleSchema,
  type AutoDimensionChain,
  type AutoDimensionRule,
  type AutoDimensionSide,
} from "@/domain/elements/dimension/model";
import { AUTO_CHAIN_LABELS, AUTO_SIDE_LABELS } from "@/application/dimensions/auto";
import { DimensionStyleFields } from "./DimensionStyleFields";

/**
 * Bemaßungsvorlage (docs/AUTO_BEMASSUNG.md): the dimensioning rule of the project. Which
 * chains in which order from the building outwards, which sides, the distances on paper and
 * the display of the automatic chains. The rule is saved in the project; the office standard
 * is kept on this computer.
 */
export function DimensionRuleDialog({
  open,
  rule,
  officeRule,
  onClose,
  onSave,
  onSaveOffice,
}: {
  open: boolean;
  rule: AutoDimensionRule;
  /** The stored office standard, or null when there is none. */
  officeRule: AutoDimensionRule | null;
  onClose: () => void;
  /** Saves the rule in the project. */
  onSave: (rule: AutoDimensionRule) => void;
  /** Keeps the rule as the office standard on this computer. */
  onSaveOffice: (rule: AutoDimensionRule) => void;
}) {
  const [draft, setDraft] = useState(rule);
  const [note, setNote] = useState("");
  // The two number fields are typed freely; a new version shows the values of a loaded rule.
  const [version, setVersion] = useState(0);
  const load = (next: AutoDimensionRule, message: string) => {
    setDraft(next);
    setNote(message);
    setVersion((v) => v + 1);
  };
  useEffect(() => {
    if (open) {
      setDraft(rule);
      setNote("");
      setVersion((v) => v + 1);
    }
  }, [open, rule]);
  const checked = autoDimensionRuleSchema.safeParse(draft);
  const problem = !draft.chains.length
    ? "Mindestens eine Kette wählen."
    : !draft.sides.length
      ? "Mindestens eine Seite wählen."
      : !checked.success
        ? "Abstände prüfen: erste Kette 5 bis 100 mm, Kettenabstand 3 bis 50 mm."
        : "";
  // All four chains in the order of the draft, the switched-off ones after them.
  const ordered: AutoDimensionChain[] = [
    ...draft.chains,
    ...AUTO_DIMENSION_CHAINS.filter((c) => !draft.chains.includes(c)),
  ];
  const toggleChain = (chain: AutoDimensionChain) =>
    setDraft({
      ...draft,
      chains: draft.chains.includes(chain)
        ? draft.chains.filter((c) => c !== chain)
        : [...draft.chains, chain],
    });
  const moveChain = (chain: AutoDimensionChain, step: -1 | 1) => {
    const chains = [...draft.chains];
    const i = chains.indexOf(chain);
    const j = i + step;
    if (i < 0 || j < 0 || j >= chains.length) return;
    [chains[i], chains[j]] = [chains[j]!, chains[i]!];
    setDraft({ ...draft, chains });
  };
  const toggleSide = (side: AutoDimensionSide) =>
    setDraft({
      ...draft,
      sides: draft.sides.includes(side)
        ? draft.sides.filter((s) => s !== side)
        : AUTO_DIMENSION_SIDES.filter((s) => s === side || draft.sides.includes(s)),
    });
  const number = (value: string) => Number(value.replace(",", "."));
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-lg" aria-label="Bemaßungsvorlage">
        <DialogHeader>
          <DialogTitle>Bemaßungsvorlage</DialogTitle>
          <DialogDescription>
            Regel für „Automatisch bemaßen“ in diesem Projekt. Vorhandene Ketten ändern sich erst
            mit „neu bemaßen“.
          </DialogDescription>
        </DialogHeader>
        <section aria-label="Ketten" className="text-sm">
          <h3 className="mb-1 font-medium">Ketten, vom Gebäude nach außen</h3>
          <ul className="space-y-1">
            {ordered.map((chain) => {
              const index = draft.chains.indexOf(chain);
              const on = index >= 0;
              return (
                <li key={chain} className="flex items-center gap-2">
                  <span className="w-5 text-right text-muted-foreground">
                    {on ? `${index + 1}.` : ""}
                  </span>
                  <label className="flex flex-1 items-center gap-2">
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => toggleChain(chain)}
                      aria-label={`Kette ${AUTO_CHAIN_LABELS[chain]}`}
                    />
                    {AUTO_CHAIN_LABELS[chain]}
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    disabled={!on || index === 0}
                    aria-label={`${AUTO_CHAIN_LABELS[chain]} nach innen`}
                    onClick={() => moveChain(chain, -1)}
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    disabled={!on || index === draft.chains.length - 1}
                    aria-label={`${AUTO_CHAIN_LABELS[chain]} nach außen`}
                    onClick={() => moveChain(chain, 1)}
                  >
                    <ArrowDown />
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
        <section aria-label="Seiten" className="text-sm">
          <h3 className="mb-1 font-medium">Seiten</h3>
          <div className="flex flex-wrap gap-4">
            {AUTO_DIMENSION_SIDES.map((side) => (
              <label key={side} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.sides.includes(side)}
                  onChange={() => toggleSide(side)}
                  aria-label={`Seite ${AUTO_SIDE_LABELS[side]}`}
                />
                {AUTO_SIDE_LABELS[side]}
              </label>
            ))}
          </div>
        </section>
        <section aria-label="Abstände" className="flex flex-wrap items-end gap-3">
          <label className="text-xs">
            Erste Kette (mm Papier)
            <input
              aria-label="Abstand der ersten Kette"
              inputMode="decimal"
              defaultValue={String(draft.firstOffsetMm).replace(".", ",")}
              key={`first-${version}`}
              onChange={(e) => setDraft({ ...draft, firstOffsetMm: number(e.target.value) })}
              className="block w-24 rounded border bg-background p-1"
            />
          </label>
          <label className="text-xs">
            Kettenabstand (mm Papier)
            <input
              aria-label="Abstand zwischen den Ketten"
              inputMode="decimal"
              defaultValue={String(draft.spacingMm).replace(".", ",")}
              key={`spacing-${version}`}
              onChange={(e) => setDraft({ ...draft, spacingMm: number(e.target.value) })}
              className="block w-24 rounded border bg-background p-1"
            />
          </label>
        </section>
        <section aria-label="Darstellung" className="flex flex-wrap items-end gap-3">
          <DimensionStyleFields
            value={draft}
            onChange={(style) => setDraft({ ...draft, ...style })}
          />
        </section>
        {(problem || note) && (
          <p role="status" className={`text-xs ${problem ? "text-destructive" : ""}`}>
            {problem || note}
          </p>
        )}
        <DialogFooter className="flex-wrap gap-2 sm:justify-between">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                load(AUTO_DIMENSION_RULE, "Standardregel eingesetzt. Zum Behalten speichern.")
              }
            >
              Standardregel
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!officeRule}
              onClick={() =>
                officeRule && load(officeRule, "Bürostandard geladen. Zum Behalten speichern.")
              }
            >
              Bürostandard laden
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!checked.success}
              onClick={() => {
                if (!checked.success) return;
                onSaveOffice(checked.data);
                setNote("Als Bürostandard auf diesem Rechner gespeichert.");
              }}
            >
              Als Bürostandard speichern
            </Button>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              Abbrechen
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!checked.success}
              onClick={() => checked.success && onSave(checked.data)}
            >
              Im Projekt speichern
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
