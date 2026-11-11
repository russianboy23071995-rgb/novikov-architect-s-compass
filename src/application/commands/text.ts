import type { Project } from "../../domain/project/schema.ts";
import { storeysNamed } from "../queries/model-question.ts";
import type { CommandRequest } from "./run.ts";

/**
 * Sentences that name a command of the catalogue (docs/BEFEHLSSCHICHT.md): text and voice give
 * a request, the runner checks it and shows the preview. Returns null when the text is no such
 * sentence, so the other grammars can answer.
 */

const DIMENSION = /(?<!\p{L})(?:bema(?:ß|ss)en?|verma(?:ß|ss)en?)(?!\p{L})/u;
/** Words a dimensioning sentence may carry beside the storey. */
const FILLER = new Set(
  "gebäude haus alles alle geschosse geschoss neu mein meine das ganze ganzes bitte einmal mal komplett automatisch im in dem nur plan grundriss und".split(
    " ",
  ),
);

export const COMMAND_TEXT_EXAMPLES = ["Gebäude bemaßen", "EG neu bemaßen"] as const;

export function commandFromText(project: Project, text: string): CommandRequest | null {
  const t = text
    .trim()
    .toLowerCase()
    .replace(/ae/g, "ä")
    .replace(/[.!]+$/u, "");
  if (!DIMENSION.test(t)) return null;
  const rest = t.replace(DIMENSION, " ");
  const storeys = storeysNamed(project, rest);
  if (storeys.length > 1)
    throw new Error(
      "Bitte ein Geschoss nennen oder das ganze Gebäude bemaßen: „Gebäude bemaßen“, „EG neu bemaßen“.",
    );
  if (!storeys.length) {
    const unknown = (rest.match(/[\p{L}\p{N}]+/gu) ?? []).filter((word) => !FILLER.has(word));
    if (unknown.length)
      throw new Error(
        `Bemaßen kann ich das ganze Gebäude oder ein Geschoss, nicht „${unknown.join(" ")}“. Beispiele: ${COMMAND_TEXT_EXAMPLES.join(" · ")}.`,
      );
  }
  return {
    command: "dimension.auto",
    params: storeys.length ? { storey: storeys[0]!.id } : {},
  };
}
