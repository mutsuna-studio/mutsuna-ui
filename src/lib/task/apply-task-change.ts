import { insertItemBefore } from "../internal/sortable-list/reorder.js";
import type { TaskChange, TaskItem } from "./types.js";

/** Apply an accepted request by ID, preserving consumer fields. Move requests also apply column order.
 * Uses the current item rather than the event snapshot. Does not persist data,
 * validate business rules, or couple completion to status.
 */
export function applyTaskChange<T extends TaskItem>(items: readonly T[], change: TaskChange): T[] {
  if (change.kind === "move") {
    const source = items.find(item => item.id === change.item.id);
    if (!source || change.beforeId === source.id) return [...items];
    const destination = items.filter(item => item.status === change.status && item.id !== source.id);
    if (change.beforeId !== null && !destination.some(item => item.id === change.beforeId)) return [...items];
    const current = items.filter(item => item.status === source.status);
    const index = current.findIndex(item => item.id === source.id);
    if (source.status === change.status && (current[index + 1]?.id ?? null) === change.beforeId) return [...items];
    const updated = items.map(item => item.id === source.id && item.status !== change.status ? { ...item, status: change.status } : item);
    // Resolve an end-of-column anchor without disturbing the relative order of other columns.
    const last = destination.at(-1);
    const remaining = updated.filter(item => item.id !== source.id);
    const afterLast = last ? remaining[remaining.findIndex(item => item.id === last.id) + 1] : undefined;
    const beforeId = change.beforeId ?? afterLast?.id ?? null;
    return insertItemBefore(updated, source.id, beforeId, item => item.id) ?? updated;
  }
  return items.map(item => {
    if (item.id !== change.item.id) return item;
    if (change.kind === "complete") {
      return Boolean(item.completed) === change.completed ? item : { ...item, completed: change.completed };
    }
    return item.status === change.status ? item : { ...item, status: change.status };
  });
}
