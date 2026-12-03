<script lang="ts">
import { TaskList, TaskBoard, applyTaskChange, type TaskChange, type TaskItem } from "@mutsuna/ui/task";
import { Button } from "@mutsuna/ui/button";
let board = $state(false);
type AppTask = TaskItem & { reference: string };
let items = $state<AppTask[]>([{ id: "astro-task", title: "Astroタスク", status: "todo", reference: "TASK-001" },
  { id: "astro-todo-a", title: "Astro準備A", status: "todo", reference: "TASK-002" },
  { id: "astro-todo-b", title: "Astro準備B", status: "todo", reference: "TASK-003" },
  { id: "astro-doing-a", title: "Astro進行A", status: "doing", reference: "TASK-004" },
  { id: "astro-doing-b", title: "Astro進行B", status: "doing", reference: "TASK-005" },
]);
let selectedReference = $state<string | null>(null);
const columns = [{ id: "todo", label: "未着手" }, { id: "doing", label: "進行中" }];
function update(change: TaskChange<AppTask>) {
  items = applyTaskChange(items, change);
}
</script>
{#snippet metadata(item: AppTask)}<span class="text-xs text-muted-foreground">{item.reference}</span>{/snippet}
<div id="task-probe">
  <Button onclick={() => board = !board}>タスク表示を切替</Button>
  {#if board}<TaskBoard {items} {columns} onItemChange={update} itemContent={metadata} onItemOpen={item => selectedReference = item.reference} />
  {:else}<TaskList {items} {columns} onItemChange={update} itemContent={metadata} onItemOpen={item => selectedReference = item.reference} />{/if}
  <p role="status" aria-label="選択したタスク">{selectedReference ?? "未選択"}</p>
</div>

<div id="task-completion-probe"><TaskList ariaLabel="完了チェック一覧" {items} onItemChange={update} /></div>
