import { clientPoint, type Point } from "./geometry.js";
import { pinchDistanceOrigin } from "./use-gesture/events.js";

type PointerSample = { pointerId: number; clientX: number; clientY: number };

/** Instance-local pointer data. Event listeners, capture and rendering belong to the adapter. */
export function createPointerTracker() {
  const points = new Map<number, Point>();
  return {
    get size() { return points.size; },
    has(id: number) { return points.has(id); },
    add(event: PointerSample) { points.set(event.pointerId, clientPoint(event)); },
    move(event: PointerSample): Point | undefined {
      const previous = points.get(event.pointerId);
      if (previous) points.set(event.pointerId, clientPoint(event));
      return previous;
    },
    remove(id: number) { points.delete(id); },
    clear() { points.clear(); },
    pinch() {
      const [a, b] = points.values();
      return pinchDistanceOrigin(a, b);
    },
  };
}
