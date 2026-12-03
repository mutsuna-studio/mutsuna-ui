<script lang="ts" generics="T extends TaskItem">
import GripVerticalIcon from "@lucide/svelte/icons/grip-vertical";
import ArrowUpIcon from "@lucide/svelte/icons/arrow-up";
import ArrowDownIcon from "@lucide/svelte/icons/arrow-down";
import { flip } from "svelte/animate";
import { cubicOut } from "svelte/easing";
import { MediaQuery } from "svelte/reactivity";
import { onDestroy, tick } from "svelte";
import type { TaskItem, TaskBoardProps, TaskChange } from "./types.js";
import TaskEmpty from "../internal/task/task-empty.svelte";
import TaskItemView from "../internal/task/task-item.svelte";
import TaskState from "../internal/task/task-state.svelte";
import { groupTasks, statusChange, moveChange } from "../internal/task/model.js";
import { createDragPreview, isDragControl } from "../internal/drag/session.js";
import { Button } from "../button/index.js";
import * as DropdownMenu from "../dropdown-menu/index.js";
import { cn } from "../utils.js";
let { items, columns, onItemChange, onItemOpen, itemContent, disabled = false, readonly = false,
  loading = false, error, onRetry, draggable = true, emptyLabel = "タスクはありません",
  unassignedLabel = "未分類", ariaLabel = "タスクボード", class: className }: TaskBoardProps<T> = $props();
let blocked = $derived(disabled || readonly || loading || Boolean(error) || !onItemChange);
let grouped = $derived(groupTasks(items, columns));
let visibleColumns = $derived([
  ...columns.map(column => ({ ...column, items: grouped.groups.get(column.id) ?? [], fallback: false })),
  ...(grouped.unassigned.length ? [{ id: "", label: unassignedLabel, items: grouped.unassigned, disabled: true, fallback: true }] : []),
]);
type Position = { status: string; beforeId: string | null };
type Entry = { key: string; item: T | null };
let draggedId = $state<string | null>(null);
let liftedId = $state<string | null>(null);
let liftFrame: number | null = null;
let settleFrame: number | null = null;
let settlingId = $state<string | null>(null);
let returnFocusId: string | null = null;
let destroyed = false;
let origin = $state<Position | null>(null);
let destination = $state<Position | null>(null);
let dragHeight = $state(0);
let announcement = $state("");
let root: HTMLElement;
let startedOnControl = false;
const reducedMotion = new MediaQuery("(prefers-reduced-motion: reduce)", true);
const dragPreview = createDragPreview({ slot: "task-board", lockHeight: true });
onDestroy(() => {
  destroyed = true;
  endDrag();
  if (settleFrame !== null) root?.ownerDocument.defaultView?.cancelAnimationFrame(settleFrame);
});
function endDrag() {
  if (draggedId !== null && !destroyed) {
    if (settleFrame !== null) root.ownerDocument.defaultView?.cancelAnimationFrame(settleFrame);
    settlingId = draggedId;
    // The released card lands in the open slot; only its neighbours need FLIP.
    void tick().then(() => {
      if (destroyed) return;
      const view = root.ownerDocument.defaultView!;
      settleFrame = view.requestAnimationFrame(() => {
        settleFrame = view.requestAnimationFrame(() => { settlingId = null; settleFrame = null; });
      });
    });
  }
  if (liftFrame !== null) root?.ownerDocument.defaultView?.cancelAnimationFrame(liftFrame);
  liftFrame = null;
  draggedId = liftedId = null;
  origin = destination = null;
  dragPreview.clear();
}
function nextId(item: T) {
  const siblings = items.filter(candidate => candidate.status === item.status);
  return siblings[siblings.findIndex(candidate => candidate.id === item.id) + 1]?.id ?? null;
}
function entriesFor(columnItems: readonly T[], status: string, fallback: boolean): Entry[] {
  const entries: Entry[] = columnItems.map(item => ({ key: `item:${item.id}`, item }));
  const position = destination ?? origin;
  if (liftedId !== null && position?.status === status && !fallback) {
    const index = position.beforeId === null ? entries.length : entries.findIndex(entry => entry.item?.id === position.beforeId);
    entries.splice(index < 0 ? entries.length : index, 0, { key: "insertion-gap", item: null });
  }
  return entries;
}
function canReceiveDrop(status: string) {
  const item = items.find(item => item.id === draggedId);
  return Boolean(draggable && item && !blocked && !item.disabled &&
    (item.status === status || statusChange(item, status, columns, blocked)));
}
function hoverColumn(event: DragEvent, status: string) {
  if (!canReceiveDrop(status)) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  const list = (event.currentTarget as HTMLElement).querySelector<HTMLElement>("[data-task-items]");
  if (!list) return;
  const top = list.getBoundingClientRect().top;
  const gap = list.querySelector<HTMLElement>("[data-task-gap]");
  // Use layout coordinates, not animated transforms. Keep the current slot while
  // the pointer is inside its gap so expanding space cannot oscillate the target.
  if (destination?.status === status && gap && event.clientY >= top + gap.offsetTop && event.clientY <= top + gap.offsetTop + gap.offsetHeight) return;
  const before = Array.from(list.querySelectorAll<HTMLElement>("[data-task-id]"))
    .filter(element => element.dataset.taskId !== draggedId)
    .find(element => event.clientY < top + element.offsetTop + element.offsetHeight / 2);
  const beforeId = before?.dataset.taskId ?? null;
  if (destination?.status !== status || destination.beforeId !== beforeId) destination = { status, beforeId };
}
async function changeItem(change: TaskChange<T>) {
  const restore = change.kind === "status";
  onItemChange?.(change);
  await tick();
  if (change.kind !== "complete") {
    const applied = items.find(item => item.id === change.item.id && item.status === change.status);
    if (applied && (change.kind !== "move" || nextId(applied) === change.beforeId)) {
      const label = columns.find(column => column.id === change.status)?.label ?? change.status;
      const index = items.filter(item => item.status === change.status).findIndex(item => item.id === change.item.id);
      announcement = `${change.item.title}: ${label}の${index + 1}番目へ移動しました`;
      if (restore) Array.from(root.querySelectorAll<HTMLButtonElement>("[data-task-status]")).find(element => element.dataset.taskStatus === change.item.id)?.focus();
    }
  }
}
function keyboardMove(item: T, offset: -1 | 1) {
  const siblings = items.filter(candidate => candidate.status === item.status);
  const index = siblings.findIndex(candidate => candidate.id === item.id);
  if (index + offset < 0 || index + offset >= siblings.length) return;
  const beforeId = offset < 0 ? siblings[index - 1].id : siblings[index + 2]?.id ?? null;
  const change = moveChange(item, item.status, beforeId, items, columns, blocked);
  if (change) { returnFocusId = item.id; void changeItem(change); }
}
async function restoreMoveFocus(event: Event, id: string) {
  if (returnFocusId !== id) return;
  returnFocusId = null;
  event.preventDefault();
  await tick();
  Array.from(root.querySelectorAll<HTMLButtonElement>("[data-task-move]")).find(element => element.dataset.taskMove === id)?.focus();
}
</script>

