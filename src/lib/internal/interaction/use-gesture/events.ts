import type { Point } from "../geometry.js";

/**
 * Adapted from @use-gesture/core 10.3.1, src/utils/events.ts:
 * distanceAngle (distance/origin only) and wheelValues (parameterized units).
 * Copyright (c) 2018-present Paul Henschel <drcmda@gmail.com>
 * MIT License; the complete notice is included in the package LICENSE.
 * Intentional differences and provenance: docs/interaction.md.
 */
export function pinchDistanceOrigin(first: Point | undefined, second: Point | undefined) {
  // The upstream helper catches a missing touch pair; our typed boundary is explicit.
  if (!first || !second) return undefined;
  const dx = second.x - first.x;
  const dy = second.y - first.y;
  const x = (second.x + first.x) / 2;
  const y = (second.y + first.y) / 2;
  return { distance: Math.hypot(dx, dy), x, y };
}

export function wheelValues(
  event: { deltaX: number; deltaY: number; deltaMode: number },
  units: { lineHeight: number; pageHeight: number },
): Point {
  let { deltaX, deltaY, deltaMode } = event;
  if (deltaMode === 1) {
    deltaX *= units.lineHeight;
    deltaY *= units.lineHeight;
  } else if (deltaMode === 2) {
    deltaX *= units.pageHeight;
    deltaY *= units.pageHeight;
  }
  return { x: deltaX, y: deltaY };
}
