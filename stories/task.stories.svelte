<script module lang="ts">
import { defineMeta } from "@storybook/addon-svelte-csf";
import { expect, userEvent, within } from "storybook/test";
import { TaskList, TaskBoard } from "@mutsuna/ui/task";
import TaskCustomContent from "./task-custom-content.svelte";
import TaskDemo from "./task-demo.svelte";
const { Story } = defineMeta({ title: "Patterns/Tasks", component: TaskList, tags: ["autodocs"] });
const columns = [{ id: "todo", label: "未着手" }, { id: "doing", label: "進行中" }, { id: "done", label: "完了" }];
const items = [{ id: "a", title: "長いタスク名や説明も狭い画面で折り返して確認できることを確かめる", status: "todo", description: "期限や担当者は任意です。", dueLabel: "10月22日", assignee: "田中" }, { id: "b", title: "完了したタスク", status: "done", completed: true }, { id: "c", title: "編集できないタスク", status: "doing", disabled: true }];
</script>

<Story name="Switch Views" asChild><TaskDemo /></Story>

<Story name="States" asChild>
  <div class="grid max-w-5xl gap-8">
    <section class="space-y-3"><h2 class="font-semibold">一覧</h2><TaskList {items} {columns} onItemChange={() => {}} /></section>
    <section class="space-y-3"><h2 class="font-semibold">完了チェックのみ</h2><TaskList ariaLabel="完了チェックのみの一覧" {items} onItemChange={() => {}} /></section>
    <section class="space-y-3"><h2 class="font-semibold">ボード</h2><TaskBoard {items} {columns} onItemChange={() => {}} /></section>
    <section class="w-72 space-y-3"><h2 class="font-semibold">狭い表示・読み取り専用</h2><TaskList ariaLabel="読み取り専用のタスク一覧" {items} {columns} readonly /></section>
    <section class="space-y-3"><h2 class="font-semibold">無効</h2><TaskList ariaLabel="無効なタスク一覧" {items} {columns} disabled /></section>
    <section class="space-y-3"><h2 class="font-semibold">空・読み込み・エラー</h2><TaskList ariaLabel="空のタスク一覧" items={[]} /><TaskList ariaLabel="読み込み中のタスク一覧" items={[]} loading /><TaskList ariaLabel="取得に失敗したタスク一覧" items={[]} error="タスクを取得できませんでした" onRetry={() => {}} /></section>
    <section class="space-y-3"><h2 class="font-semibold">ボードの状態</h2><TaskBoard ariaLabel="空のタスクボード" items={[]} {columns} /><TaskBoard ariaLabel="読み込み中のタスクボード" {items} {columns} loading /><TaskBoard ariaLabel="取得に失敗したタスクボード" {items} {columns} error="タスクを取得できませんでした" onRetry={() => {}} /></section>
    <section class="space-y-3"><h2 class="font-semibold">未登録のステータス</h2><TaskBoard ariaLabel="未登録ステータスのタスクボード" items={[{ id: "unknown", title: "ステータスを見直すタスク", status: "archived" }]} {columns} onItemChange={() => {}} /></section>
  </div>
</Story>

<Story name="Switch Views Test" tags={["!dev", "!autodocs"]} asChild play={async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await expect(canvas.queryByRole("checkbox")).not.toBeInTheDocument();
  await userEvent.click(canvas.getByRole("button", { name: "ボード" }));
  await expect(canvas.queryByRole("checkbox")).not.toBeInTheDocument();
  const status = canvas.getByRole("button", { name: "画面の構成を検討するのステータス" });
  status.focus();
  await userEvent.click(status);
  await userEvent.click(within(canvasElement.ownerDocument.body).getByRole("option", { name: "進行中" }));
  await expect(canvas.getByRole("button", { name: "画面の構成を検討するのステータス" })).toHaveFocus();
  await userEvent.click(canvas.getByRole("button", { name: "一覧" }));
  await expect(canvas.getByRole("button", { name: "画面の構成を検討するのステータス" })).toHaveTextContent("進行中");
}}><TaskDemo /></Story>

<Story name="Custom Content" asChild><TaskCustomContent /></Story>

<Story name="Custom Content Test" tags={["!dev", "!autodocs"]} asChild play={async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  const list = within(canvas.getByRole("region", { name: "タスク一覧" }));
  const board = within(canvas.getByRole("region", { name: "タスクボード" }));
  await expect(list.queryByRole("checkbox")).not.toBeInTheDocument();
  await expect(board.queryByRole("checkbox")).not.toBeInTheDocument();
  await userEvent.click(board.getByRole("button", { name: "入力項目を整理するのステータス" }));
  await userEvent.click(within(canvasElement.ownerDocument.body).getByRole("option", { name: "進行中" }));
  await expect(list.getByRole("button", { name: "入力項目を整理するのステータス" })).toHaveTextContent("進行中");
  await userEvent.click(board.getByRole("button", { name: /^入力項目を整理する$/ }));
  await expect(canvas.getByRole("status")).toHaveTextContent("TASK-001を選択しました");
  await expect(list.getByText("デザイン", { exact: true })).toBeVisible();
  await expect(board.getByText("デザイン", { exact: true })).toBeVisible();
}}><TaskCustomContent /></Story>

<Story name="Reorder Test" tags={["!dev", "!autodocs"]} asChild play={async ({ canvasElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole("button", { name: "ボード" }));
  const trigger = canvas.getByRole("button", { name: "画面の構成を検討するの並び順" });
  trigger.focus();
  await userEvent.keyboard("{Enter}");
  const menu = within(canvasElement.ownerDocument.body).getByRole("menu");
  within(menu).getByRole("menuitem", { name: "下へ移動" }).focus();
  await userEvent.keyboard("{Enter}");
  await expect(trigger).toHaveFocus();
  await expect(Array.from(canvasElement.querySelectorAll('[data-task-column="todo"] [data-task-id]')).map(element => element.getAttribute("data-task-id"))).toEqual(["content", "design"]);
  await userEvent.click(canvas.getByRole("button", { name: "一覧" }));
  await expect(Array.from(canvasElement.querySelectorAll('[data-task-id]')).map(element => element.getAttribute("data-task-id")).slice(0, 2)).toEqual(["content", "design"]);
}}><TaskDemo /></Story>
