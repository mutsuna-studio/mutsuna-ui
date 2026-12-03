<script lang="ts">
  import type { HTMLProgressAttributes } from "svelte/elements";
  import { cn, type WithElementRef, type WithoutChildren } from "../utils.js";

  export type ProgressProps = WithoutChildren<
    Omit<WithElementRef<HTMLProgressAttributes, HTMLProgressElement>, "value" | "max">
  > & {
    /** Current progress, clamped to 0–max. Omit it (or pass null) when progress is unknown. */
    value?: number | null;
    /** Positive upper bound. Defaults to 100. */
    max?: number;
  };

  let { ref = $bindable(null), class: className, max = 100, value, ...restProps }: ProgressProps = $props();
  const upperBound = $derived(Number.isFinite(max) && max > 0 ? max : 100);
  const current = $derived(
    value == null || !Number.isFinite(value) ? undefined : Math.min(upperBound, Math.max(0, value))
  );
</script>

<progress
  {...restProps}
  bind:this={ref}
  data-slot="progress"
  class={cn("block h-2 w-full rounded-full", className)}
  max={upperBound}
  value={current}
></progress>

<style>
  progress {
    --_track: var(--muted, ButtonFace);
    --_fill: var(--primary, Highlight);
    appearance: none;
    border: 0 solid;
    overflow: hidden;
    background: var(--_track);
  }

  /* Blink/WebKit paints an opaque inner track unless explicitly reset. */
  progress::-webkit-progress-bar {
    background: transparent;
  }

  progress::-webkit-progress-value {
    background: var(--_fill);
    border-radius: 9999px;
    animation: var(--_animation, none);
  }

  progress::-moz-progress-bar {
    background: var(--_fill);
    border-radius: 9999px;
    animation: var(--_animation, none);
  }

  progress:indeterminate {
    /* Fix the native zero-width fill in Blink, even when motion is reduced. */
    --_animation: mutsuna-progress-segment 1s both paused;
  }

  /* Svelte does not rewrite animation names inside custom properties. */
  @keyframes -global-mutsuna-progress-segment {
    from, to {
      inline-size: 32%;
      margin-right: auto;
    }
    from { translate: var(--_start, 106.25%); }
    to { translate: var(--_end, 106.25%); }
  }

  @supports (container-type: inline-size) and (translate: 100cqi) {
    @media (prefers-reduced-motion: no-preference) {
      progress:indeterminate {
        container-type: inline-size;
        --_start: -100%;
        --_end: 100cqi;
        --_animation: mutsuna-progress-segment 1.5s linear infinite var(--_direction, normal);
      }

      progress:dir(rtl) {
        --_direction: reverse;
      }
    }
  }

  @media (forced-colors: active) {
    progress {
      --_track: ButtonFace;
      --_fill: Highlight;
      border: 1px solid ButtonText;
      forced-color-adjust: none;
    }
  }
</style>
