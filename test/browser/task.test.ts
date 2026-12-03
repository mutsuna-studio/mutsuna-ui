import { expect, test } from "vitest";
import { userEvent, fireEvent, within } from "storybook/test";
import { TaskList, TaskBoard, applyTaskChange, type TaskListProps, type TaskBoardProps, type TaskChange } from "@mutsuna/ui/task";
import { reactiveProps } from "./props.svelte.js";
import { render } from "./render.js";
const columns = [{ id: "todo", label: "未着手" }, { id: "doing", label: "進行中" }, { id: "disabled", label: "無効", disabled: true }];
const items = [{ id: "a", title: "タスクA", status: "todo" }];

async function chooseStatus(trigger: HTMLElement, label: string) {
  await userEvent.click(trigger);
  await userEvent.click(within(document.body).getByRole("option", { name: label }));
}

for (const Component of [TaskList, TaskBoard]) {
  test(`${Component === TaskList ? 'list' : 'board'} emits controlled changes and respects rejected edits`, async () => {
    const changes: TaskChange[] = [];
    const props = reactiveProps<TaskBoardProps>({ items, columns, onItemChange: change => { changes.push(change); } });
    const view = render(Component, props);
    expect(view.queryByRole("checkbox")).toBeNull();
    await chooseStatus(view.getByRole("button", { name: /のステータス$/ }), "進行中");
    expect(changes[0]).toMatchObject({ kind: "status", status: "doing" });
    expect(view.getByRole("button", { name: /のステータス$/ })).toHaveTextContent("未着手");
  });
}

test("moving a board card restores keyboard focus, announces the move and retains completion", async () => {
  const props = reactiveProps<TaskBoardProps>({ items: [{ ...items[0], completed: true }], columns });
  props.onItemChange = change => {
    props.items = props.items.map(item => item.id === change.item.id && change.kind === "status" ? { ...item, status: change.status } : item);
  };
  const view = render(TaskBoard, props);
  view.getByRole("button", { name: /のステータス$/ }).focus();
  await chooseStatus(view.getByRole("button", { name: /のステータス$/ }), "進行中");
  await expect.poll(() => view.getByRole("button", { name: /のステータス$/ }).textContent).toContain("進行中");
  expect(view.getByRole("button", { name: /のステータス$/ })).toHaveFocus();
  expect(view.queryByRole("checkbox")).toBeNull();
  expect(view.target.querySelector(".task-title")).toHaveClass("line-through");
  expect(view.target.querySelector('[aria-live]')?.textContent).toContain("進行中の1番目へ移動");
});

test("drag/drop uses the same status request and ignores external drops", async () => {
  const changes: TaskChange[] = [];
  const view = render(TaskBoard, { items, columns, onItemChange: change => changes.push(change) });
  const target = view.target.querySelector('[data-task-column="doing"]')!;
  await fireEvent.drop(target, { dataTransfer: new DataTransfer() });
  expect(changes).toHaveLength(0);
  const transfer = new DataTransfer();
  await fireEvent.dragStart(view.target.querySelector('[data-task-id="a"]')!, { dataTransfer: transfer });
  await fireEvent.dragOver(target, { dataTransfer: transfer });
  await fireEvent.drop(target, { dataTransfer: transfer });
  expect(changes).toHaveLength(1);
  expect(changes[0]).toMatchObject({ kind: "move", status: "doing", beforeId: null });
});

for (const state of [{ disabled: true }, { readonly: true }, { loading: true }, { error: "取得失敗" }]) {
  test(`both views disable editing for ${JSON.stringify(state)}`, () => {
    for (const Component of [TaskList, TaskBoard]) {
      const view = render(Component, { items, columns, onItemChange: () => {}, ...state });
      expect(view.queryByRole("checkbox")).toBeNull();
      expect(view.getByRole("button", { name: /のステータス$/ })).toBeDisabled();
    }
  });
}

