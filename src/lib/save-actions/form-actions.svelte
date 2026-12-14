<script lang="ts">
import { Button } from "@mutsuna/ui/button";
import { cn } from "../utils.js";
import SaveStatus from "./save-status.svelte";
import type { FormActionsProps } from "./types.js";

let {
  state = "idle", message, saveLabel = "保存", discardLabel = "変更を破棄",
  onsave, ondiscard, form, disabled = false, class: className,
}: FormActionsProps = $props();
let saving = $derived(state === "saving");
</script>

<div data-slot="form-actions" class={cn("flex flex-wrap items-center gap-3", className)}>
  <SaveStatus {state} {message} class={saving ? (message ? "[&>svg]:hidden" : "sr-only [&>svg]:hidden") : undefined} />
  <div class="ms-auto flex max-w-full flex-wrap justify-end gap-2">
    {#if ondiscard}
      <Button type="button" variant="ghost" disabled={saving} onclick={ondiscard}>{discardLabel}</Button>
    {/if}
    <Button type={onsave ? "button" : "submit"} {form} onclick={onsave}
      class="min-w-20" loading={saving} disabled={disabled || saving || state === "conflict"}>
      {saving ? "保存中" : saveLabel}
    </Button>
  </div>
</div>
