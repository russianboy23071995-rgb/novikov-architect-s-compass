import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { PlanCamera } from "@/rendering/viewport/plan-camera";
import { pickUniverseTile, type Tile } from "./universe-tile";

/**
 * Easter egg (docs/EASTER_EGG.md): the star in the status bar sends this event; the active plan
 * lets one major grid tile in view fall out of the canvas, a small universe shows behind it, and
 * after about four seconds the gap closes again.
 */
export const UNIVERSE_EVENT = "novikov:universum";

/** Timeline in milliseconds. */
const LIFT = 280;
const FALL = 1000;
const CLOSE_AT = 3300;
const CLOSE = 800;
const END = CLOSE_AT + CLOSE + 60;

type Star = { x: number; y: number; r: number; color: string; glow: boolean; delay: number };

const STAR_COLOURS = ["#ffffff", "#ffffff", "#d6e4ff", "#e9dcff", "#bfd4ff", "#fff4dc"];

function makeStars(size: number): Star[] {
  const count = Math.max(28, Math.min(170, Math.round((size * size) / 700)));
  const stars: Star[] = [];
  for (let k = 0; k < count; k++) {
    // A third of the stars crowd along the band of the milky way (a diagonal through the tile).
    const onBand = k % 3 === 0;
    let x = Math.random(),
      y = Math.random();
    if (onBand) {
      const u = Math.random();
      x = u;
      y = 0.78 - u * 0.56 + (Math.random() - 0.5) * 0.16;
    }
    const bright = Math.random() < 0.08;
    stars.push({
      x: x * 100,
      y: y * 100,
      r: bright ? 1.6 + Math.random() * 0.9 : 0.6 + Math.random() * 0.9,
      color: STAR_COLOURS[Math.floor(Math.random() * STAR_COLOURS.length)]!,
      glow: bright,
      delay: Math.random() * 3,
    });
  }
  return stars;
}

/** The colour behind the plan: the first ancestor with a background (white in the viewport). */
function surfaceColour(element: Element | null): string {
  for (let e = element; e; e = e.parentElement) {
    const colour = getComputedStyle(e).backgroundColor;
    if (colour && colour !== "transparent" && !/^rgba\(.*,\s*0\)$/.test(colour)) return colour;
  }
  return "var(--workspace)";
}

function gridBackground(size: number, grid: boolean, surface: string): CSSProperties {
  const step = size / 5;
  return {
    backgroundColor: surface,
    ...(grid
      ? {
          backgroundImage: [
            "linear-gradient(to right, var(--grid-major) 1px, transparent 1px)",
            "linear-gradient(to bottom, var(--grid-major) 1px, transparent 1px)",
            "linear-gradient(to right, var(--grid-minor) 1px, transparent 1px)",
            "linear-gradient(to bottom, var(--grid-minor) 1px, transparent 1px)",
          ].join(", "),
          backgroundSize: `${size}px ${size}px, ${size}px ${size}px, ${step}px ${step}px, ${step}px ${step}px`,
        }
      : {}),
  };
}

export function UniverseEgg({
  camera,
  viewSize,
  grid,
}: {
  camera: PlanCamera;
  viewSize: { width: number; height: number };
  grid: boolean;
}) {
  const [run, setRun] = useState<{
    id: number;
    tile: Tile;
    stars: Star[];
    surface: string;
  } | null>(null);
  const anchor = useRef<HTMLSpanElement>(null);
  const latest = useRef({ camera, viewSize });
  latest.current = { camera, viewSize };
  const piece = useRef<HTMLDivElement>(null);
  const patch = useRef<HTMLDivElement>(null);
  const running = useRef(false);

  useEffect(() => {
    const start = () => {
      if (running.current) return;
      const { camera: c, viewSize: v } = latest.current;
      if (v.width < 40 || v.height < 40) return;
      const tile = pickUniverseTile(c, v);
      running.current = true;
      setRun({
        id: Date.now(),
        tile,
        stars: makeStars(tile.size),
        surface: surfaceColour(anchor.current?.parentElement ?? null),
      });
    };
    window.addEventListener(UNIVERSE_EVENT, start);
    return () => window.removeEventListener(UNIVERSE_EVENT, start);
  }, []);

  useEffect(() => {
    if (!run) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const animations: Animation[] = [];
    const tile = piece.current,
      cover = patch.current;
    if (tile && typeof tile.animate === "function") {
      if (reduced) {
        // Without motion: the tile only fades, the universe shows, the tile fades back in.
        animations.push(
          tile.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: "forwards" }),
        );
      } else {
        const fall = latest.current.viewSize.height - run.tile.top + 60;
        const turn = (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 10);
        const drift = (Math.random() - 0.5) * run.tile.size * 0.25;
        const shadow = "0 14px 22px rgb(0 0 0 / 0.35), 0 3px 6px rgb(0 0 0 / 0.25)";
        animations.push(
          tile.animate(
            [
              { transform: "translate(0, 0) scale(1)", boxShadow: "0 0 0 rgb(0 0 0 / 0)" },
              { transform: "translate(0, -4px) scale(1.035)", boxShadow: shadow },
            ],
            { duration: LIFT, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)", fill: "forwards" },
          ),
          // Gravity: the distance grows with the square of the time (ease-in quad).
          tile.animate(
            [
              { transform: "translate(0, -4px) scale(1.035) rotate(0deg)", boxShadow: shadow },
              {
                transform: `translate(${drift}px, ${fall}px) scale(1.035) rotate(${turn}deg)`,
                boxShadow: shadow,
              },
            ],
            {
              duration: FALL,
              delay: LIFT,
              easing: "cubic-bezier(0.55, 0.085, 0.68, 0.53)",
              fill: "forwards",
            },
          ),
        );
      }
    }
    if (cover && typeof cover.animate === "function")
      animations.push(
        cover.animate(
          reduced
            ? [{ opacity: 0 }, { opacity: 1 }]
            : [
                { opacity: 0, transform: "scale(0.9)" },
                { opacity: 1, transform: "scale(1)" },
              ],
          {
            duration: reduced ? 600 : CLOSE,
            delay: CLOSE_AT,
            easing: "cubic-bezier(0.45, 0, 0.25, 1)",
            fill: "both",
          },
        ),
      );
    const done = window.setTimeout(() => {
      running.current = false;
      setRun(null);
    }, END);
    return () => {
      window.clearTimeout(done);
      for (const a of animations) a.cancel();
    };
  }, [run]);

  if (!run) return <span ref={anchor} hidden />;
  const { tile, stars, surface } = run;
  const box: CSSProperties = {
    left: tile.left,
    top: tile.top,
    width: tile.size,
    height: tile.size,
  };
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <span ref={anchor} hidden />
      <div className="universe-hole absolute overflow-hidden" style={box}>
        <div className="universe-milkyway absolute" />
        {stars.map((s, k) => (
          <span
            key={k}
            className="universe-star absolute rounded-full"
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: s.r * 2,
              height: s.r * 2,
              background: s.color,
              boxShadow: s.glow ? `0 0 ${s.r * 4}px ${s.r}px rgb(190 210 255 / 0.55)` : undefined,
              animationDelay: `${s.delay}s`,
            }}
          />
        ))}
      </div>
      <div
        ref={patch}
        className="absolute"
        style={{ ...box, ...gridBackground(tile.size, grid, surface) }}
      />
      <div
        ref={piece}
        className="absolute will-change-transform"
        style={{ ...box, ...gridBackground(tile.size, grid, surface) }}
      />
    </div>
  );
}
