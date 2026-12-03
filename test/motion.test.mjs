import assert from "node:assert/strict";
import test from "node:test";
import { motionTokens, motionPresets } from "../dist/motion/index.js";
import { bezierEasing, parseBezier } from "../dist/internal/motion/options.js";
import { createMotionController } from "../dist/internal/motion/controller.js";

test("shared reorder curve preserves the previous cubicOut motion exactly", () => {
  const easing = bezierEasing(motionTokens.easing.reorder);
  for (const t of [0, 0.01, 0.1, 0.25, 0.5, 0.9, 0.99, 1]) assert.ok(Math.abs(easing(t) - (1 - (1 - t) ** 3)) < 1e-7);
  assert.equal(motionPresets.reorder.duration, 180);
  assert.deepEqual(parseBezier(motionPresets.navigation.easing), motionTokens.easing.navigation);
  assert.equal(parseBezier("cubic-bezier(2, 0, 0, 1)"), undefined);
  assert.equal(parseBezier("cubic-bezier(0, , 1, 1)"), undefined);
  assert.equal(parseBezier("steps(2)"), undefined);
});

test("motion controllers can mount, read preference and dispose without browser globals", () => {
  const motion = createMotionController();
  let reduced;
  const cleanup = motion.mount(value => { reduced = value; });
  assert.equal(reduced, true);
  assert.equal(motion.reduced, true);
  cleanup();
  motion.destroy();
});