<svelte:window ondragover={(event) => dragPreview.move(event)} ondrop={endDrag} ondragend={endDrag} onblur={endDrag} />

<section onpointerdowncapture={(event) => { startedOnControl = isDragControl(event.target); }} bind:this={root} aria-label={ariaLabel} aria-busy={loading} data-slot="task-board" class={cn("text-foreground", className)}>
  <TaskState {loading} {error} {onRetry} {disabled} />
  <p class="sr-only" aria-live="polite" aria-atomic="true">{announcement}</p>
  <div class="flex items-stretch gap-4 overflow-x-auto pb-3">
    {#each visibleColumns as column (`${column.fallback ? 'fallback' : 'column'}:${column.id}`)}
      <section role="group" aria-label={column.label} data-task-column={column.fallback ? undefined : column.id}
        class="w-76 min-w-64 flex-1 shrink-0 rounded-xl border border-border/70 bg-muted/35 p-3 transition-colors"
        class:drop-target={destination?.status === column.id && !column.fallback}
        ondragover={(event) => { if (!column.fallback) hoverColumn(event, column.id); }}
        ondragleave={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect();
          if (destination?.status === column.id && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) destination = null;
        }}
        ondrop={(event) => {
          event.preventDefault();
          const item = items.find(item => item.id === draggedId);
          const beforeId = destination?.status === column.id ? destination.beforeId : null;
          const change = item && !column.fallback && canReceiveDrop(column.id) ? moveChange(item, column.id, beforeId, items, columns, blocked) : null;
          endDrag();
          if (change) void changeItem(change);
        }}>
        <h3 class="flex min-h-10 items-center gap-2.5 px-1 pb-3 text-xs font-semibold"><span class="size-2 shrink-0 rounded-full bg-foreground/30" aria-hidden="true"></span><span class="min-w-0 break-words">{column.label}</span><span class="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md bg-background px-1.5 text-[11px] font-medium text-muted-foreground tabular-nums">{column.items.length}</span></h3>
        <ul data-task-items class:drop-layout={liftedId !== null} class="relative flex min-h-12 flex-col gap-2.5">
          {#each entriesFor(column.items, column.id, column.fallback) as entry (entry.key)}
            {@const item = entry.item}
            <li animate:flip={{ duration: reducedMotion.current || !item || item.id === liftedId || item.id === settlingId ? 0 : 180, easing: cubicOut }}
              data-task-id={item?.id} data-task-gap={!item ? "" : undefined} aria-hidden={!item || item.id === liftedId ? true : undefined}
              class={item ? "relative rounded-lg border bg-background p-4 shadow-xs transition-[border-color,box-shadow] hover:border-foreground/20 hover:shadow-sm" : "insertion-gap pointer-events-none flex shrink-0 items-center justify-center rounded-lg border border-dashed border-primary/40 bg-primary/5 text-xs text-muted-foreground"}
              class:dragging={item?.id === liftedId}
              class:draggable-card={item && draggable && !column.fallback && !blocked && !item.disabled}
              style:height={!item ? `${dragHeight}px` : undefined}
              draggable={Boolean(item && draggable && !column.fallback && !blocked && !item.disabled)}
              ondragstart={(event) => {
                if (!item || !event.dataTransfer || !draggable || column.fallback || blocked || item.disabled || startedOnControl || isDragControl(event.target)) { event.preventDefault(); return; }
                dragHeight = event.currentTarget.getBoundingClientRect().height;
                event.dataTransfer.setData("text/plain", item.id);
                event.dataTransfer.effectAllowed = "move";
                if (dragPreview.start(event.currentTarget, event)) {
                  origin = { status: item.status, beforeId: nextId(item) };
                  destination = null;
                  draggedId = item.id;
                  // Let the browser capture the native drag source before changing its layout.
                  liftFrame = event.currentTarget.ownerDocument.defaultView!.requestAnimationFrame(() => {
                    liftFrame = null;
                    liftedId = draggedId;
                  });
                }
              }} ondragend={endDrag}>
              {#if item}
                {#if !column.fallback}
                  <div class="absolute top-3 right-2">
                    <DropdownMenu.Root>
                      <DropdownMenu.Trigger disabled={blocked || item.disabled}>
                        {#snippet child({ props })}<Button {...props} data-task-move={item.id} aria-label={`${item.title}の並び順`} title="並び順を変更" variant="ghost" size="icon-sm"><GripVerticalIcon class="size-4 text-muted-foreground/60" aria-hidden="true" /></Button>{/snippet}
                      </DropdownMenu.Trigger>
                      <DropdownMenu.Content preventScroll={false} class="w-40" align="end" onCloseAutoFocus={(event) => restoreMoveFocus(event, item.id)}>
                        <DropdownMenu.Item disabled={blocked || item.disabled || column.items[0]?.id === item.id} onSelect={() => keyboardMove(item, -1)}><ArrowUpIcon aria-hidden="true" />上へ移動</DropdownMenu.Item>
                        <DropdownMenu.Item disabled={blocked || item.disabled || column.items.at(-1)?.id === item.id} onSelect={() => keyboardMove(item, 1)}><ArrowDownIcon aria-hidden="true" />下へ移動</DropdownMenu.Item>
                      </DropdownMenu.Content>
                    </DropdownMenu.Root>
                  </div>
                {/if}
                <div class={!column.fallback ? "pr-5" : ""}><TaskItemView {item} {columns} {blocked} onItemChange={changeItem} onItemOpen={disabled ? undefined : onItemOpen} {itemContent} board /></div>
              {:else}
                <span>ここに配置</span>
              {/if}
            </li>
          {/each}
        </ul>
        {#if !column.items.length && destination?.status !== column.id && !loading && !error}<TaskEmpty label={emptyLabel} compact />{/if}
      </section>
    {/each}
  </div>
  {#if !columns.length && !items.length && !loading && !error}<TaskEmpty label={emptyLabel} />{/if}
</section>

<style>
.drop-target { border-color: var(--ring); background: color-mix(in oklab, var(--primary) 6%, var(--background)); }
.dragging { position: absolute; inset-inline: 0; top: 0; opacity: 0; pointer-events: none; }
.drop-layout > li { pointer-events: none; }
.draggable-card { cursor: grab; }
.draggable-card:active { cursor: grabbing; }
.insertion-gap { animation: reveal-gap 150ms ease-out; }
@keyframes reveal-gap { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .insertion-gap { animation: none; } }
</style>
