<script lang="ts">
import SaveCheck from "@lucide/svelte/icons/save-check";
import Loader from "@lucide/svelte/icons/loader-circle";
import AlertCircle from "@lucide/svelte/icons/circle-alert";
import AlertTriangle from "@lucide/svelte/icons/triangle-alert";
import { cn } from "../utils.js";
import type { SaveState, SaveStatusProps } from "./types.js";

let { state, message, class: className }: SaveStatusProps = $props();
const labels: Record<SaveState, string> = {
  idle: "",
  dirty: "未保存",
  saving: "保存中…",
  saved: "保存済み",
  error: "保存できませんでした",
  conflict: "変更が競合しています。最新版を確認してください",
};
let compact = $derived(state === "saved" && !message);
</script>

<span title={compact ? labels.saved : undefined} data-slot="save-status" data-state={state} role="status" aria-atomic="true"
  class={cn("inline-flex min-w-0 items-center gap-1.5 text-sm [overflow-wrap:anywhere]",
    state === "error" || state === "conflict" ? "text-destructive" : "text-muted-foreground",
    state === "idle" && !message && "sr-only", className)}>
  {#if state === "saved"}
    <SaveCheck class="size-5 shrink-0" aria-hidden="true" />
  {:else if state === "saving"}
    <Loader class="size-4 shrink-0 motion-safe:animate-spin" aria-hidden="true" />
  {:else if state === "dirty"}
    <span class="size-2 shrink-0 rounded-full bg-primary" aria-hidden="true"></span>
  {:else if state === "error"}
    <AlertCircle class="size-4 shrink-0" aria-hidden="true" />
  {:else if state === "conflict"}
    <AlertTriangle class="size-4 shrink-0" aria-hidden="true" />
  {/if}
  <span class:sr-only={compact}>{message || labels[state]}</span>
</span>
