<script lang="ts">
import { SortableList } from "@mutsuna/ui/sortable-list";
import { Input } from "@mutsuna/ui/input";
import { Button } from "@mutsuna/ui/button";
import GripVerticalIcon from "@lucide/svelte/icons/grip-vertical";
let items = $state([
  { id: "a", label: "メールで案内する", enabled: true, locked: false },
  { id: "fixed", label: "必須の確認事項", enabled: true, locked: true },
  { id: "b", label: "電話で案内する", enabled: false, locked: false },
]);
let clicks = $state(0);
</script>

<section aria-label="入力と並べ替え" class="grid max-w-xl gap-4">
  <p class="text-sm text-muted-foreground">カードの余白や見出しから移動できます。スマホは長押しで移動、すぐに指を動かすとスクロールします。入力欄・チェック・ボタンはそのまま操作できます。</p>
  <SortableList bind:items dragArea="item" getKey={item => item.id} getLabel={item => item.label} isLocked={item => item.locked} class="grid gap-3" itemClass="grid gap-3 rounded-xl border bg-card p-4">
    {#snippet children(item, _index, controls)}
      <div class="flex items-center gap-3">
        <span aria-hidden="true" class="p-1 text-muted-foreground" class:opacity-40={controls.locked}><GripVerticalIcon class="size-4" /></span>
        <span class="font-medium" data-testid={`card-label-${item.id}`}>{item.label}</span>
        <span class="ml-auto text-sm text-muted-foreground">{controls.locked ? "固定" : "移動可"}</span>
      </div>
      <Input aria-label={`${item.id}の名前`} bind:value={item.label} />
      <div class="flex flex-wrap items-center gap-3">
        <label class="flex items-center gap-2"><input type="checkbox" bind:checked={item.enabled} aria-label={`${item.id}を有効にする`} />有効</label>
        <Button size="sm" variant="outline" onclick={() => clicks++} aria-label={`${item.id}の操作`}>操作する</Button>
        <Button size="sm" variant="ghost" onclick={controls.moveUp} disabled={!controls.canMoveUp} aria-label={`${item.id}を上へ`}>上へ</Button>
        <Button size="sm" variant="ghost" onclick={controls.moveDown} disabled={!controls.canMoveDown} aria-label={`${item.id}を下へ`}>下へ</Button>
      </div>
      <p data-sortable-no-drag class="text-sm text-muted-foreground">選択・コピーする説明文です。</p>
    {/snippet}
  </SortableList>
  <output aria-live="polite">操作回数: {clicks}</output>
</section>
