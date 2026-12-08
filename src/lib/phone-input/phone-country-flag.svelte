<script lang="ts">
import * as flags from "country-flag-icons/string/3x2";
import type { PhoneCountry } from "./phone-number.js";

let { country, lazy = false }: { country: PhoneCountry; lazy?: boolean } = $props();

const svg = $derived(flags[country as keyof typeof flags]);
const src = $derived(svg ? "data:image/svg+xml," + encodeURIComponent(svg) : undefined);
let failedSrc = $state<string>();
let image = $state<HTMLImageElement | null>(null);

$effect(() => {
  // An SSR image blocked by CSP may already have failed before hydration.
  if (image?.getAttribute("src") === src && image?.complete && !image.naturalWidth) failedSrc = src;
});
</script>

{#if src && failedSrc !== src}
  <img bind:this={image} alt="" aria-hidden="true" {src} width="18" height="12" loading={lazy ? "lazy" : undefined}
    class="h-3 w-[18px] shrink-0 rounded-[2px] object-cover ring-1 ring-foreground/10"
    onerror={() => { failedSrc = src; }} />
{:else}
  <span aria-hidden="true" class="inline-flex h-3 w-[18px] shrink-0 items-center justify-center rounded-[2px] bg-muted text-[9px] leading-none font-medium text-muted-foreground">{country}</span>
{/if}
