import type { Snippet } from "svelte";

/** IDs must be unique. Status is consumer-defined; completion is independent of status. */
export interface TaskItem {
  id: string;
  title: string;
  status: string;
  completed?: boolean;
  description?: string;
  /** Display text; date parsing and timezone policy belong to the consumer. */
  dueLabel?: string;
  assignee?: string;
  /** Prevents completion, status and order changes, while allowing details to open. */
  disabled?: boolean;
}

export interface TaskColumn {
  id: string;
  label: string;
  /** Tasks remain visible in this column, but cannot move into it. */
  disabled?: boolean;
}

/** Requests only: apply changes to items in the consumer after validation/persistence. */
export type TaskChange<T extends TaskItem = TaskItem> =
  | { kind: "complete"; item: T; completed: boolean }
  | { kind: "status"; item: T; status: string }
  /** Move into a column immediately before another item; null appends to that column. */
  | { kind: "move"; item: T; status: string; beforeId: string | null };

export interface TaskListProps<T extends TaskItem = TaskItem> {
  items: readonly T[];
  /** Optional in lists. Non-empty columns show a status select instead of a completion checkbox. Required by TaskBoard. Column IDs must be unique. */
  columns?: readonly TaskColumn[];
  onItemChange?: (change: TaskChange<T>) => void;
  onItemOpen?: (item: T, context: { trigger: HTMLButtonElement }) => void;
  /** Additional consumer content; the built-in status select or completion checkbox remains available. */
  itemContent?: Snippet<[T]>;
  disabled?: boolean;
  readonly?: boolean;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  emptyLabel?: string;
  ariaLabel?: string;
  class?: string;
}

export interface TaskBoardProps<T extends TaskItem = TaskItem> extends Omit<TaskListProps<T>, "columns"> {
  columns: readonly TaskColumn[];
  /** Enables native drag/drop ordering within and between columns. The status select and ordering menu remain available on touch/keyboard. */
  draggable?: boolean;
  /** Tasks with a status absent from columns are displayed in a fallback column and can be assigned via the status select. */
  unassignedLabel?: string;
}
