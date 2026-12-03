<script lang="ts" generics="T extends TaskItem">
import CalendarIcon from "@lucide/svelte/icons/calendar";
import UserRoundIcon from "@lucide/svelte/icons/user-round";
import { tick } from "svelte";
import * as Select from "../../select/index.js";
import type { TaskListProps, TaskItem } from "../../task/types.js";
import { Checkbox } from "../../checkbox/index.js";
import { completionChange, statusChange } from "./model.js";

let { item, columns = [], blocked, onItemChange, onItemOpen, itemContent, board = false }: {
  item: T;
  columns?: TaskListProps<T>["columns"];
  blocked: boolean;
  onItemChange?: TaskListProps<T>["onItemChange"];
  onItemOpen?: TaskListProps<T>["onItemOpen"];
  itemContent?: TaskListProps<T>["itemContent"];
  board?: boolean;
} = $props();
let showCompletion = $derived(!board && columns.length === 0);
let locked = $derived(blocked || Boolean(item.disabled) || !onItemChange);
let statusOpen = $state(false);
const statusId = $props.id();
let statusLabel = $derived(columns.find(column => column.id === item.status)?.label ?? (item.status || "未分類"));
function requestStatus(status: string) {
  const change = statusChange(item, status, columns, locked);
  if (!change) return;
  const notify = onItemChange;
  statusOpen = false;
  // Close the shared popup before an accepted status change moves this card
  // into a different column and destroys its current component instance.
  void tick().then(() => notify?.(change));
}
</script>

<div class="task-item" class:board class:with-check={showCompletion} class:with-status={columns.length > 0} data-completed={Boolean(item.completed)}>
  {#if showCompletion}
  <div class="task-check pt-1">
    <Checkbox disabled={locked} aria-label={`${item.title}の完了`}
      bind:checked={() => Boolean(item.completed), (completed) => {
        const change = completionChange(item, completed, locked);
        if (change) onItemChange?.(change);
      }} />
  </div>
  {/if}
  <div class="task-content min-w-0 space-y-1.5">
    {#if onItemOpen}
      <button type="button" class="task-title block max-w-full rounded-sm text-left text-sm leading-6 font-medium break-words outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        class:line-through={item.completed} onclick={(event) => onItemOpen?.(item, { trigger: event.currentTarget })}>{item.title}</button>
    {:else}
      <p class="task-title text-sm leading-6 font-medium break-words" class:line-through={item.completed}>{item.title}</p>
    {/if}
    {#if item.description}<p class="text-xs leading-5 text-muted-foreground break-words">{item.description}</p>{/if}
    {#if item.dueLabel || item.assignee}
      <div class="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs text-muted-foreground">
        {#if item.dueLabel}<span class="inline-flex min-w-0 items-center gap-1.5"><CalendarIcon class="size-3.5 shrink-0" aria-hidden="true" /><span class="sr-only">期限: </span><span class="min-w-0 break-words">{item.dueLabel}</span></span>{/if}
        {#if item.assignee}<span class="inline-flex min-w-0 items-center gap-1.5"><UserRoundIcon class="size-3.5 shrink-0" aria-hidden="true" /><span class="sr-only">担当: </span><span class="min-w-0 break-words">{item.assignee}</span></span>{/if}
      </div>
    {/if}
    {#if itemContent}<div class="pt-1">{@render itemContent(item)}</div>{/if}
  </div>
  {#if columns.length}
    <div class="task-status min-w-0 max-w-full self-start">
      <span id={`${statusId}-context`} hidden>{item.title}のステータス</span>
      <Select.Root type="single" bind:open={statusOpen} disabled={locked} bind:value={() => item.status, requestStatus}>
        <Select.Trigger size="sm" aria-labelledby={`${statusId}-value ${statusId}-context`}
          data-task-status={item.id} class="w-full min-w-0 gap-2 text-xs font-medium">
          <span id={`${statusId}-value`} class="min-w-0 truncate">{statusLabel}</span>
        </Select.Trigger>
        <Select.Content preventScroll={false}>
          {#if !columns.some(column => column.id === item.status)}
            <Select.Item value={item.status} label={statusLabel} disabled />
          {/if}
          {#each columns as column (column.id)}
            <Select.Item value={column.id} label={column.label} disabled={column.disabled} />
          {/each}
        </Select.Content>
      </Select.Root>
    </div>
  {/if}
</div>

<style>
.task-item { display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; gap: 0.75rem; container-type: inline-size; }
.task-item.with-check { grid-template-columns: 1rem minmax(0, 1fr); }
.task-status { grid-column: 1; width: fit-content; max-width: 100%; }
.task-item[data-completed="true"] .task-title { color: var(--muted-foreground); }
@container task-list (min-width: 34rem) {
  .task-item.with-status:not(.board) { grid-template-columns: minmax(0, 1fr) minmax(6rem, 9rem); gap: 1rem; }
  .task-item:not(.board) .task-status { grid-column: 2; width: 100%; }
}
.board .task-status { margin-top: 0.25rem; }
</style>
