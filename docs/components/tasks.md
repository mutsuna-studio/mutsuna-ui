# TaskListとTaskBoard

`@mutsuna/ui/task`は、同じデータと変更ハンドラーで使える一覧・カンバンを提供します。表示は独立したコンポーネントです。表示切り替えの状態は利用側で管理します。代表状態と切り替え例はStorybookの`Patterns/Tasks`を参照してください。

```svelte
<script lang="ts">
  import { TaskList, TaskBoard, applyTaskChange, type TaskItem, type TaskChange } from "@mutsuna/ui/task";

  let view = $state<"list" | "board">("list");
  let items = $state<TaskItem[]>([
    { id: "a", title: "構成を検討する", status: "todo", completed: false },
  ]);
  const columns = [
    { id: "todo", label: "未着手" },
    { id: "doing", label: "進行中" },
    { id: "done", label: "完了" },
  ];

  function update(change: TaskChange) {
    items = applyTaskChange(items, change);
  }
</script>

<button onclick={() => view = view === "list" ? "board" : "list"}>表示を切り替える</button>
{#if view === "list"}
  <TaskList {items} {columns} onItemChange={update} />
{:else}
  <TaskBoard {items} {columns} onItemChange={update} />
{/if}
```

## 最小の一覧

完了チェックだけでよければ、列設定やステータスの更新処理は不要です。

```svelte
<script lang="ts">
  import { TaskList, applyTaskChange, type TaskItem } from "@mutsuna/ui/task";
  let items = $state<TaskItem[]>([{ id: "a", title: "資料を確認する", status: "todo" }]);
</script>

<TaskList {items} onItemChange={change => items = applyTaskChange(items, change)} />
```

変更を許可しない表示は`<TaskList {items} />`だけで利用できます。`onItemOpen`を渡すと、編集を許可しなくても詳細を開けます。

## 独自フィールドと追加表示

`items`の要素型は`onItemChange`、`onItemOpen`、`itemContent`へ引き継がれます。型アサーションや別のデータ検索は不要です。`TaskChange<T>`、`TaskListProps<T>`、`TaskBoardProps<T>`の型引数は省略可能で、既存の`TaskItem`だけの利用も維持できます。

```svelte
<script lang="ts">
  import { TaskList, applyTaskChange, type TaskItem, type TaskChange } from "@mutsuna/ui/task";
  type AppTask = TaskItem & { reference: string; category: string };
  let items = $state<AppTask[]>([
    { id: "a", title: "資料を確認する", status: "todo", reference: "TASK-001", category: "準備" },
  ]);
  let selected = $state<string | null>(null);
  function update(change: TaskChange<AppTask>) {
    items = applyTaskChange(items, change);
  }
</script>

{#snippet metadata(item: AppTask)}
  <span>{item.reference} · {item.category}</span>
{/snippet}

<TaskList {items} onItemChange={update} itemContent={metadata}
  onItemOpen={item => selected = item.reference} />
<p>選択中: {selected ?? "なし"}</p>
```

同じ`metadata`と`update`を`TaskBoard`でも使用できます。動作例はStorybookの`Custom Content`を参照してください。

## 変更の適用と保存

`applyTaskChange(items, change)`は、通知を採用するときに使う任意の純粋関数です。新しい配列を返し、`complete`では完了状態、`status`ではステータス、`move`ではステータスと並び順を更新します。現在の項目にある独自フィールドと、移動対象以外の項目どうしの順序を保持し、変更のない項目は同じ参照を返します。通知後に削除された項目を復元したり、通知時の古いタスク情報で上書きしたりしません。

保存・validation・ステータスと完了の連動は行いません。独自ルールがあれば、そのルールで変更を採用するかを決めてから適用してください。保存失敗時に戻す場合は、適用前の配列を保持します。並行した保存による競合やロールバックは利用側で管理してください。

## Props

両表示の共通propsです。

