import type { MotionPresetName } from "../../motion/index.js";
import { getMotionOptions } from "./options.js";

const query = "(prefers-reduced-motion: reduce)";

/** Per-instance ownership of media listeners, WAAPI animations and Svelte/CSS targets. */
export function createMotionController() {
  const animations = new Map<Animation, () => void>();
  const elements = new Set<HTMLElement>();
  let media: MediaQueryList | undefined;
  let unlisten: (() => void) | undefined;

  function reduced() {
    return media?.matches ?? (typeof window === "undefined" ? true : window.matchMedia?.(query).matches ?? false);
  }
  function cancel() {
    for (const [animation, cleanup] of animations) { cleanup(); animation.cancel(); }
    animations.clear();
    for (const element of elements) for (const animation of element.getAnimations()) animation.cancel();
  }
  function destroy() {
    unlisten?.();
    unlisten = undefined;
    media = undefined;
    cancel();
    elements.clear();
  }

  return {
    get reduced() { return reduced(); },
    mount(onChange?: (reduced: boolean) => void): () => void {
      unlisten?.();
      if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
        media = window.matchMedia(query);
        const change = () => {
          if (media?.matches) cancel();
          onChange?.(media?.matches ?? false);
        };
        media.addEventListener("change", change);
        unlisten = () => media?.removeEventListener("change", change);
        change();
      } else onChange?.(reduced());
      return destroy;
    },
    /** Track only this element's animations, leaving child loading indicators alone. */
    track(element: HTMLElement) {
      elements.add(element);
      return { destroy() { elements.delete(element); } };
    },
    animate(element: HTMLElement, keyframes: Keyframe[] | PropertyIndexedKeyframes, preset: MotionPresetName, overrides: KeyframeAnimationOptions = {}): Animation | null {
      if (reduced() || !element.isConnected || typeof element.animate !== "function") return null;
      const options = { ...getMotionOptions(element, preset), ...overrides };
      if (options.duration === 0) return null;
      const animation = element.animate(keyframes, options);
      const cleanup = () => {
        animation.removeEventListener("finish", settle);
        animation.removeEventListener("cancel", settle);
        animations.delete(animation);
      };
      const settle = () => {
        // Height measurement may cancel and immediately resume the same animation.
        if (animation.playState === "idle" || animation.playState === "finished") cleanup();
      };
      animations.set(animation, cleanup);
      animation.addEventListener("finish", settle);
      animation.addEventListener("cancel", settle);
      return animation;
    },
    cancel,
    destroy,
  };
}
