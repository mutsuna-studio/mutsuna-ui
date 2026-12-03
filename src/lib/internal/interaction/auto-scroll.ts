import type { Point } from "./geometry.js";

/** Scroll on each input update, preserving the calendar's existing timing and edge insets. */
export function scrollAtEdges(viewport: HTMLElement, point: Point, options: {
  vertical: { start: number; end: number };
  horizontal?: { start: number; end: number };
  step: number;
}) {
  const rect = viewport.getBoundingClientRect();
  if (point.y < rect.top + options.vertical.start) viewport.scrollTop -= options.step;
  if (point.y > rect.bottom - options.vertical.end) viewport.scrollTop += options.step;
  if (options.horizontal) {
    if (point.x < rect.left + options.horizontal.start) viewport.scrollLeft -= options.step;
    if (point.x > rect.right - options.horizontal.end) viewport.scrollLeft += options.step;
  }
}
