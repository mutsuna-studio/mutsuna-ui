<script lang="ts">
import { TaskList, TaskBoard, applyTaskChange, type TaskItem, type TaskChange } from "@mutsuna/ui/task";
import { Badge } from "@mutsuna/ui/badge";
type AppTask = TaskItem & { reference: string; category: string };
let items = $state<AppTask[]>([
  { id: "a", title: "入力項目を整理する", status: "todo", reference: "TASK-001", category: "デザイン" },
  { id: "b", title: "操作テストを追加する", status: "doing", reference: "TASK-002", category: "開発" },
]);
const columns = [{ id: "todo", label: "未着手" }, { id: "doing", label: "進行中" }];
let selected = $state<string | null>(null);
function update(change: TaskChange<AppTask>) { items = applyTaskChange(items, change); }
</script>

{#snippet metadata(item: AppTask)}
  <div class="flex flex-wrap items-center gap-2"><span class="text-xs text-muted-foreground">{item.reference}</span><Badge variant="secondary">{item.category}</Badge></div>
{/snippet}
<div class="max-w-5xl space-y-8">
  <p class="text-sm text-muted-foreground">独自フィールドを追加し、同じスニペットと変更ハンドラーを両方の表示で使えます。タイトルを押すとタスクを選択します。</p>
  <section class="space-y-3"><h2 class="text-sm font-semibold">一覧</h2><TaskList {items} {columns} itemContent={metadata} onItemChange={update} onItemOpen={item => selected = item.reference} /></section>
  <section class="space-y-3"><h2 class="text-sm font-semibold">ボード</h2><TaskBoard {items} {columns} itemContent={metadata} onItemChange={update} onItemOpen={item => selected = item.reference} /></section>
  <p role="status" class="text-sm text-muted-foreground">{selected ? `${selected}を選択しました` : "タスクは選択されていません"}</p>
</div>
