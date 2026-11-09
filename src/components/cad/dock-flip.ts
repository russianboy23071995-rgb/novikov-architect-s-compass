/**
 * Glide of the tool dock between upright and horizontal (docs/OBERFLAECHE_MILCHGLAS.md, M4):
 * remember where the bar and every button were, let React lay them out anew, then move each from
 * its old place to the new one while the glass resizes ("FLIP"). Marked children carry data-fl.
 */
export type DockSnapshot = {
  left: number;
  top: number;
  width: number;
  height: number;
  items: (readonly [number, number])[];
};

const DURATION = 360;
const EASE = "cubic-bezier(.22,.9,.25,1)";

function marked(bar: HTMLElement) {
  return Array.from(bar.querySelectorAll<HTMLElement>("[data-fl]"));
}

export function captureDock(bar: HTMLElement): DockSnapshot {
  const r = bar.getBoundingClientRect();
  return {
    left: r.left,
    top: r.top,
    width: bar.offsetWidth,
    height: bar.offsetHeight,
    items: marked(bar).map((el) => {
      const e = el.getBoundingClientRect();
      return [e.left - r.left, e.top - r.top] as const;
    }),
  };
}

const timers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

export function playDockFlip(bar: HTMLElement, before: DockSnapshot) {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const items = marked(bar);
  const width = bar.offsetWidth,
    height = bar.offsetHeight;
  const keep = { transition: bar.style.transition, overflow: bar.style.overflow };
  bar.style.transition = "none";
  bar.style.overflow = "hidden";
  bar.style.width = `${before.width}px`;
  bar.style.height = `${before.height}px`;
  const now = bar.getBoundingClientRect();
  bar.style.transform = `translate(${before.left - now.left}px, ${before.top - now.top}px)`;
  items.forEach((el, i) => {
    const old = before.items[i];
    if (!old) return;
    const e = el.getBoundingClientRect();
    el.style.transition = "none";
    el.style.transform = `translate(${old[0] - (e.left - now.left)}px, ${old[1] - (e.top - now.top)}px)`;
  });
  void bar.offsetWidth;
  requestAnimationFrame(() => {
    bar.style.transition = `width ${DURATION}ms ${EASE}, height ${DURATION}ms ${EASE}, transform ${DURATION}ms ${EASE}`;
    bar.style.width = `${width}px`;
    bar.style.height = `${height}px`;
    bar.style.transform = "";
    items.forEach((el, i) => {
      el.style.transition = `transform ${DURATION}ms ${EASE} ${Math.min(i, 16) * 8}ms`;
      el.style.transform = "";
    });
    clearTimeout(timers.get(bar));
    timers.set(
      bar,
      setTimeout(() => {
        bar.style.transition = keep.transition;
        bar.style.overflow = keep.overflow;
        bar.style.width = "";
        bar.style.height = "";
        items.forEach((el) => (el.style.transition = ""));
      }, DURATION + 200),
    );
  });
}
