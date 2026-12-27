<script lang="ts" module>
export type CustomerAvatarProps = {
  readonly id: string;
  readonly name: string;
  readonly imageUrl?: string | null;
  /** The gradient seed is independent of the silhouette. Defaults to circle. */
  readonly shape?: "circle" | "rounded";
  readonly size?: "default" | "sm" | "lg";
  readonly class?: string;
};
</script>

<script lang="ts">
import { oklchToLinearRgb } from "../internal/oklch.js";
import { cn } from "../utils.js";
import Root from "./avatar.svelte";
import Fallback from "./avatar-fallback.svelte";
import Image from "./avatar-image.svelte";

let { id, name, imageUrl = null, shape = "circle", size = "default", class: className }: CustomerAvatarProps = $props();

function avatarGradientStyle(seed: string): string {
  const hash = hashString(seed);
  // Spread sequential IDs across hues before taking the remainder.
  const hue = (Math.imul(hash, 0x9e3779b1) >>> 16) % 360;
  // Mix a separate set of bits for the layout so adjacent IDs vary in direction.
  const layout = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b) >>> 0;
  const angle = (layout >>> 29) * 45;
  const arc = hueDistance(hash) * (layout & 1 ? -1 : 1);
  const start = 76 + ((hash >>> 4) % 7);
  const end = 62 + ((hash >>> 16) % 6);
  // Sample the hue path at intervals of at most 12 degrees.
  const segments = 2 * Math.ceil(Math.abs(arc) / 24);
  const points = Array.from({ length: segments + 1 }, (_, i) => {
    const l = (start + (end - start) * i / segments) / 100;
    const h = (hue + arc * i / segments + 360) % 360;
    return { l, h, c: avatarChroma(l, h), distance: 0 };
  });

  // Limit chroma changes in both directions, only lowering in-gamut samples.
  const maxChange = 0.001 * Math.abs(arc) / segments;
  for (let i = 1; i <= segments; i++) {
    points[i].c = Math.min(points[i].c, points[i - 1].c + maxChange);
  }
  for (let i = segments - 1; i >= 0; i--) {
    points[i].c = Math.min(points[i].c, points[i + 1].c + maxChange);
  }

  // Give longer steps in OKLab more space along the gradient.
  const radians = arc / segments * Math.PI / 180;
  for (let i = 1; i <= segments; i++) {
    const prev = points[i - 1];
    const point = points[i];
    // Rotate the a/b plane so the previous hue is zero.
    point.distance = prev.distance + Math.hypot(
      point.l - prev.l,
      point.c * Math.cos(radians) - prev.c,
      point.c * Math.sin(radians)
    );
  }
  const length = points[segments].distance;
  const stops = points.map(({ l, c, h, distance }) =>
    `oklch(${l.toFixed(4)} ${c.toFixed(4)} ${h.toFixed(2)}) ${(100 * distance / length).toFixed(2)}%`
  );
  return `--avatar-angle: ${angle}deg; --avatar-hue: ${hue}; --avatar-arc: ${arc}; --avatar-stops: ${stops.join(", ")};`;
}

// Weight the four hue ranges 20/35/30/15 without depending on list order.
function hueDistance(hash: number): number {
  const mixed = Math.imul(hash ^ (hash >>> 16), 0x9e3779b1) >>> 0;
  const bucket = mixed % 100;
  const offset = mixed >>> 16;
  if (bucket < 20) return 30 + offset % 30;
  if (bucket < 55) return 60 + offset % 60;
  if (bucket < 85) return 120 + offset % 40;
  return 160 + offset % 21;
}

function avatarChroma(lightness: number, hue: number): number {
  let low = 0;
  let high = 0.4;
  for (let i = 0; i < 10; i++) {
    const mid = (low + high) / 2;
    const { r, g, b } = oklchToLinearRgb(lightness, mid, hue);
    if (Math.min(r, g, b) >= 0 && Math.max(r, g, b) <= 1) low = mid;
    else high = mid;
  }
  // Leave headroom for the interpolated colors between samples.
  return low * 0.92;
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
</script>

<Root {size} class={cn(shape === "rounded" && "rounded-md after:rounded-md", className)} role="img" aria-label={name}>
  {#if imageUrl !== null}
    <Image src={imageUrl} alt={name} class={shape === "rounded" ? "rounded-md" : undefined} />
  {/if}
  <Fallback class={cn("mutsuna-avatar-gradient", shape === "rounded" && "rounded-md")} style={avatarGradientStyle(id)} aria-hidden="true" />
</Root>

<style>
  :global(.mutsuna-avatar-gradient) {
    --middle-hue: calc(var(--avatar-hue) + var(--avatar-arc) / 2);
    --end-hue: calc(var(--avatar-hue) + var(--avatar-arc));
    background-image: linear-gradient(var(--avatar-angle),
      hsl(var(--avatar-hue) 65% 62%),
      hsl(var(--middle-hue) 65% 52%),
      hsl(var(--end-hue) 65% 42%));
  }

  @supports (background-image: linear-gradient(135deg in oklch, red, blue)) {
    :global(.mutsuna-avatar-gradient) {
      background-image: linear-gradient(var(--avatar-angle) in oklch, var(--avatar-stops));
    }
  }
</style>
