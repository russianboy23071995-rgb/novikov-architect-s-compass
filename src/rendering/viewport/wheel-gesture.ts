/**
 * Wheel events of mouse and touchpad (docs/RAUMKNICK_TOUCHPAD.md, TP1–TP3): a mouse wheel
 * zooms, a two-finger swipe on a touchpad moves the view, a pinch zooms smoothly about the
 * fingers. Pure, so the decision is tested without a browser.
 */
export type WheelInput = {
  deltaX: number;
  deltaY: number;
  /** 0 pixels, 1 lines, 2 pages. */
  deltaMode: number;
  /** Set by the browser for a pinch on a touchpad (and for Ctrl + mouse wheel). */
  ctrlKey: boolean;
  /** Chromium's older value: ±120 per mouse notch, −3 × deltaY for a touchpad. */
  wheelDeltaY?: number | undefined;
};

export type WheelGesture =
  | { kind: "zoom"; factor: number }
  /** Screen pixels the content moves by. */
  | { kind: "pan"; x: number; y: number };

/** Whether the event comes from a touchpad swipe rather than the notches of a mouse wheel. */
export function touchpadSwipe(event: WheelInput): boolean {
  if (event.ctrlKey || event.deltaMode !== 0) return false;
  // Sideways is a swipe (or Shift + wheel, which then moves sideways, too).
  if (event.deltaX !== 0) return true;
  const legacy = event.wheelDeltaY;
  // A notch is 120 or a multiple, also where the Mac accelerates deltaY to odd values.
  if (legacy && Math.abs(legacy) % 120 === 0) return false;
  if (!Number.isInteger(event.deltaY)) return true;
  if (!legacy) return false;
  // A touchpad reports three times the pixels.
  return Math.abs(Math.abs(legacy) - 3 * Math.abs(event.deltaY)) < 1;
}

/**
 * What a wheel event does: pan for a touchpad swipe, a smooth zoom for a pinch (small steps,
 * about 1 % per pixel), the former zoom for a mouse wheel.
 */
export function wheelGesture(event: WheelInput, pageHeight: number): WheelGesture {
  const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? pageHeight : 1;
  if (touchpadSwipe(event)) return { kind: "pan", x: -event.deltaX, y: -event.deltaY };
  const delta = event.deltaY * scale;
  if (event.ctrlKey && event.deltaMode === 0 && Math.abs(delta) < 50)
    return { kind: "zoom", factor: Math.exp(-delta * 0.01) };
  return { kind: "zoom", factor: Math.exp(-Math.max(-300, Math.min(300, delta)) * 0.002) };
}

/** The fields of a DOM wheel event (getters of its prototype, so never spread it). */
export function wheelInput(event: WheelEvent): WheelInput {
  return {
    deltaX: event.deltaX,
    deltaY: event.deltaY,
    deltaMode: event.deltaMode,
    ctrlKey: event.ctrlKey,
    wheelDeltaY: (event as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY,
  };
}
