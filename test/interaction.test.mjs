import assert from "node:assert/strict";
import test from "node:test";
import { createDragActivation } from "../dist/internal/interaction/drag-activation.js";
import { createHold } from "../dist/internal/interaction/interact/hold.js";
import { createPointerTracker } from "../dist/internal/interaction/pointers.js";
import { horizontalSwipe } from "../dist/internal/interaction/geometry.js";
import { crossesSwapThreshold } from "../dist/internal/interaction/sortable.js";
import { createDragPreview } from "../dist/internal/drag/session.js";

const options = { distance: 4, holdDelay: 450, holdTolerance: 8, onHold() {} };
const point = (x, y = 0) => ({ x, y });
const pointer = (pointerId, clientX, clientY = 0) => ({ pointerId, clientX, clientY });

test("ported interact hold ignores duplicate/jitter moves and cancels real movement", t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let count = 0;
  const hold = createHold({ delay: 450, onStart() { count++; } });
  hold.prepare();
  assert.equal(hold.move(false, false), false);
  assert.equal(hold.move(true, true), false, "duplicate input must not cancel the timer");
  t.mock.timers.tick(450);
  assert.equal(count, 1);
  assert.equal(hold.move(true, false), false, "an active drag no longer owns a hold timer");
  hold.prepare();
  assert.equal(hold.move(true, false), true);
  t.mock.timers.tick(450);
  assert.equal(count, 1);
});

test("drag activation keeps taps below threshold and remains active after returning to its origin", () => {
  const drag = createDragActivation(options);
  drag.begin(point(100, 80), false);
  assert.equal(drag.move(point(103, 80)), "armed");
  assert.equal(drag.move(point(104, 80)), "active");
  assert.equal(drag.move(point(100, 80)), "active");
  drag.cancel();
  assert.equal(drag.move(point(200)), "idle");
  drag.begin(point(100, 80), false);
  assert.equal(drag.phase, "armed", "a new gesture does not inherit activation");
  drag.cancel();
});

test("long press tolerates jitter, activates once, and allows movement after activation", t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let held = 0;
  const drag = createDragActivation({ ...options, onHold: () => held++ });
  drag.begin(point(0), true);
  assert.equal(drag.move(point(7)), "pending");
  t.mock.timers.tick(449);
  assert.equal(held, 0);
  t.mock.timers.tick(1);
  assert.equal(drag.phase, "active");
  assert.equal(held, 1);
  assert.equal(drag.move(point(100)), "active");
  t.mock.timers.tick(1000);
  assert.equal(held, 1);
  drag.cancel();
});

test("calendar thresholds use client-space diagonal distance and hold does not start on ordinary drag distance", t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let held = 0;
  const drag = createDragActivation({ ...options, onHold() { held++; } });
  drag.begin(point(10, 20), false);
  assert.equal(drag.move(point(12.4, 23.2)), "active", "3-4-5 diagonal scaled to the 4px inclusive threshold");
  drag.begin(point(10, 20), true);
  assert.equal(drag.move(point(14.8, 26.4)), "cancelled", "8px diagonal cancels a pending hold");
  t.mock.timers.tick(450);
  assert.equal(held, 0);
  drag.begin(point(0), true);
  assert.equal(drag.move(point(4)), "pending", "mouse threshold must not activate a pending touch hold");
  drag.cancel();
});

test("scroll intent, cancellation and replacement cannot leave a stale hold timer", t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let held = 0;
  const drag = createDragActivation({ ...options, onHold: () => held++ });
  drag.begin(point(0), true);
  assert.equal(drag.move(point(8)), "cancelled");
  t.mock.timers.tick(500);
  assert.equal(held, 0);
  assert.equal(drag.phase, "idle");

  drag.begin(point(0), true);
  t.mock.timers.tick(400);
  drag.begin(point(50), true);
  t.mock.timers.tick(50);
  assert.equal(held, 0, "replacing a gesture clears its timer");
  drag.cancel();
  t.mock.timers.tick(1000);
  assert.equal(held, 0, "destroy/blur/multitouch cancellation cannot activate later");
});

test("activation instances and their timers remain independent", t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const activated = [];
  const first = createDragActivation({ ...options, onHold: () => activated.push("first") });
  const second = createDragActivation({ ...options, onHold: () => activated.push("second") });
  first.begin(point(0), true);
  second.begin(point(0), true);
  first.cancel();
  t.mock.timers.tick(450);
  assert.deepEqual(activated, ["second"]);
  assert.equal(first.phase, "idle");
  assert.equal(second.phase, "active");
  second.cancel();
});

test("pointer tracking ignores unrelated movement and recomputes pinch pairs after removal", () => {
  const pointers = createPointerTracker();
  const other = createPointerTracker();
  pointers.add(pointer(1, 0));
  assert.equal(pointers.pinch(), undefined);
  assert.equal(pointers.move(pointer(99, 100)), undefined);
  assert.equal(pointers.size, 1);
  pointers.add(pointer(2, 40));
  assert.deepEqual(pointers.pinch(), { distance: 40, x: 20, y: 0 });
  assert.deepEqual(pointers.move(pointer(2, 80)), point(40));
  assert.deepEqual(pointers.pinch(), { distance: 80, x: 40, y: 0 });
  pointers.add(pointer(3, 80, 60));
  pointers.remove(1);
  assert.deepEqual(pointers.pinch(), { distance: 60, x: 80, y: 30 });
  pointers.remove(2);
  assert.equal(pointers.pinch(), undefined);
  other.add(pointer(3, 100));
  pointers.clear();
  assert.equal(pointers.size, 0);
  assert.equal(other.size, 1, "viewer instances do not share pointer IDs");
  pointers.add(pointer(3, 0));
  assert.deepEqual(pointers.move(pointer(3, 1)), point(0), "a reused pointer ID starts fresh");
});

test("swipe direction and sortable boundaries preserve their different thresholds", () => {
  assert.equal(horizontalSwipe(point(0), point(-48), 48, 1.5), 1);
  assert.equal(horizontalSwipe(point(0), point(48), 48, 1.5), -1);
  assert.equal(horizontalSwipe(point(0), point(47), 48, 1.5), undefined);
  assert.equal(horizontalSwipe(point(0), point(60, 40), 48, 1.5), undefined, "a diagonal gesture is not a horizontal swipe");
  const bounds = { top: 100, bottom: 190, height: 90 };
  assert.equal(crossesSwapThreshold(130, bounds, true, 1 / 3), false);
  assert.equal(crossesSwapThreshold(131, bounds, true, 1 / 3), true);
  assert.equal(crossesSwapThreshold(160, bounds, false, 1 / 3), false);
  assert.equal(crossesSwapThreshold(159, bounds, false, 1 / 3), true);
});

test("creating and disposing an unused native drag adapter is safe without browser globals", () => {
  createDragPreview({ slot: "sortable-list", axis: "y" }).clear();
});
