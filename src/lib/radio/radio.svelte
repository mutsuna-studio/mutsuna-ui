<script module lang="ts">
import type { HTMLInputAttributes } from "svelte/elements";
import type { WithElementRef } from "../utils.js";

export type RadioProps = WithElementRef<Omit<HTMLInputAttributes,
  "type" | "value" | "checked" | "defaultChecked" | "defaultchecked" | "children" | "readonly">, HTMLInputElement> & {
  value: string;
  group?: string;
  label?: string;
};
</script>

<script lang="ts">
import { untrack } from "svelte";
import { useRadioGroup, onFormReset } from "../internal/radio/context.js";
import { cn } from "../utils.js";

const uid = $props.id();
let {
  id = uid, label, ref = $bindable(null), group = $bindable(), value, name, form, disabled, required,
  class: className, onchange, ...rest
}: RadioProps = $props();
const context = useRadioGroup();
const initial = untrack(() => context ? context.value : group);

let selected = $derived((context ? context.value : group) === value);
$effect(() => {
  if (!context) return onFormReset(ref?.form, () => group = initial);
});
</script>

{#snippet control()}
  <input {id} bind:this={ref} type="radio" data-slot="radio-group-item"
    name={context?.name ?? name} form={context ? context.form : form} {value}
    disabled={context?.disabled || disabled} required={context?.required || required}
    defaultChecked={initial === value} checked={selected} data-checked={selected ? "" : undefined}
    onchange={event => {
      if (event.currentTarget.checked) {
        if (context) context.select(value);
        else group = value;
      }
      onchange?.(event);
    }}
    class={cn("peer size-4 shrink-0 cursor-pointer rounded-full border border-input accent-primary checked:border-primary focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive", className)}
    {...rest} />
{/snippet}

{#if label !== undefined}
  <label for={id} data-slot="radio-label">
    {@render control()}
    <span>{label}</span>
  </label>
{:else}
  {@render control()}
{/if}

<style>
  label, :global(label:not([class])):has(> input) {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    width: fit-content;
    min-height: 2rem;
    padding-inline: 0.25rem;
    margin-inline: -0.25rem;
    border-radius: var(--radius-md, 0.375rem);
    cursor: pointer;
  }
  label:has(> input:disabled), :global(label:not([class])):has(> input:disabled) {
    cursor: not-allowed;
    color: var(--muted-foreground);
  }
  @media (pointer: coarse) {
    label, :global(label:not([class])):has(> input) {
      min-height: 2.75rem;
      min-width: 2.75rem;
    }
  }
  @supports selector(label:has(input:focus-visible)) {
    :global(label):has(> input:focus-visible) {
      outline: 2px solid var(--ring, currentColor);
      outline-offset: 1px;
    }
    :global(label) > input:focus-visible {
      outline: none;
    }
  }
  @media (forced-colors: none) {
    input {
      appearance: none;
      display: inline-grid;
      place-content: center;
    }
    input::before {
      content: "";
      width: 0.5rem;
      height: 0.5rem;
      border-radius: 50%;
      background: var(--primary);
      transform: scale(0);
    }
    input:checked::before { transform: scale(1); }
    @media (prefers-reduced-motion: no-preference) {
      input::before {
        transition: transform var(--motion-duration-quick, 120ms) var(--motion-easing-standard, ease);
      }
    }
  }
</style>
