<script module lang="ts">
import { expect, userEvent, within, waitFor, fireEvent } from "storybook/test";
import { defineMeta } from "@storybook/addon-svelte-csf";
import { SortableList } from "@mutsuna/ui/sortable-list";

const { Story } = defineMeta({
  title: "Patterns/Sortable List",
  component: SortableList,
  tags: ["autodocs"],
});
</script>

<script lang="ts">
import { Button } from "@mutsuna/ui/button";
import ChevronDownIcon from "@lucide/svelte/icons/chevron-down";
import ChevronUpIcon from "@lucide/svelte/icons/chevron-up";
import GripHorizontalIcon from "@lucide/svelte/icons/grip-horizontal";
import LockKeyholeIcon from "@lucide/svelte/icons/lock-keyhole";
import SortableListEditingExample from "./sortable-list-editing-example.svelte";

type DemoItem = { id: string; label: string; locked?: boolean };

let testItems = $state([{ id: "a" }, { id: "fixed", locked: true }, { id: "b" }, { id: "c" }]);

let items = $state<DemoItem[]>([
  { id: "general", label: "一般的なお問い合わせ" },
  { id: "reservation", label: "予約について" },
  { id: "service", label: "サービスについて" },
  { id: "other", label: "その他", locked: true },
]);
</script>

<Story name="Default" asChild>
  <div class="max-w-xl rounded-xl border p-4">
    <p class="mb-3 text-xs text-muted-foreground">ドラッグ・長押し・上下ボタンで移動</p>
    <SortableList
      bind:items
      dragArea="item"
      getKey={(item) => item.id}
      getLabel={(item) => item.label}
      isLocked={(item) => item.locked === true}
      class="grid gap-3"
      itemClass="grid min-h-20 grid-cols-[1.75rem_minmax(0,1fr)] items-center gap-2 rounded-lg border px-3 py-2"
    >
      {#snippet children(item, _index, controls)}
        <div class="flex w-7 flex-col items-center text-muted-foreground">
          {#if controls.locked}
            <LockKeyholeIcon aria-hidden="true" class="size-3.5" />
          {:else}
            <Button variant="ghost" size="icon-sm" class="size-6" icon={ChevronUpIcon} aria-label={`${item.label}を上へ移動`} title="上へ移動" onclick={controls.moveUp} disabled={!controls.canMoveUp} />
            <span aria-hidden="true" class="flex h-3 items-center"><GripHorizontalIcon class="size-3" /></span>
            <Button variant="ghost" size="icon-sm" class="size-6" icon={ChevronDownIcon} aria-label={`${item.label}を下へ移動`} title="下へ移動" onclick={controls.moveDown} disabled={!controls.canMoveDown} />
          {/if}
        </div>
        <div class="flex min-w-0 items-center gap-2">
          <span class="truncate font-medium">{item.label}</span>
          {#if controls.locked}<span class="ml-auto shrink-0 text-xs text-muted-foreground">固定</span>{/if}
        </div>
      {/snippet}
    </SortableList>
  </div>
</Story>

<Story name="Editing" asChild>
  <SortableListEditingExample />
</Story>

<Story name="Locked Item Keyboard Test" tags={["!dev", "!autodocs"]} asChild play={async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const order = () => Array.from(canvasElement.querySelectorAll("[data-sortable-key]")).map(element => element.getAttribute("data-sortable-key"));
  canvas.getByRole("button", { name: "a down" }).focus();
  await userEvent.keyboard("{Enter}");
  await expect(order()).toEqual(["b", "fixed", "a", "c"]);
  await waitFor(() => expect(canvas.getByRole("button", { name: "a down" })).toHaveFocus());
  await userEvent.click(canvas.getByRole("button", { name: "a up" }));
  await expect(order()).toEqual(["a", "fixed", "b", "c"]);
  await expect(canvas.getByRole("button", { name: "fixed down" })).toBeDisabled();
  const transfer = new DataTransfer();
  const source = canvas.getByRole("button", { name: "drag a" });
  const target = canvasElement.querySelector<HTMLElement>('[data-sortable-key="c"]')!;
  await fireEvent.dragStart(source, { dataTransfer: transfer, clientY: source.getBoundingClientRect().top });
  await fireEvent.dragOver(target, { dataTransfer: transfer, clientY: target.getBoundingClientRect().bottom - 1 });
  await waitFor(() => expect(order()).toEqual(["b", "fixed", "c", "a"]));
  await fireEvent.drop(target, { dataTransfer: transfer });
  await waitFor(() => expect(document.querySelector('[data-slot="sortable-list-drag-preview"]')).toBeNull());
  await expect(document.querySelector('[data-slot="sortable-list-drag-image-placeholder"]')).toBeNull();
  // A cancelled native drag cleans up its queued preview frame as well.
  await fireEvent.dragStart(source, { dataTransfer: transfer, clientY: source.getBoundingClientRect().top });
  await fireEvent.dragOver(window, { dataTransfer: transfer, clientY: source.getBoundingClientRect().top + 20 });
  await fireEvent.dragEnd(source, { dataTransfer: transfer });
  await new Promise(requestAnimationFrame);
  await expect(document.querySelector('[data-slot="sortable-list-drag-preview"]')).toBeNull();
  await expect(document.querySelector('[data-slot="sortable-list-drag-image-placeholder"]')).toBeNull();
  await expect(order()).toEqual(["b", "fixed", "c", "a"]);
}}>
  <SortableList animationDuration={0} bind:items={testItems} getKey={item => item.id} isLocked={item => Boolean(item.locked)}>
    {#snippet children(item, _index, controls)}
      <button type="button" {...controls.dragHandleProps} disabled={controls.locked}>drag {item.id}</button>
      <button type="button" disabled={!controls.canMoveUp} onclick={controls.moveUp}>{item.id} up</button>
      <button type="button" disabled={!controls.canMoveDown} onclick={controls.moveDown}>{item.id} down</button>
    {/snippet}
  </SortableList>
</Story>
