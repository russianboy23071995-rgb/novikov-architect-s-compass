import { createFileRoute } from "@tanstack/react-router";
import { ClientWindow } from "@/components/client/ClientWindow";

// Client (docs/CLIENT.md): the start window of the desktop program.
export const Route = createFileRoute("/start")({
  head: () => ({ meta: [{ title: "NOVIKOV CAD" }] }),
  component: ClientWindow,
});
