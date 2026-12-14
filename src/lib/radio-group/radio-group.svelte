<script module lang="ts">
import type { HTMLFieldsetAttributes } from "svelte/elements";
import type { WithElementRef } from "../utils.js";

export type RadioGroupProps = WithElementRef<HTMLFieldsetAttributes, HTMLFieldSetElement> & {
  value?: string;
  onValueChange?: (value: string) => void;
  required?: boolean;
  orientation?: "vertical" | "horizontal";
};
</script>

<script lang="ts">
import { untrack } from "svelte";
import { provideRadioGroup, onFormReset } from "../internal/radio/context.js";
import { cn } from "../utils.js";

const uid = $props.id();
let {
  ref = $bindable(null), value = $bindable(), onValueChange, name, form,
  required = false, disabled = false, orientation = "vertical",
  class: className, children, ...rest
}: RadioGroupProps = $props();
const initial = untrack(() => value);

provideRadioGroup({
  get name() { return name || uid; },
  get form() { return form ?? undefined; },
  get required() { return required; },
  get disabled() { return !!disabled; },
  get value() { return value; },
  select(next) {
    if (next === value) return;
    value = next;
    onValueChange?.(next);
  },
});

$effect(() => onFormReset(ref?.form, () => value = initial));
</script>

<fieldset bind:this={ref} {form} {disabled} data-slot="radio-group" data-orientation={orientation}
  class={cn("min-w-0", orientation === "horizontal" ? "flex flex-wrap items-center gap-x-6" : "grid", className)}
  {...rest}>
  {@render children?.()}
</fieldset>