test("unknown statuses remain visible and can be assigned; retry and detail triggers are exposed", async () => {
  const changes: TaskChange[] = [];
  const view = render(TaskBoard, { items: [{ ...items[0], status: "missing" }], columns, onItemChange: change => changes.push(change) });
  expect(view.getByRole("group", { name: "未分類" })).toBeVisible();
  await chooseStatus(view.getByRole("button", { name: /のステータス$/ }), "進行中");
  expect(changes[0]).toMatchObject({ kind: "status", status: "doing" });
  let retries = 0;
  const failed = render(TaskList, { items: [], error: "取得失敗", onRetry: () => { retries++; } });
  await userEvent.click(failed.getByRole("button", { name: "再試行" }));
  expect(retries).toBe(1);
  let trigger: HTMLButtonElement | undefined;
  const details = render(TaskList, { items, readonly: true, onItemOpen: (_item, context) => { trigger = context.trigger; } } satisfies TaskListProps);
  await userEvent.click(details.getByRole("button", { name: "タスクA" }));
  expect(trigger).toBe(details.getByRole("button", { name: "タスクA" }));
});

test("list keeps status alongside content when wide and stacks it without overflow when narrow", async () => {
  const view = render(TaskList, {
    items: [{ id: "long", title: "LongTitle".repeat(20), status: "todo", assignee: "Assignee".repeat(15), dueLabel: "Due".repeat(20) }],
    columns: [{ id: "todo", label: "長いステータス名".repeat(12) }], onItemChange: () => {},
  });
  const row = view.target.querySelector('[data-task-id="long"]')!;
  const select = view.getByRole("button", { name: /のステータス$/ });
  const title = view.target.querySelector(".task-title")!;
  expect(select.getBoundingClientRect().left).toBeGreaterThan(title.getBoundingClientRect().right);
  view.target.style.width = "320px";
  await expect.poll(() => select.getBoundingClientRect().top > title.getBoundingClientRect().bottom).toBe(true);
  expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth);
});

test("board highlights a valid drag destination and clears it after dropping", async () => {
  const view = render(TaskBoard, { items, columns, onItemChange: () => {} });
  const target = view.target.querySelector('[data-task-column="doing"]')!;
  const transfer = new DataTransfer();
  await fireEvent.dragStart(view.target.querySelector('[data-task-id="a"]')!, { dataTransfer: transfer });
  await fireEvent.dragOver(target, { dataTransfer: transfer });
  await expect.poll(() => target.classList.contains("drop-target")).toBe(true);
  await fireEvent.drop(target, { dataTransfer: transfer });
  await expect.poll(() => target.classList.contains("drop-target")).toBe(false);
});


test("a list without columns exposes only completion and respects controlled updates", async () => {
  const changes: TaskChange[] = [];
  const props = reactiveProps<TaskListProps>({ items, onItemChange: change => { changes.push(change); } });
  const view = render(TaskList, props);
  expect(view.queryByRole("button", { name: /のステータス$/ })).toBeNull();
  const checkbox = view.getByRole("checkbox", { name: "タスクAの完了" });
  await userEvent.click(checkbox);
  expect(changes[0]).toMatchObject({ kind: "complete", completed: true });
  expect(checkbox).not.toBeChecked();
  props.items = [{ ...items[0], completed: true }];
  await expect.poll(() => checkbox.getAttribute("aria-checked")).toBe("true");
  props.columns = columns;
  await expect.poll(() => view.queryByRole("checkbox")).toBeNull();
  expect(view.getByRole("button", { name: /のステータス$/ })).toHaveTextContent("未着手");
});

for (const state of [{ disabled: true }, { readonly: true }, { loading: true }, { error: "取得失敗" }, { onItemChange: undefined }]) {
  test(`completion-only list blocks editing for ${JSON.stringify(state)}`, () => {
    const view = render(TaskList, { items, onItemChange: () => {}, ...state });
    expect(view.getByRole("checkbox")).toBeDisabled();
    expect(view.queryByRole("button", { name: /のステータス$/ })).toBeNull();
  });
}