| prop | 既定値 | 用途 |
| --- | --- | --- |
| `items` | 必須 | `readonly T[]`。配列・項目はコンポーネント内で変更しません |
| `columns` | 一覧は`[]` | ステータスの選択肢。空でない場合は完了チェックに代えてセレクトを表示。ボードでは必須 |
| `onItemChange` | なし | `TaskChange<T>`を通知。省略時は編集無効 |
| `onItemOpen` | なし | タイトルの操作と、フォーカス復元用の`trigger`を通知 |
| `itemContent` | なし | 項目ごとの追加表示`Snippet<[T]>` |
| `readonly` | `false` | 編集禁止、詳細表示は可能 |
| `disabled` | `false` | 編集・詳細表示を禁止 |
| `loading` | `false` | 読み込み表示と編集禁止 |
| `error` | なし | エラー表示と編集禁止。読み込み表示より優先 |
| `onRetry` | なし | エラー時の再試行操作 |
| `emptyLabel` | `タスクはありません` | 空の表示文言 |
| `ariaLabel` | `タスク一覧`／`タスクボード` | 読み上げ領域名 |
| `class` | なし | ルート要素の追加class |

ボード固有propsです。

| prop | 既定値 | 用途 |
| --- | --- | --- |
| `draggable` | `true` | ドラッグ移動の有効化。ステータス選択は常に利用可能 |
| `unassignedLabel` | `未分類` | 未登録ステータスの列名 |

`TaskItem`、`TaskColumn`、`TaskChange`、`TaskListProps`、`TaskBoardProps`と`applyTaskChange`は、コンポーネントと同じ`@mutsuna/ui/task`またはrootからimportできます。未宣言のdeep importは不要です。

## データと変更通知

- `items`は必須。`id`は一意で安定した文字列、`title`は表示名、`status`は利用側で定義する文字列です。追加情報は`description`、`dueLabel`、`assignee`で表示できます。期限は表示テキストを受け取り、日付解析やタイムゾーン変換は行いません。
- `columns`はボードでは必須、一覧では任意です。各列に一意な`id`と`label`を指定します。配列の順序が列の順序、`items`の順序が列内の順序です。ボードではドラッグまたは並び順メニューで列内の順序を変更できます。
- `onItemChange`は`{ kind: "complete", item, completed }`、`{ kind: "status", item, status }`、`{ kind: "move", item, status, beforeId }`を通知します。元配列・元タスクは変更しません。列がある場合はステータス選択だけ、列のない一覧では完了チェックだけを表示します。ボードでは完了チェックを表示しません。コールバックを省略すると編集操作は無効です。未採用の変更は画面に反映しません。
- `completed`と`status`は独立です。「完了列へ移動するとチェックを付ける」などの業務ルール、選択肢、検索・ソート・絞り込み、API通信・保存は利用側で実装してください。
- 変更は同期的に`items`へ反映するとボードの列移動後にステータス選択へフォーカスを復元します。保存完了まで反映を待つ場合の非同期更新・エラー処理・フォーカス管理は利用側の責務です。
- 未登録の`status`を持つタスクはボードの「未分類」列へ表示します。`unassignedLabel`で名前を変更できます。ステータス選択から登録済みの列へ移せます。

## 操作の使い分け

- `TaskList`に`columns`を渡さない、または空配列を渡すと、完了チェックだけを表示します。
- 列がある一覧・ボードはステータス選択だけを表示します。完了チェックとセレクトは併置しません。
- `completed`は引き続き完了済みの見た目を表す任意データです。ステータスとの連動は利用側が決めます。切り替えデモでは、利用側で定義した`done`への移動を完了として反映します。

たとえばステータス変更を完了表示へ連動させる場合は、ヘルパー適用後に利用側のルールで更新します。

```ts
function update(change: TaskChange) {
  items = applyTaskChange(items, change);
  if (change.kind === "status" || change.kind === "move") {
    items = items.map(item => item.id === change.item.id
      ? { ...item, completed: change.status === "done" } : item);
  }
}
```

## 操作と状態

