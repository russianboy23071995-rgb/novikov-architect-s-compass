import { useId, useMemo } from "react";
import { cn } from "@/lib/utils";
import type { ToolIconProps } from "./tool-icons";
import { LINE_PICTOGRAMS, PACKAGE_FALLBACK } from "./line-pictograms";

/**
 * Pictograms of the tool rail, the constructions and the navigator (docs/WERKZEUGLEISTE.md, WL3;
 * package in assets/piktogramme): line art on the 24 px grid in two states. Inactive: line with
 * a light duotone face, in the text colour. Active: the face filled, inner lines left out, in
 * `--pikto-aktiv` (turquoise, darker on light surfaces). Size, colours and the duotone face
 * follow the display settings (WL4, pictogram-settings.ts).
 */
const files = import.meta.glob<string>("../../assets/piktogramme/*/*/*.svg", {
  query: "?raw",
  import: "default",
  eager: true,
});

export type PictogramGroup = "werkzeuge" | "navigator";

const source = (group: PictogramGroup, name: string, active: boolean) =>
  files[`../../assets/piktogramme/${active ? "aktiv" : "inaktiv"}/${group}/${name}.svg`];

/** The file's markup made fit for inline use: no title (the control names itself), filling the
 * surrounding element whatever a parent sets for svg (the button's 16 px, WL4), and mask ids
 * unique per instance, so several pictograms never share one. */
function inline(markup: string, uid: string) {
  return markup
    .replace(/<title>[\s\S]*?<\/title>\s*/g, "")
    .replace(
      /width="24" height="24"/,
      'width="100%" height="100%" style="width:100%;height:100%;display:block" aria-hidden="true" focusable="false"',
    )
    .replace(/id="([^"]+)"/g, (_m, id: string) => `id="${uid}-${id}"`)
    .replace(/url\(#([^)]+)\)/g, (_m, id: string) => `url(#${uid}-${id})`);
}

export function Pictogram({
  group,
  name,
  active = false,
  tinted = true,
  size = 24,
  className,
}: {
  group: PictogramGroup;
  name: string;
  active?: boolean;
  /** Active in the turquoise; false keeps the surrounding text colour (e.g. on a dark button). */
  tinted?: boolean;
  /** Base size in pixels; the display settings scale it (`--pikto-scale`). */
  size?: number;
  className?: string | undefined;
}) {
  const uid = "p" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const key = `${group}/${name}`;
  const line = LINE_PICTOGRAMS[key];
  const markup =
    source(group, name, active) ??
    (PACKAGE_FALLBACK[key] ? source(group, PACKAGE_FALLBACK[key], active) : undefined);
  const html = useMemo(() => (markup ? inline(markup, uid) : ""), [markup, uid]);
  const extent = `calc(${size}px * var(--pikto-scale, 1))`;
  const colour = active
    ? tinted
      ? "var(--pikto-aktiv)"
      : undefined
    : "var(--pikto-linie, currentColor)";
  return (
    <span
      aria-hidden="true"
      data-linie={line ? "" : undefined}
      className={cn("pikto inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: extent, height: extent, ...(colour ? { color: colour } : {}) }}
    >
      {line && (
        // Line pictogram of the Milchglas design (P1); the package one stays for its style.
        <svg
          className="pikto-linie block size-full"
          // Buttons size every svg inside them (16 px); the pictogram keeps its own size (P5).
          style={{ width: "100%", height: "100%" }}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={active ? 1.9 : 1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          focusable="false"
        >
          <path d={line} />
        </svg>
      )}
      <span className="pikto-paket block size-full" dangerouslySetInnerHTML={{ __html: html }} />
    </span>
  );
}

/** Tool icons of the planned tools (WL3), for the places that take a plain tool icon. */
export function RoofWindowIcon({ className }: ToolIconProps) {
  return <Pictogram group="werkzeuge" name="dachflaechenfenster" size={18} className={className} />;
}
export function RailingIcon({ className }: ToolIconProps) {
  return <Pictogram group="werkzeuge" name="gelaender" size={18} className={className} />;
}
export function TerrainIcon({ className }: ToolIconProps) {
  return <Pictogram group="werkzeuge" name="gelaende" size={18} className={className} />;
}
