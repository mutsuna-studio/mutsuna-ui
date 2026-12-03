import { motionPresets, motionTokens, type MotionEasing, type MotionPresetName } from "../../motion/index.js";

const easingRoles = { reorder: "reorder", content: "standard", layout: "standard", navigation: "navigation", highlight: "emphasized" } as const;
const cssEasings: Record<string, MotionEasing> = {
  linear: [0, 0, 1, 1], ease: [0.25, 0.1, 0.25, 1], "ease-in": [0.42, 0, 1, 1],
  "ease-out": [0, 0, 0.58, 1], "ease-in-out": [0.42, 0, 0.58, 1],
};

export function parseBezier(value: string): MotionEasing | undefined {
  if (Object.hasOwn(cssEasings, value)) return cssEasings[value];
  const match = /^cubic-bezier\(\s*([^()]+)\s*\)$/.exec(value);
  if (!match) return;
  const parts = match[1].split(",");
  if (parts.some(part => !part.trim())) return;
  const points = parts.map(Number);
  if (points.length !== 4 || points.some(n => !Number.isFinite(n)) || points[0] < 0 || points[0] > 1 || points[2] < 0 || points[2] > 1) return;
  return points as unknown as MotionEasing;
}

/** CSS and Svelte use the same curve, including custom cubic-bezier tokens. */
export function bezierEasing([x1, y1, x2, y2]: MotionEasing): (progress: number) => number {
  const sample = (t: number, a: number, b: number) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3;
  return progress => {
    if (progress <= 0 || progress >= 1) return Math.min(1, Math.max(0, progress));
    let low = 0, high = 1, t = progress;
    for (let i = 0; i < 24; i++) {
      const x = sample(t, x1, x2);
      if (Math.abs(x - progress) < 1e-8) break;
      if (x < progress) low = t; else high = t;
      t = (low + high) / 2;
    }
    return sample(t, y1, y2);
  };
}

/** Read inherited/scoped CSS variables; standalone JS defaults need no stylesheet. */
export function getMotionOptions(element: HTMLElement, preset: MotionPresetName) {
  const fallback = motionPresets[preset];
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  const durationValue = style?.getPropertyValue(`--motion-duration-${preset}`).trim() ?? "";
  const match = /^([\d.]+)(ms|s)$/.exec(durationValue);
  const duration = match ? Number(match[1]) * (match[2] === "s" ? 1000 : 1) : NaN;
  const easing = style?.getPropertyValue(`--motion-easing-${easingRoles[preset]}`).trim() ?? "";
  return { duration: Number.isFinite(duration) ? duration : fallback.duration, easing: parseBezier(easing) ? easing : fallback.easing };
}

export function getNavigationDistance(element: HTMLElement): number {
  const value = element.ownerDocument.defaultView?.getComputedStyle(element).getPropertyValue("--motion-distance-navigation").trim() ?? "";
  return /^[\d.]+px$/.test(value) && Number.isFinite(Number.parseFloat(value)) ? Number.parseFloat(value) : motionTokens.distance.navigation;
}
