<script lang="ts">
import CircleAlertIcon from "@lucide/svelte/icons/circle-alert";
import LoaderCircleIcon from "@lucide/svelte/icons/loader-circle";
import { Button } from "../../button/index.js";
let { loading, error, onRetry, disabled }: { loading: boolean; error?: string; onRetry?: () => void; disabled: boolean } = $props();
</script>
{#if error}
  <div role="alert" class="m-3 flex flex-wrap items-center gap-3 rounded-lg border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
    <CircleAlertIcon class="size-4 shrink-0" aria-hidden="true" /><span class="min-w-0 flex-1 break-words">{error}</span>
    {#if onRetry}<Button variant="outline" size="sm" disabled={disabled || loading} onclick={onRetry}>再試行</Button>{/if}
  </div>
{:else if loading}
  <p role="status" class="flex items-center gap-2.5 px-4 py-5 text-sm text-muted-foreground"><LoaderCircleIcon class="size-4 motion-safe:animate-spin" aria-hidden="true" />読み込み中…</p>
{/if}
