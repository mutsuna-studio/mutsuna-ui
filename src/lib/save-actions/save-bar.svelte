<script lang="ts">
import { prefersReducedMotion } from "svelte/motion";
import { bezierEasing, getMotionOptions, getNavigationDistance, parseBezier } from "../internal/motion/options.js";
import { motionTokens } from "../motion/index.js";
import { cn } from "../utils.js";
import FormActions from "./form-actions.svelte";
import type { SaveBarProps } from "./types.js";

let { position = "bottom", class: className, ...actions }: SaveBarProps = $props();

function reveal(node: HTMLElement, leaving: boolean) {
  const { duration, easing } = getMotionOptions(node, leaving ? "layout" : "content");
  const distance = getNavigationDistance(node) / 2 * (position === "top" ? -1 : 1);
  const curve = bezierEasing(parseBezier(easing) ?? motionTokens.easing.standard);
  return {
    duration: prefersReducedMotion.current ? 0 : duration,
    easing: leaving ? (t: number) => 1 - curve(1 - t) : curve,
    css: (t: number, u: number) => `opacity: ${t}; translate: 0 ${u * distance}px; scale: ${1 - u * 0.015}`,
  };
}
</script>

<div in:reveal|global={false} out:reveal|global={true} data-slot="save-bar" class={cn(
  "rounded-xl border bg-background px-3 py-2 shadow-sm",
  position === "top" && "sticky top-4 z-10 shadow-lg",
  position === "bottom" && "sticky bottom-[max(1rem,env(safe-area-inset-bottom))] z-10 shadow-lg",
  className
)}>
  <FormActions {...actions} />
</div>
