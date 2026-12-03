import { expect, test, vi } from "vitest";
import { createMotionController } from "../../src/lib/internal/motion/controller.js";
import { animateContentHeight } from "../../src/lib/internal/animate-content-height.js";

function preference() {
  const media = Object.assign(new EventTarget(), { matches: false });
  const spy = vi.spyOn(window, "matchMedia").mockReturnValue(media as unknown as MediaQueryList);
  return { set(value: boolean) { media.matches = value; media.dispatchEvent(new Event("change")); }, restore() { spy.mockRestore(); } };
}

test("scoped CSS options, live preference changes, owned animations and cleanup share one controller", () => {
  const setting = preference();
  const element = document.createElement("div"), child = document.createElement("div");
  element.style.cssText = "--motion-duration-content: 1.2s; --motion-easing-standard: cubic-bezier(.3,0,.5,1)";
  element.append(child); document.body.append(element);
  const motion = createMotionController();
  const changed = vi.fn();
  const destroy = motion.mount(changed);
  motion.track(element);
  try {
    const owned = motion.animate(child, [{ opacity: 0 }, { opacity: 1 }], "content")!;
    expect(owned.effect!.getTiming().duration).toBe(1200);
    expect(owned.effect!.getTiming().easing).toBe("cubic-bezier(0.3, 0, 0.5, 1)");
    const parentAnimation = element.animate([{ opacity: 0 }, { opacity: 1 }], 5000);
    const independentChild = child.animate([{ opacity: 0.5 }, { opacity: 1 }], 5000);
    setting.set(true);
    expect(owned.playState).toBe("idle");
    expect(parentAnimation.playState).toBe("idle");
    expect(independentChild.playState).not.toBe("idle");
    expect(motion.animate(element, [{ opacity: 0 }, { opacity: 1 }], "content")).toBeNull();
    setting.set(false);
    const resumed = motion.animate(element, [{ opacity: 0 }, { opacity: 1 }], "content")!;
    destroy();
    expect(resumed.playState).toBe("idle");
    const calls = changed.mock.calls.length;
    setting.set(true);
    expect(changed.mock.calls.length).toBe(calls);
    independentChild.cancel();
  } finally { motion.destroy(); element.remove(); setting.restore(); }
});

test("height interpolation settles at natural height when reduced motion changes during playback", async () => {
  const setting = preference();
  const element = document.createElement("div"), content = document.createElement("div");
  element.style.cssText = "width: 300px; --motion-duration-content: 1200ms";
  content.style.height = "40px";
  element.append(content); document.body.append(element);
  const destroy = animateContentHeight(element);
  try {
    await new Promise(requestAnimationFrame);
    content.style.height = "180px";
    await expect.poll(() => element.getAnimations().length).toBeGreaterThan(0);
    expect(element.getAnimations()[0].effect!.getTiming().duration).toBe(1200);
    setting.set(true);
    await expect.poll(() => element.getAnimations().length).toBe(0);
    expect(element.getBoundingClientRect().height).toBe(180);
    expect(element.style.height).toBe("");
    content.style.height = "60px";
    await new Promise(requestAnimationFrame);
    expect(element.getAnimations()).toHaveLength(0);
    expect(element.getBoundingClientRect().height).toBe(60);
  } finally { destroy(); element.remove(); setting.restore(); }
});
