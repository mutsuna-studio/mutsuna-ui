<script lang="ts">
import { motionPresets } from "@mutsuna/ui/motion";
import { SortableList } from "@mutsuna/ui/sortable-list";
import * as Dialog from "@mutsuna/ui/dialog";
let items = $state([{ id: "motion-a" }, { id: "motion-fixed", locked: true }, { id: "motion-b" }, { id: "motion-c" }]);
let open = $state(false);
let expanded = $state(false);
</script>

<section aria-label="Motion verification" style="--motion-duration-reorder: 900ms" class="grid gap-3">
  <output aria-label="Motion default">{motionPresets.content.duration}</output>
  <SortableList bind:items getKey={item => item.id} isLocked={item => Boolean(item.locked)} class="grid gap-2" itemClass="flex min-h-12 items-center gap-2 border p-2">
    {#snippet children(item, _index, controls)}
      <span>{item.id}</span>
      <button type="button" onclick={controls.moveUp} disabled={!controls.canMoveUp}>up {item.id}</button>
      <button type="button" onclick={controls.moveDown} disabled={!controls.canMoveDown}>down {item.id}</button>
    {/snippet}
  </SortableList>
  <Dialog.Root bind:open>
    <Dialog.Trigger>Open motion dialog</Dialog.Trigger>
    <Dialog.Content style="--motion-duration-content: 900ms">
      <Dialog.Header><Dialog.Title>Motion height</Dialog.Title></Dialog.Header>
      <Dialog.Body>
        <button type="button" onclick={() => { expanded = !expanded; }}>Toggle motion content</button>
        {#if expanded}<div data-testid="motion-extra" class="h-40">More content</div>{/if}
      </Dialog.Body>
      <Dialog.Footer><Dialog.Close>Close motion dialog</Dialog.Close></Dialog.Footer>
    </Dialog.Content>
  </Dialog.Root>
</section>
