import type { TaskChange, TaskColumn, TaskItem } from "../../task/types.js";

export function completionChange<T extends TaskItem>(item: T, completed: boolean, blocked: boolean): TaskChange<T> | null {
  if (blocked || item.disabled || Boolean(item.completed) === completed) return null;
  return { kind: "complete", item, completed };
}

export function statusChange<T extends TaskItem>(item: T, status: string, columns: readonly TaskColumn[], blocked: boolean): TaskChange<T> | null {
  if (blocked || item.disabled || item.status === status || !columns.some(column => column.id === status && !column.disabled)) return null;
  return { kind: "status", item, status };
}

export function groupTasks<T extends TaskItem>(items: readonly T[], columns: readonly TaskColumn[]) {
  const groups = new Map(columns.map(column => [column.id, [] as T[]]));
  const unassigned: T[] = [];
  for (const item of items) (groups.get(item.status) ?? unassigned).push(item);
  return { groups, unassigned };
}

/** A move is atomic: destination status and its next sibling are validated together. */
export function moveChange<T extends TaskItem>(item: T, status: string, beforeId: string | null,
  items: readonly T[], columns: readonly TaskColumn[], blocked: boolean): TaskChange<T> | null {
  if (blocked || item.disabled || !columns.some(column => column.id === status && (!column.disabled || item.status === status))) return null;
  const siblings = items.filter(candidate => candidate.status === status && candidate.id !== item.id);
  if (beforeId !== null && !siblings.some(candidate => candidate.id === beforeId)) return null;
  const current = items.filter(candidate => candidate.status === item.status);
  const index = current.findIndex(candidate => candidate.id === item.id);
  if (index < 0) return null;
  if (item.status === status && (current[index + 1]?.id ?? null) === beforeId) return null;
  return { kind: "move", item, status, beforeId };
}
