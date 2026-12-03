import assert from "node:assert/strict";
import test from "node:test";
import { createDelayConstraint } from "../dist/internal/interaction/dnd-kit/delay.js";
import { createSortableTouchDrag } from "../dist/internal/interaction/sortable-touch.js";

test("dnd kit delay allows boundary jitter, cancels scroll intent and cannot activate after cancellation", t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let count = 0;
  const delay = createDelayConstraint({ delay: 350, tolerance: 8, onActivate() { count++; } });
  delay.begin({ x: 10, y: 10 });
  assert.equal(delay.move({ x: 10, y: 18 }), false);
  t.mock.timers.tick(349);
  assert.equal(count, 0);
  t.mock.timers.tick(1);
  assert.equal(count, 1);
  assert.equal(delay.move({ x: 200, y: 200 }), false, "active gestures no longer own a pending constraint");
  delay.begin({ x: 0, y: 0 });
  assert.equal(delay.move({ x: 6, y: 6 }), true, "diagonal movement uses Euclidean distance");
  t.mock.timers.tick(500);
  assert.equal(count, 1);
  delay.begin({ x: 0, y: 0 });
  t.mock.timers.tick(300);
  delay.begin({ x: 50, y: 50 });
  t.mock.timers.tick(50);
  assert.equal(count, 1, "a replacement cancels the old timeout");
  delay.cancel();
  t.mock.timers.tick(500);
  assert.equal(count, 1);
});

test("touch adapters are safe to create and cancel during SSR without browser globals", () => {
  const adapter = createSortableTouchDrag({ onStart() { return true; }, onMove() {}, onEnd() { assert.fail("no gesture started"); } });
  adapter.cancel();
  assert.equal(adapter.tracking, false);
});
