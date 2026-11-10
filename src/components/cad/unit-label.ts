/**
 * Units out of the labels of the properties bar (docs/OBERFLAECHE_MILCHGLAS.md, P4): "Wandhöhe (m)"
 * reads "Wandhöhe" with "m" behind the field, as in the Milchglas design. The fields keep their
 * own wording everywhere else (windows, dialogs) and their aria-labels stay untouched.
 */
const UNIT = /^(.*?\S)\s*\((m|cm|mm|°|%|m²|m³|px|pt)\)\s*$/;

/** "Wandhöhe (m)" → { label: "Wandhöhe", unit: "m" }; text without a plain unit → null. */
export function splitUnit(text: string): { label: string; unit: string } | null {
  const match = UNIT.exec(text);
  return match ? { label: match[1]!, unit: match[2]! } : null;
}

/**
 * Moves the unit of every label in `root` behind its field: the text loses "(m)", the label gets
 * data-unit, which styles.css shows after the field. Watches the bar, so labels that appear or
 * change later follow; idempotent, a label without "(…)" is left alone.
 */
export function watchPropertyUnits(root: HTMLElement): () => void {
  const apply = () => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const label = node.parentElement?.closest("label");
      if (!label || !label.querySelector("input, select")) continue;
      const split = splitUnit(node.nodeValue ?? "");
      if (!split) continue;
      node.nodeValue = split.label;
      label.dataset["unit"] = split.unit;
    }
  };
  apply();
  const observer = new MutationObserver(apply);
  observer.observe(root, { subtree: true, childList: true, characterData: true });
  return () => observer.disconnect();
}