test("dragging a card previews the full card, follows both axes and cleans up on cancellation", async () => {
  const view = render(TaskBoard, { items: [{ ...items[0], description: "カード本文" }], columns, onItemChange: () => {} });
  const card = view.target.querySelector<HTMLElement>('[data-task-id="a"]')!;
  expect(card.draggable).toBe(true);
  expect(view.queryByRole("button", { name: /ドラッグして移動/ })).toBeNull();
  await fireEvent.dragStart(card, { dataTransfer: new DataTransfer(), clientX: 30, clientY: 40 });
  const preview = document.querySelector<HTMLElement>('[data-slot="task-board-drag-preview"]')!;
  expect(preview).toHaveTextContent("カード本文");
  expect(preview.getAttribute("aria-hidden")).toBe("true");
  expect(preview.inert).toBe(true);
  expect(preview.style.width).toBe(`${card.getBoundingClientRect().width}px`);
  await fireEvent.dragOver(window, { clientX: 130, clientY: 90 });
  await expect.poll(() => { const transform = new DOMMatrixReadOnly(preview.style.transform); return [transform.m41, transform.m42]; }).toEqual([100, 50]);
  await fireEvent.dragEnd(card);
  expect(document.querySelector('[data-slot="task-board-drag-preview"]')).toBeNull();
  expect(document.querySelector('[data-slot="task-board-drag-image-placeholder"]')).toBeNull();
});

test("embedded controls and disabled cards cannot start a card drag", async () => {
  const view = render(TaskBoard, { items, columns, onItemChange: () => {}, onItemOpen: () => {} });
  const card = view.target.querySelector<HTMLElement>('[data-task-id="a"]')!;
  for (const control of [view.getByRole("button", { name: /のステータス$/ }), view.getByRole("button", { name: "タスクA" })]) {
    await fireEvent.pointerDown(control);
    await fireEvent.dragStart(card, { dataTransfer: new DataTransfer() });
    expect(document.querySelector('[data-slot="task-board-drag-preview"]')).toBeNull();
    await userEvent.keyboard("{Escape}");
  }
  for (const state of [{ disabled: true }, { readonly: true }, { draggable: false }, { items: [{ ...items[0], disabled: true }] }]) {
    const locked = render(TaskBoard, { items, columns, onItemChange: () => {}, ...state });
    const lockedCard = locked.target.querySelector<HTMLElement>('[data-task-id="a"]')!;
    expect(lockedCard.draggable).toBe(false);
    await fireEvent.dragStart(lockedCard, { dataTransfer: new DataTransfer() });
    expect(document.querySelector('[data-slot="task-board-drag-preview"]')).toBeNull();
  }
});

test("dropping back in the source column is accepted without an update or leftover preview", async () => {
  const changes: TaskChange[] = [];
  const view = render(TaskBoard, { items, columns, onItemChange: change => changes.push(change) });
  const card = view.target.querySelector<HTMLElement>('[data-task-id="a"]')!;
  const sourceColumn = view.target.querySelector('[data-task-column="todo"]')!;
  const transfer = new DataTransfer();
  const before = new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: transfer });
  await fireEvent(sourceColumn, before);
  expect(before.defaultPrevented).toBe(false);
  await fireEvent.dragStart(card, { dataTransfer: transfer });
  const over = new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: transfer });
  await fireEvent(sourceColumn, over);
  expect(over.defaultPrevented).toBe(true);
  expect(sourceColumn).toHaveClass("drop-target");
  const unavailable = view.target.querySelector('[data-task-column="disabled"]')!;
  const rejected = new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: transfer });
  await fireEvent(unavailable, rejected);
  expect(rejected.defaultPrevented).toBe(false);
  await fireEvent.drop(sourceColumn, { dataTransfer: transfer });
  expect(changes).toHaveLength(0);
  expect(sourceColumn.querySelector('[data-task-id="a"]')).toBe(card);
  expect(document.querySelector('[data-slot="task-board-drag-preview"]')).toBeNull();
  expect(document.querySelector('[data-slot="task-board-drag-image-placeholder"]')).toBeNull();
  expect(card).not.toHaveClass("dragging");
});

