<script lang="ts">
import { SortableList } from "@mutsuna/ui/sortable-list";
let { dragArea = "item" }: { dragArea?: "handle" | "item" } = $props();
let items = $state([{ id: "a", name: "Alpha name" }, { id: "fixed", name: "Fixed name", locked: true }, { id: "b", name: "Beta name" }]);
let clicks = $state(0);
</script>

<section aria-label="Editable sortable items">
  <SortableList bind:items {dragArea} getKey={item => item.id} getLabel={item => item.name} isLocked={item => Boolean(item.locked)} animationDuration={0} class="grid gap-3" itemClass="grid grid-cols-3 gap-2 rounded-lg border p-3">
    {#snippet children(item, _index, controls)}
      <span data-testid={`item-label-${item.id}`}>Card {item.id}</span>
      {#if dragArea === "handle"}
        <button type="button" {...controls.dragHandleProps} disabled={controls.locked}>handle {item.id}</button>
      {:else}
        <span aria-hidden="true" data-testid={`item-grip-${item.id}`}>⠿</span>
      {/if}
      <label>Name <input aria-label={`name ${item.id}`} bind:value={item.name} /></label>
      <textarea aria-label={`notes ${item.id}`}>Notes for {item.id}</textarea>
      <label><input type="checkbox" aria-label={`enabled ${item.id}`} />Enabled</label>
      <select aria-label={`choice ${item.id}`}><option value="first">First</option><option value="second">Second</option></select>
      <button type="button" onclick={() => clicks++}>action {item.id}</button>
      <button type="button" disabled={!controls.canMoveDown} onclick={controls.moveDown}>down {item.id}</button>
      <a href="#sortable-probe-info">link {item.id}</a>
      <div contenteditable="true" role="textbox" aria-label={`editor ${item.id}`} tabindex="0" class="border p-2">Editable {item.id}</div>
      <div data-sortable-no-drag data-testid={`no-drag-${item.id}`}>Selectable description {item.id}</div>
      <div role="button" tabindex="0" onclick={() => clicks++} onkeydown={event => { if (event.key === "Enter") clicks++; }}>custom {item.id}</div>
    {/snippet}
  </SortableList>
  <output aria-label="Sortable action count">{clicks}</output>
  <p id="sortable-probe-info">Link destination</p>
</section>
