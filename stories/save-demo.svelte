<script lang="ts">
import { SaveBar, SaveStatus, UnsavedChangesDialog } from "@mutsuna/ui/save-actions";
import { Input } from "@mutsuna/ui/input";

let { failFirst = false }: { failFirst?: boolean } = $props();
let saved = $state("週次レポート");
let draft = $state("月次レポート");
let confirming = $state(false);
let saving = $state(false);
let failed = $state(false);
let attempted = $state(false);
let input = $state<HTMLInputElement | null>(null);

async function save(event: SubmitEvent) {
  event.preventDefault();
  if (saving || draft === saved) return;
  saving = true;
  const value = draft;
  await new Promise(resolve => setTimeout(resolve, 700));
  failed = failFirst && !attempted;
  if (!failed) saved = value;
  attempted = true;
  saving = false;
  input?.focus();
}
</script>

<form class="mx-auto grid w-full max-w-xl gap-4" onsubmit={save}>
  <label class="grid gap-2 text-sm font-medium">
    レポート名
    <Input bind:ref={input} bind:value={draft} required />
  </label>
  {#if saving || draft !== saved}
    <SaveBar state={saving ? "saving" : failed ? "error" : "dirty"}
      saveLabel={failed ? "再試行" : "保存"} ondiscard={() => confirming = true} />
  {:else}
    <SaveStatus class="justify-self-end" state="saved" />
  {/if}
</form>
<UnsavedChangesDialog bind:open={confirming} ondiscard={() => draft = saved} returnFocus={() => input} />
