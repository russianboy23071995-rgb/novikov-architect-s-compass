import {
  autoDimensionRuleSchema,
  type AutoDimensionRule,
} from "../domain/elements/dimension/model.ts";

/**
 * Office standard of the dimensioning rule (docs/AUTO_BEMASSUNG.md, Bemaßungsvorlage): kept on
 * this computer, beside the rule every project carries. New projects start with it.
 */
const KEY = "novikov.dimension-rule.v1";

type TextStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** The stored standard, or null when there is none or it is not a valid rule any more. */
export function readOfficeDimensionRule(store: TextStore): AutoDimensionRule | null {
  try {
    const text = store.getItem(KEY);
    if (!text) return null;
    const parsed = autoDimensionRuleSchema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Stores a checked rule as the office standard; throws when the rule is invalid. */
export function writeOfficeDimensionRule(store: TextStore, rule: AutoDimensionRule): void {
  store.setItem(KEY, JSON.stringify(autoDimensionRuleSchema.parse(rule)));
}

export function clearOfficeDimensionRule(store: TextStore): void {
  store.removeItem(KEY);
}
