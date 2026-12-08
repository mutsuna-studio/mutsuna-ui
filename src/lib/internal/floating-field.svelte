<script lang="ts">
import type { Snippet } from "svelte";
import { cn } from "../utils.js";
let { label, for: controlId, raised = false, compound = false, required = false, class: className, children }: {
  label: string; for: string; raised?: boolean; compound?: boolean; required?: boolean; class?: string; children: Snippet;
} = $props();
</script>
<div class={cn("floating-input", className)} class:raised class:compound>
  {@render children()}
  {#if !compound}
    <fieldset aria-hidden="true"><legend><span>{label}</span></legend></fieldset>
  {/if}
  <label for={controlId}>{label}{#if required}<span aria-hidden="true"> *</span>{/if}</label>
</div>
<style>

  .floating-input { --floating-outline: var(--color-input); position: relative; align-self: start; width: 100%; min-width: 0; interpolate-size: allow-keywords; }
  .floating-input :global([data-floating-control]) { border-color: transparent !important; background-clip: padding-box; box-shadow: none; }
  fieldset { position: absolute; inset: -0.5rem 0 0; margin: 0; padding: 0 calc(0.75rem - 0.25rem - 1px); border: 1px solid var(--floating-outline); border-radius: var(--radius-lg); pointer-events: none; min-width: 0; }
  legend { width: 0; max-width: 100%; height: 1rem; overflow: hidden; padding: 0; font-size: 0.75rem; white-space: nowrap; transition: width var(--motion-duration-label, 280ms) var(--motion-easing-emphasized, cubic-bezier(0.16, 1, 0.3, 1)); }
  legend span { padding: 0 0.25rem; visibility: hidden; }
  label { position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%); max-width: calc(100% - 1.5rem); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--color-muted-foreground); font-size: 0.875rem; line-height: 1rem; cursor: text; transition: top var(--motion-duration-layout, 180ms) var(--motion-easing-standard, cubic-bezier(0.2, 0, 0, 1)), font-size var(--motion-duration-layout, 180ms) var(--motion-easing-standard, cubic-bezier(0.2, 0, 0, 1)), color var(--motion-duration-control, 150ms) ease; }
  .floating-input:not(.compound):has(:global(input:focus)) label,
  .floating-input:not(.compound):has(:global(input:not(:placeholder-shown))) label,
  .floating-input:not(.compound):has(:global(input:autofill)) label,
  .raised label { top: 0; font-size: 0.75rem; }
  .floating-input:has(:global(input:focus)) legend,
  .floating-input:has(:global(input:not(:placeholder-shown))) legend,
  .floating-input:has(:global(input:autofill)) legend,
  .raised legend { width: max-content; }
  .floating-input:has(:global(:focus-visible)),
  .floating-input:has(:global([data-floating-control][data-state="open"])) { --floating-outline: var(--color-ring); }
  .floating-input:has(:global([aria-invalid="true"])) { --floating-outline: var(--color-destructive); }
  .floating-input:has(:global(:focus)) label { color: var(--color-ring); }
  .floating-input:has(:global([aria-invalid="true"])) label { color: var(--color-destructive); }
  .floating-input:not(.compound):has(:global(:disabled)) label { opacity: 0.5; cursor: not-allowed; }
  .floating-input:not(.raised):not(.compound) :global(input:not(:focus)::placeholder) { color: transparent; }
  .compound label {
    left: auto;
    inset-inline-start: calc(var(--floating-label-offset, 0px) + 0.5rem);
    max-width: calc(100% - var(--floating-label-offset, 0px) - 1rem);
    z-index: 11;
    padding-inline: 0.25rem;
  }
  .compound.raised label,
  .compound:focus-within label,
  .compound:has(:global([data-slot="phone-input-control"]:not(:placeholder-shown))) label {
    inset-inline-start: 0.5rem;
    top: 0;
    max-width: calc(100% - 1rem);
    font-size: 0.75rem;
    background: var(--floating-label-background, var(--color-background));
  }
  .compound:not(.raised):not(:focus-within) :global([data-slot="phone-input-control"]::placeholder) { color: transparent; }
  @media (prefers-reduced-motion: reduce) { label, legend { transition: none; } }
</style>
