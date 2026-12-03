<script lang="ts">
import { SortableList } from "@mutsuna/ui/sortable-list";
import { Input } from "@mutsuna/ui/input";
const initial = () => Array.from({ length: 9 }, (_, index) => ({ id: `touch-${index}`, name: `Item ${index}`, locked: index === 1 }));
let items = $state(initial());
let shown = $state(true);
let clicks = $state(0);
</script>

<section aria-label="Touch sortable items" class="grid gap-2">
  <button type="button" onclick={() => { items = initial(); }}>Reset touch items</button>
  <button type="button" onclick={() => { shown = !shown; }}>Toggle touch items</button>
  <div data-testid="touch-sortable-viewport" class="h-80 overflow-y-auto border">
    {#if shown}
      <SortableList bind:items dragArea="item" getKey={item => item.id} getLabel={item => item.name} isLocked={item => item.locked} animationDuration={0} class="grid gap-2" itemClass="grid min-h-24 gap-2 border p-3">
        {#snippet children(item, _index, controls)}
          <span data-testid={`touch-label-${item.id}`}>{item.name} {controls.locked ? "(fixed)" : ""}</span>
          <Input aria-label={`Touch name ${item.id}`} bind:value={item.name} />
          <button type="button" onclick={() => clicks++}>Touch action {item.id}</button>
        {/snippet}
      </SortableList>
    {/if}
  </div>
  <output aria-label="Touch action count">{clicks}</output>
</section>
