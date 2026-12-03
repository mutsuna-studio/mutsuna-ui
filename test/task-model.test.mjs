import assert from "node:assert/strict";
import { test } from "node:test";
import { completionChange, statusChange, groupTasks } from "../dist/internal/task/model.js";
const item = Object.freeze({ id: "a", title: "Task", status: "todo", extra: "preserved" });
const columns = Object.freeze([{ id: "todo", label: "Todo" }, { id: "doing", label: "Doing" }, { id: "blocked", label: "Blocked", disabled: true }].map(Object.freeze));

test("completion and status requests preserve original items and independent fields", () => {
  assert.deepEqual(completionChange(item, true, false), { kind: "complete", item, completed: true });
  assert.deepEqual(statusChange(item, "doing", columns, false), { kind: "status", item, status: "doing" });
  assert.equal(item.status, "todo");
  assert.equal(item.completed, undefined);
});
test("read-only, disabled, unknown, unchanged and unavailable targets emit no change", () => {
  assert.equal(completionChange(item, false, false), null);
  assert.equal(completionChange(item, true, true), null);
  assert.equal(completionChange({ ...item, disabled: true }, true, false), null);
  for (const status of ["todo", "missing", "blocked"]) assert.equal(statusChange(item, status, columns, false), null);
  assert.equal(statusChange(item, "doing", columns, true), null);
  assert.equal(statusChange({ ...item, disabled: true }, "doing", columns, false), null);
});
test("grouping preserves order and never drops tasks with unknown statuses", () => {
  const unknown = Object.freeze({ ...item, id: "b", status: "unknown" });
  const items = Object.freeze([item, unknown, { ...item, id: "c" }]);
  const { groups, unassigned } = groupTasks(items, columns);
  assert.deepEqual(groups.get("todo").map(item => item.id), ["a", "c"]);
  assert.deepEqual(groups.get("doing"), []);
  assert.deepEqual(unassigned, [unknown]);
  assert.equal(items.length, 3);
});

test("applyTaskChange preserves consumer data, ordering and unrelated item identities", async () => {
  const { applyTaskChange } = await import("../dist/task/apply-task-change.js");
  const current = Object.freeze({ ...item, title: "Latest title", extra: "latest" });
  const other = Object.freeze({ ...item, id: "other" });
  const source = Object.freeze([current, other]);
  const completed = applyTaskChange(source, { kind: "complete", item, completed: true });
  assert.deepEqual(completed[0], { ...current, completed: true });
  assert.equal(completed[1], other);
  assert.equal(source[0], current);
  const moved = applyTaskChange(completed, { kind: "status", item, status: "doing" });
  assert.deepEqual(moved[0], { ...current, completed: true, status: "doing" });
  assert.equal(moved[1], other);
});

test("applyTaskChange does not restore removed tasks or replace unchanged items", async () => {
  const { applyTaskChange } = await import("../dist/task/apply-task-change.js");
  assert.deepEqual(applyTaskChange([], { kind: "complete", item, completed: true }), []);
  assert.equal(applyTaskChange([item], { kind: "status", item, status: "todo" })[0], item);
  assert.equal(applyTaskChange([item], { kind: "complete", item, completed: false })[0], item);
});

test("move requests distinguish unchanged positions, column ordering and unavailable anchors", async () => {
  const { moveChange } = await import("../dist/internal/task/model.js");
  const a = { ...item, id: "a" }, b = { ...item, id: "b" }, c = { ...item, id: "c", status: "doing" };
  const source = [a, b, c];
  assert.equal(moveChange(a, "todo", "b", source, columns, false), null);
  assert.equal(moveChange(b, "todo", null, source, columns, false), null);
  assert.deepEqual(moveChange(a, "todo", null, source, columns, false), { kind: "move", item: a, status: "todo", beforeId: null });
  assert.deepEqual(moveChange(a, "doing", "c", source, columns, false), { kind: "move", item: a, status: "doing", beforeId: "c" });
  for (const [status, beforeId] of [["missing", null], ["blocked", null], ["doing", "b"], ["todo", "a"]]) assert.equal(moveChange(a, status, beforeId, source, columns, false), null);
  assert.equal(moveChange(a, "doing", "c", source, columns, true), null);
  assert.equal(moveChange({ ...a, disabled: true }, "todo", null, source, columns, false), null);
});

test("applyTaskChange moves atomically before an anchor or to a column end without losing consumer fields", async () => {
  const { applyTaskChange } = await import("../dist/task/apply-task-change.js");
  const a = Object.freeze({ ...item, id: "a", completed: true, extra: "current" });
  const b = Object.freeze({ ...item, id: "b" });
  const c = Object.freeze({ ...item, id: "c", status: "doing" });
  const d = Object.freeze({ ...item, id: "d", status: "doing" });
  const other = Object.freeze({ ...item, id: "other", status: "other" });
  const source = Object.freeze([a, c, b, d, other]);
  const reordered = applyTaskChange(source, { kind: "move", item: a, status: "todo", beforeId: null });
  assert.deepEqual(reordered.filter(item => item.status === "todo").map(item => item.id), ["b", "a"]);
  assert.equal(reordered.find(item => item.id === "a"), a);
  const moved = applyTaskChange(source, { kind: "move", item: { ...a, extra: "stale" }, status: "doing", beforeId: "d" });
  assert.deepEqual(moved.filter(item => item.status === "doing").map(item => item.id), ["c", "a", "d"]);
  assert.deepEqual(moved.find(item => item.id === "a"), { ...a, status: "doing" });
  assert.equal(moved.find(item => item.id === "c"), c);
  assert.equal(moved.find(item => item.id === "d"), d);
  const appended = applyTaskChange(source, { kind: "move", item: a, status: "doing", beforeId: null });
  assert.deepEqual(appended.filter(item => item.status === "doing").map(item => item.id), ["c", "d", "a"]);
  assert.equal(source[0], a);
  for (const beforeId of ["a", "missing", "b"]) assert.deepEqual(applyTaskChange(source, { kind: "move", item: a, status: "doing", beforeId }), source);
  assert.deepEqual(applyTaskChange(source.filter(item => item.id !== "a"), { kind: "move", item: a, status: "doing", beforeId: "d" }), source.filter(item => item.id !== "a"));
});