test("drag insertion opens a full-height gap, keeps data controlled and commits one anchored move", async () => {
  const initial = [{ id: "a", title: "A", status: "todo" }, { id: "b", title: "B", status: "todo" }, { id: "c", title: "C", status: "todo" }];
  const changes: TaskChange[] = [];
  const props = reactiveProps<TaskBoardProps>({ items: initial, columns, onItemChange: change => changes.push(change) });
  const view = render(TaskBoard, props);
  const source = view.target.querySelector<HTMLElement>('[data-task-id="a"]')!;
  const height = source.getBoundingClientRect().height;
  const column = view.target.querySelector<HTMLElement>('[data-task-column="todo"]')!;
  const transfer = new DataTransfer();
  await fireEvent.dragStart(source, { dataTransfer: transfer });
  await expect.poll(() => column.querySelector('[data-task-gap]')).not.toBeNull();
  const last = column.querySelector<HTMLElement>('[data-task-id="c"]')!;
  const list = column.querySelector<HTMLElement>('[data-task-items]')!;
  await fireEvent.dragOver(column, { dataTransfer: transfer, clientY: list.getBoundingClientRect().top + last.offsetTop + last.offsetHeight + 5 });
  await expect.poll(() => column.lastElementChild?.querySelector('[data-task-gap]') ?? column.querySelector('[data-task-gap]')).not.toBeNull();
  const gap = column.querySelector<HTMLElement>('[data-task-gap]')!;
  expect(gap.offsetHeight).toBeCloseTo(height, 0);
  expect(props.items).toEqual(initial);
  expect(changes).toHaveLength(0);
  expect(gap.previousElementSibling?.getAttribute("data-task-id")).toBe("c");
  await fireEvent.drop(column, { dataTransfer: transfer });
  expect(changes).toHaveLength(1);
  expect(changes[0]).toMatchObject({ kind: "move", status: "todo", beforeId: null });
  expect(props.items).toEqual(initial); // A consumer may reject the move.
  expect(column.querySelector('[data-task-gap]')).toBeNull();
  expect(source).not.toHaveClass("dragging");
  props.items = applyTaskChange(props.items, changes[0]);
  await expect.poll(() => Array.from(column.querySelectorAll('[data-task-id]')).map(element => element.getAttribute("data-task-id"))).toEqual(["b", "c", "a"]);
});

test("ordering menu supports keyboard moves, boundary states, focus and announcements", async () => {
  const props = reactiveProps<TaskBoardProps>({ items: [{ id: "a", title: "A", status: "todo" }, { id: "b", title: "B", status: "todo" }], columns });
  props.onItemChange = change => { props.items = applyTaskChange(props.items, change); };
  const view = render(TaskBoard, props);
  const trigger = view.getByRole("button", { name: "Aの並び順" });
  trigger.focus();
  await userEvent.keyboard("{Enter}");
  const menu = within(document.body).getByRole("menu");
  expect(within(menu).getByRole("menuitem", { name: "上へ移動" })).toHaveAttribute("aria-disabled", "true");
  within(menu).getByRole("menuitem", { name: "下へ移動" }).focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => props.items.map(item => item.id)).toEqual(["b", "a"]);
  await expect.poll(() => document.activeElement).toBe(trigger);
  expect(view.target.querySelector('[aria-live]')).toHaveTextContent("2番目へ移動");
});

test("shared Select retains rejected values, exposes disabled choices and supports keyboard selection", async () => {
  const changes: TaskChange[] = [];
  const view = render(TaskList, { items, columns, onItemChange: change => changes.push(change) });
  const trigger = view.getByRole("button", { name: "タスクAのステータス" });
  expect(trigger).toHaveAttribute("data-slot", "select-trigger");
  trigger.focus();
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
  expect(changes[0]).toMatchObject({ kind: "status", status: "doing" });
  expect(trigger).toHaveTextContent("未着手");
  await userEvent.click(trigger);
  expect(within(document.body).getByRole("option", { name: "未着手" })).toHaveAttribute("aria-selected", "true");
  expect(within(document.body).getByRole("option", { name: "無効" })).toHaveAttribute("data-disabled");
  await userEvent.keyboard("{Escape}");
  expect(trigger).toHaveFocus();
});
