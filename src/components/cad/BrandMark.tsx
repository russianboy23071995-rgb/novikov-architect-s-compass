import { BRAND_N_PATH, BRAND_N_VIEW_BOX } from "./brand-mark";

/** The black N in front of the word mark (docs/INSTALLER.md, LO2). */
export function BrandMark({ size = 14 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      data-brand-mark=""
      width={size}
      height={size}
      viewBox={BRAND_N_VIEW_BOX}
      className="shrink-0 self-center"
    >
      <path d={BRAND_N_PATH} fill="#000000" />
    </svg>
  );
}
