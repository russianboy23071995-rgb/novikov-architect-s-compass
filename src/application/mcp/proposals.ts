import type { Project } from "../../domain/project/schema.ts";

/**
 * MCP connection, part 2 (docs/MCP.md): a connected AI proposes a command for applying. The
 * program shows it as a preview; only the user's click on „Übernehmen“ applies it. This is the
 * state of one proposal from the moment it is shown until the user has decided. Pure: the
 * workspace feeds it what happens in the command bar.
 */
export type ProposalStatus =
  /** Shown or about to be shown; the user has not decided. */
  | "offen"
  /** The user clicked „Übernehmen“: the model changed, one Undo step. */
  | "uebernommen"
  /** The user closed the preview without applying. */
  | "abgelehnt"
  /** The user changed the previewed command (e.g. the hull of the dimensioning) or ran another. */
  | "geaendert"
  /** The model changed while the proposal was open. */
  | "veraltet"
  /** The AI sent a newer proposal. */
  | "ersetzt";

export type Proposal = {
  ticket: string;
  command: string;
  /** The parameters as sent, as canonical text: the preview of exactly this command counts. */
  params: string;
  title: string;
  /** The model the proposal was checked on. */
  base: Project;
  status: ProposalStatus;
  /** The command bar has shown this proposal as its preview. */
  shown: boolean;
};

/** Parameters as text that is equal for equal values, whatever the order of the keys. */
export function canonicalParams(params: unknown): string {
  const canonical = (value: unknown): unknown =>
    Array.isArray(value)
      ? value.map(canonical)
      : value && typeof value === "object"
        ? Object.fromEntries(
            Object.entries(value)
              .filter(([, v]) => v !== undefined)
              .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
              .map(([key, v]) => [key, canonical(v)]),
          )
        : value;
  return JSON.stringify(canonical(params ?? {}));
}

export function openProposal(
  ticket: string,
  request: { command: string; params: unknown },
  title: string,
  base: Project,
): Proposal {
  return {
    ticket,
    command: request.command,
    params: canonicalParams(request.params),
    title,
    base,
    status: "offen",
    shown: false,
  };
}

type Shown = { command: string; params: unknown } | null;
const matches = (proposal: Proposal, preview: Shown) =>
  !!preview &&
  preview.command === proposal.command &&
  canonicalParams(preview.params) === proposal.params;

/**
 * The command bar shows `preview` (or nothing) on the model `project`: what that means for an
 * open proposal. A decided proposal never changes again.
 */
export function proposalAfterPreview(
  proposal: Proposal,
  preview: Shown,
  project: Project,
): Proposal {
  if (proposal.status !== "offen") return proposal;
  if (matches(proposal, preview)) return proposal.shown ? proposal : { ...proposal, shown: true };
  // The model moved on under the proposal: whatever is shown now, it is not this proposal.
  if (project !== proposal.base) return { ...proposal, status: "veraltet" };
  // Not shown yet: the bar is still on its way from the previous preview.
  if (!proposal.shown) return proposal;
  return { ...proposal, status: preview ? "geaendert" : "abgelehnt" };
}

/** The user applied `preview`: the proposal is taken when it is exactly that command. */
export function proposalAfterApply(proposal: Proposal, preview: Shown): Proposal {
  if (proposal.status !== "offen") return proposal;
  return { ...proposal, status: matches(proposal, preview) ? "uebernommen" : "geaendert" };
}

/** A newer proposal of the AI takes the place of an open one. */
export function supersedeProposal(proposal: Proposal): Proposal {
  return proposal.status === "offen" ? { ...proposal, status: "ersetzt" } : proposal;
}

const TEXTS: Record<ProposalStatus, string> = {
  offen:
    "Der Vorschlag steht in NOVIKOV CAD als Vorschau. Der Nutzer hat noch nicht entschieden. Mit novikov_proposal_status und diesem Ticket später nachfragen.",
  uebernommen: "Der Nutzer hat übernommen. Das Modell ist geändert (ein Rückgängig-Schritt).",
  abgelehnt: "Der Nutzer hat die Vorschau geschlossen, ohne zu übernehmen. Nichts wurde geändert.",
  geaendert:
    "Der Nutzer hat den vorgeschlagenen Befehl geändert oder einen anderen ausgeführt. Dieser Vorschlag wurde so nicht übernommen. Modell neu lesen.",
  veraltet:
    "Das Modell hat sich geändert, während der Vorschlag offen war. Er ist verfallen. Modell neu lesen und bei Bedarf neu vorschlagen.",
  ersetzt: "Ein neuerer Vorschlag hat diesen ersetzt.",
};

/** What the AI is told about a proposal, with the model state it may go on from. */
export function proposalReply(proposal: Proposal, revision: number) {
  return {
    ticket: proposal.ticket,
    befehl: proposal.title,
    status: proposal.status,
    meldung: TEXTS[proposal.status],
    revision,
  };
}
