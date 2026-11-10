// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Desktop build (docs/DESKTOP.md): a static single-page app shell for the Electron window.
const desktop = process.env["NOVIKOV_DESKTOP"] === "1";

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
    ...(desktop ? { spa: { enabled: true } } : {}),
  },
  // The IFC reader runs in a module worker that loads web-ifc on demand (docs/GROSSE_MODELLE.md).
  vite: { worker: { format: "es" } },
});
