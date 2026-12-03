const dragExcludedSelector = [
  "input", "textarea", "select", "button", "a[href]", "label", "summary",
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex="-1"])',
  ...["button", "link", "textbox", "combobox", "checkbox", "radio", "switch", "slider", "spinbutton", "listbox", "option", "menuitem", "tab"].map(role => `[role="${role}"]`),
  "[data-sortable-no-drag]",
].join(",");

/** Interactive descendants keep their native input, selection and drag behavior. */
export function isItemDragExcluded(target: EventTarget | null, item: HTMLElement): boolean {
  const element = target instanceof Element ? target : target instanceof Node ? target.parentElement : null;
  if (!element || element.closest('[data-slot="sortable-list-item"]') !== item) return true;
  const excluded = element.closest(dragExcludedSelector);
  return excluded !== null && item.contains(excluded);
}

/** Strict boundaries preserve the existing sortable-list swapThreshold contract. */
export function crossesSwapThreshold(pointerY: number, bounds: { top: number; bottom: number; height: number }, movingDown: boolean, threshold: number): boolean {
  return movingDown
    ? pointerY > bounds.top + bounds.height * threshold
    : pointerY < bounds.bottom - bounds.height * threshold;
}
