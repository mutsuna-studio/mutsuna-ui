import { flip } from "svelte/animate";
import { motionTokens } from "../../motion/index.js";
import { bezierEasing, getMotionOptions, parseBezier } from "./options.js";

export function motionFlip(element: HTMLElement, rectangles: { from: DOMRect; to: DOMRect }, options: { duration?: number } = {}) {
  const config = getMotionOptions(element, "reorder");
  return flip(element, rectangles, {
    duration: options.duration ?? config.duration,
    easing: bezierEasing(parseBezier(config.easing) ?? motionTokens.easing.reorder),
  });
}
