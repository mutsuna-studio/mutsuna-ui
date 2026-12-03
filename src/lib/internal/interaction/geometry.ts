/** Viewport coordinates shared by pointer, touch and native drag adapters. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

export function clientPoint(event: { clientX: number; clientY: number }): Point {
  return { x: event.clientX, y: event.clientY };
}

export function distance(from: Point, to: Point): number {
  return Math.hypot(to.x - from.x, to.y - from.y);
}

/** A distance-only swipe, preserving the viewer's existing direction policy. */
export function horizontalSwipe(from: Point, to: Point, minimum: number, axisRatio: number): -1 | 1 | undefined {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return Math.abs(dx) >= minimum && Math.abs(dx) > Math.abs(dy) * axisRatio
    ? dx < 0 ? 1 : -1
    : undefined;
}
