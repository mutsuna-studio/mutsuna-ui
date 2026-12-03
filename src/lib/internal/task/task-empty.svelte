<script lang="ts">
import ListChecksIcon from "@lucide/svelte/icons/list-checks";
let { label, compact = false }: { label: string; compact?: boolean } = $props();
</script>
<div class={compact ? "flex min-h-32 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border px-4 py-6 text-center" : "flex min-h-52 flex-col items-center justify-center gap-3 px-6 py-10 text-center"}>
  <span class="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground"><ListChecksIcon class="size-4" aria-hidden="true" /></span>
  <p class="text-xs leading-5 text-muted-foreground">{label}</p>
</div>
