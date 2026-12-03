<script lang="ts" generics="T extends TaskItem">
import type { TaskItem, TaskListProps } from "./types.js";
import TaskItemView from "../internal/task/task-item.svelte";
import TaskEmpty from "../internal/task/task-empty.svelte";
import TaskState from "../internal/task/task-state.svelte";
import { cn } from "../utils.js";
let { items, columns = [], onItemChange, onItemOpen, itemContent, disabled = false, readonly = false,
  loading = false, error, onRetry, emptyLabel = "タスクはありません", ariaLabel = "タスク一覧", class: className }: TaskListProps<T> = $props();
let blocked = $derived(disabled || readonly || loading || Boolean(error));
</script>

<section aria-label={ariaLabel} aria-busy={loading} data-slot="task-list" class={cn("@container/task-list rounded-xl border bg-background text-foreground", className)}>
  <TaskState {loading} {error} {onRetry} {disabled} />
  {#if items.length}
    <ul class="divide-y divide-border">
      {#each items as item (item.id)}
        <li class="px-4 py-4 transition-colors hover:bg-muted/30 first:rounded-t-xl last:rounded-b-xl sm:px-5" data-task-id={item.id}>
          <TaskItemView {item} {columns} {blocked} {onItemChange} onItemOpen={disabled ? undefined : onItemOpen} {itemContent} />
        </li>
      {/each}
    </ul>
  {:else if !loading && !error}
    <TaskEmpty label={emptyLabel} />
  {/if}
</section>
