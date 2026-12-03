<script lang="ts">
import ListTodoIcon from "@lucide/svelte/icons/list-todo";
import Columns3Icon from "@lucide/svelte/icons/columns-3";
import { TaskList, TaskBoard, applyTaskChange, type TaskItem, type TaskChange } from "@mutsuna/ui/task";
import { Button } from "@mutsuna/ui/button";
import { ButtonGroup } from "@mutsuna/ui/button-group";
let view = $state<"list" | "board">("list");
let items = $state<TaskItem[]>([
  { id: "design", title: "画面の構成を検討する", status: "todo", assignee: "田中", dueLabel: "10月22日", description: "一覧とボードで、情報の見やすさと操作の流れを確認する。" },
  { id: "content", title: "表示する情報を整理する", status: "todo", assignee: "鈴木", dueLabel: "10月23日" },
  { id: "keyboard", title: "キーボード操作と狭い画面での使いやすさを確認する", status: "doing", assignee: "佐藤", dueLabel: "10月23日" },
  { id: "states", title: "空・読み込み・エラーの表示を整える", status: "doing", assignee: "田中", description: "タスクがないときも、状態がわかる表示に。" },
  { id: "review", title: "レビューを依頼する", status: "done", completed: true, assignee: "佐藤" },
  { id: "tokens", title: "テーマの配色を確認する", status: "done", completed: true, dueLabel: "10月20日" },
]);
const columns = [{ id: "todo", label: "未着手" }, { id: "doing", label: "進行中" }, { id: "done", label: "完了" }];
let completed = $derived(items.filter(item => item.completed).length);
function update(change: TaskChange) {
  items = applyTaskChange(items, change);
  // This demo treats its consumer-defined done status as completion.
  if (change.kind === "status" || change.kind === "move") items = items.map(item => item.id === change.item.id ? { ...item, completed: change.status === "done" } : item);
}
</script>
<div class="mx-auto max-w-6xl space-y-6 py-4 sm:px-4 sm:py-8">
  <header class="flex flex-wrap items-end justify-between gap-5">
    <div class="space-y-2">
      <p class="text-xs font-medium tracking-wider text-muted-foreground">タスク管理</p>
      <h1 class="text-2xl font-semibold tracking-tight">チームのタスク</h1>
      <p class="text-sm text-muted-foreground">やることを整理して、ひとつずつ前へ。</p>
    </div>
    <div class="flex items-center gap-3 text-xs text-muted-foreground">
      <span class="tabular-nums">{items.length}件中 {completed}件完了</span>
      <div class="h-1.5 w-20 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="タスクの完了率" aria-valuenow={completed} aria-valuemin={0} aria-valuemax={items.length}>
        <div class="h-full rounded-full bg-primary transition-[width] motion-reduce:transition-none" style:width={`${completed / items.length * 100}%`}></div>
      </div>
    </div>
  </header>
  <div class="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
    <p class="text-sm font-medium">すべてのタスク <span class="ml-1.5 text-xs font-normal text-muted-foreground tabular-nums">{items.length}</span></p>
    <ButtonGroup aria-label="タスクの表示形式">
      <Button size="sm" variant="outline" class={view === 'list' ? 'bg-muted' : ''} aria-pressed={view === 'list'} onclick={() => view = 'list'}><ListTodoIcon class="size-3.5" aria-hidden="true" />一覧</Button>
      <Button size="sm" variant="outline" class={view === 'board' ? 'bg-muted' : ''} aria-pressed={view === 'board'} onclick={() => view = 'board'}><Columns3Icon class="size-3.5" aria-hidden="true" />ボード</Button>
    </ButtonGroup>
  </div>
  {#if view === "list"}
    <TaskList {items} {columns} onItemChange={update} />
  {:else}
    <TaskBoard {items} {columns} onItemChange={update} />
  {/if}
</div>
