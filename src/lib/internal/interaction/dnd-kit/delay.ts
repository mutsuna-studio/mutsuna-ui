/**
 * Adapted from @dnd-kit/dom 0.5.1, DelayConstraint.ts (01bc678e93477e56a78aa2244c69b08a96cb0da6).
 * Copyright (c) 2021, Claudéric Demers — MIT; see package LICENSE.
 * The component owns events; this constraint only owns the pending delay.
 */
import { distance, type Point } from "../geometry.js";

export function createDelayConstraint(options: { delay: number; tolerance: number; onActivate: () => void }) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let origin: Point | undefined;

  function cancel() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    origin = undefined;
  }

  return {
    begin(point: Point) {
      cancel();
      origin = { ...point };
      timer = setTimeout(() => {
        timer = undefined;
        origin = undefined;
        options.onActivate();
      }, options.delay);
    },
    move(point: Point): boolean {
      if (!origin || distance(origin, point) <= options.tolerance) return false;
      cancel();
      return true;
    },
    cancel,
  };
}
