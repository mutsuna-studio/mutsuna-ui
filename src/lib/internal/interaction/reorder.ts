/** Insert a source immediately before an anchor (null means the end), without mutation. */
export function insertItemBefore<T>(items: readonly T[], sourceKey: string, beforeKey: string | null,
  getKey: (item: T) => string): T[] | null {
  const sourceIndex = items.findIndex(item => getKey(item) === sourceKey);
  if (sourceIndex < 0 || beforeKey === sourceKey) return null;
  const source = items[sourceIndex];
  const remaining = items.filter(item => getKey(item) !== sourceKey);
  const index = beforeKey === null ? remaining.length : remaining.findIndex(item => getKey(item) === beforeKey);
  if (index < 0) return null;
  remaining.splice(index, 0, source);
  return remaining.every((item, index) => item === items[index]) ? null : remaining;
}

/** Move an item to a target position while retaining locked items at their original indices. */
export function reorderItems<T>(items: readonly T[], sourceKey: string, targetKey: string,
  getKey: (item: T) => string, isLocked: (item: T) => boolean): T[] | null {
  const sourceIndex = items.findIndex(item => getKey(item) === sourceKey);
  const targetIndex = items.findIndex(item => getKey(item) === targetKey);
  if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex || isLocked(items[sourceIndex])) return null;
  const beforeKey = sourceIndex < targetIndex
    ? targetIndex + 1 < items.length ? getKey(items[targetIndex + 1]) : null
    : targetKey;
  const candidate = insertItemBefore(items, sourceKey, beforeKey, getKey);
  if (!candidate) return null;
  const movable = candidate.filter(item => !isLocked(item));
  let index = 0;
  const result = items.map(item => isLocked(item) ? item : movable[index++]);
  return result.every((item, i) => item === items[i]) ? null : result;
}
