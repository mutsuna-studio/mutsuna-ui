import assert from "node:assert/strict";
import test from "node:test";
import { pinchDistanceOrigin, wheelValues } from "../dist/internal/interaction/use-gesture/events.js";
import { createPointerTracker } from "../dist/internal/interaction/pointers.js";

test("ported pinch geometry handles missing, coincident and reversed pointer pairs", () => {
  assert.equal(pinchDistanceOrigin(undefined, { x: 1, y: 2 }), undefined);
  assert.equal(pinchDistanceOrigin({ x: 1, y: 2 }, undefined), undefined);
  assert.deepEqual(pinchDistanceOrigin({ x: -10, y: 20 }, { x: -10, y: 20 }), { distance: 0, x: -10, y: 20 });
  const a = { x: -4, y: -3 }, b = { x: 2, y: 5 };
  assert.deepEqual(pinchDistanceOrigin(a, b), { distance: 10, x: -1, y: 1 });
  assert.deepEqual(pinchDistanceOrigin(b, a), pinchDistanceOrigin(a, b));
});

test("pinch input keeps the first pair stable and recomputes after removal or cancellation", () => {
  const pointers = createPointerTracker();
  const sample = (pointerId, clientX, clientY = 0) => ({ pointerId, clientX, clientY });
  pointers.add(sample(1, 0));
  pointers.add(sample(2, 40));
  pointers.add(sample(3, 100));
  pointers.move(sample(3, 200));
  assert.deepEqual(pointers.pinch(), { distance: 40, x: 20, y: 0 }, "third pointer must not replace an active pair");
  pointers.remove(1);
  assert.deepEqual(pointers.pinch(), { distance: 160, x: 120, y: 0 }, "Mutsuna re-pairs remaining pointers without keeping removed coordinates");
  pointers.remove(3);
  assert.equal(pointers.pinch(), undefined);
  pointers.clear();
  assert.equal(pointers.move(sample(2, 999)), undefined);
  pointers.add(sample(1, 20, 30));
  pointers.add(sample(2, 20, 30));
  assert.deepEqual(pointers.pinch(), { distance: 0, x: 20, y: 30 }, "reused IDs must not retain the old pair");
});

test("ported wheel normalization preserves the viewer's pixel, line and viewport page units", () => {
  const units = { lineHeight: 16, pageHeight: 600 };
  assert.deepEqual(wheelValues({ deltaX: 2, deltaY: -3, deltaMode: 0 }, units), { x: 2, y: -3 });
  assert.deepEqual(wheelValues({ deltaX: 2, deltaY: -3, deltaMode: 1 }, units), { x: 32, y: -48 });
  assert.deepEqual(wheelValues({ deltaX: 2, deltaY: -3, deltaMode: 2 }, units), { x: 1200, y: -1800 });
  assert.deepEqual(wheelValues({ deltaX: 0, deltaY: 0.5, deltaMode: 2 }, { ...units, pageHeight: 320 }), { x: 0, y: 160 });
  assert.deepEqual(wheelValues({ deltaX: 0, deltaY: 0, deltaMode: 1 }, units), { x: 0, y: 0 });
});