ボードはカードの本文や余白を掴んで列間へドラッグできます。`SortableList`と共通のドラッグ処理を使い、カード全体のプレビューがポインターへ追従します。セレクト・詳細ボタン・リンク・入力欄からはドラッグを開始しません。追加した独自操作は`data-no-drag`でも開始対象から除外できます。同じ列へ戻した場合もドロップを受け付けて即座に終了し、元と同じ位置なら変更通知を送りません。挿入位置が変わる場合は、同じ列でも`move`を通知します。列間移動は各タスクの共通のSelectコンポーネントによるステータス選択でも行え、列内の上下移動は並び順メニューから行えます。キーボード・タッチでも操作できます。`draggable={false}`でドラッグのみ無効にできます。別のボードや外部からのドロップは受け付けません。

`columns[].disabled`はその列への移動を禁止します。現在その列にあるタスクは表示を続け、別の列へ移動できます。`items[].disabled`は対象タスクの編集を禁止します。

`readonly`は編集を禁止して詳細表示を維持します。`disabled`は編集と詳細表示を禁止します。`loading`と`error`はキャッシュ済みの項目を表示したまま編集を禁止し、読み込み表示またはエラーメッセージを表示します。`error`がある場合は優先して表示します。`onRetry`があると再試行ボタンを表示します。読み込み中や全体が無効な間は再試行も無効です。

`onItemOpen(item, { trigger })`を渡すとタイトルが詳細を開くボタンになります。利用側は返された`trigger`を使ってダイアログ終了後にフォーカスを戻せます。`itemContent`スニペットは追加情報や操作を描画できます。独自操作の無効状態は利用側で管理してください。

`ariaLabel`、`emptyLabel`、`class`で表示を調整できます。同じ画面に複数の一覧・ボードを置く場合は、`ariaLabel`にそれぞれ異なる名前を指定してください。一覧はコンポーネントの表示幅に合わせてステータス選択を右端または本文の下へ配置します。期限と担当者はアイコンと読み上げ用ラベルで識別でき、長文は折り返します。ボードは狭い画面では横スクロールし、移動可能な列へドラッグすると移動先を強調します。ロード／エラー表示・列間移動の通知は支援技術にも伝わります。

## Astro

`@astrojs/svelte`のSSRと`client:load`に対応します。公開入口のtarball import検証に加え、完了チェック専用一覧での完了変更・一覧からボードへの切り替え・ステータス変更・列内並べ替え・列間の位置指定・挿入用の隙間・キャンセル・移動後のフォーカス・動きを減らす設定をAstro consumer fixtureで検証します。


## 挿入位置と並べ替え

ボードのドラッグ中は、挿入位置に元カードと同じ高さの隙間を表示し、周囲のカードをアニメーションで移動します。ドロップ前に`items`や保存データは変更しません。キャンセル・無効な列・利用側が変更を採用しない場合は元の配置へ戻ります。`prefers-reduced-motion`が有効な場合はアニメーションを省略します。

`move`通知の`status`は移動先の列、`beforeId`は移動後に次に続くカードのIDです。`null`はその列の末尾です。列間移動と挿入位置を1つの通知にまとめているため、保存も1回の操作として扱えます。`applyTaskChange`はこの通知も適用します。アンカーのカードが削除済み・別の列に移動済みの場合は、古い通知を適用しません。

各カード右上の「並び順」メニューから「上へ移動」「下へ移動」を選べます。キーボードやタッチでも操作でき、移動後はメニューのボタンへフォーカスを戻し、位置を読み上げます。`draggable={false}`はドラッグだけを無効にし、メニューは利用できます。`items[].disabled`はそのカード自身の移動を禁止します。他のカードの移動によって表示上の位置が変わることはあります。

既存の`onItemChange`を独自実装している場合は、`move`も処理してください。`status`通知はセレクト操作時に使用し、配列内の順序を変更しません。

```ts
function update(change: TaskChange<AppTask>) {
  items = applyTaskChange(items, change);
  // 保存や独自の完了ルールは利用側で実装します。
}
```
