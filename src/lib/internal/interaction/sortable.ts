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

/** Shared native/touch presentation; identity, locking and commits stay in SortableList. */
export function createNativeDragPreview() {
  let preview: HTMLElement | null = null;
  let placeholder: HTMLElement | null = null;
  let offsetY = 0;
  let originTop = 0;
  let nextY = 0;
  let frame: number | null = null;

  function clear() {
    if (frame !== null) window.cancelAnimationFrame(frame);
    frame = null;
    preview?.remove();
    preview = null;
    placeholder?.remove();
    placeholder = null;
  }

  return {
    start(source: HTMLElement, event: { clientY: number; dataTransfer?: DataTransfer | null }) {
      clear();
      const bounds = source.getBoundingClientRect();
      preview = source.cloneNode(true) as HTMLElement;
      preview.dataset.slot = "sortable-list-drag-preview";
      preview.setAttribute("aria-hidden", "true");
      preview.inert = true;
      preview.style.width = `${bounds.width}px`;
      preview.style.left = `${bounds.left}px`;
      preview.style.top = `${bounds.top}px`;
      offsetY = event.clientY - bounds.top;
      originTop = bounds.top;
      nextY = bounds.top;
      document.body.append(preview);

      if (event.dataTransfer) {
        placeholder = document.createElement("div");
        placeholder.dataset.slot = "sortable-list-drag-image-placeholder";
        document.body.append(placeholder);
        event.dataTransfer.setDragImage(placeholder, 0, 0);
      }
    },
    move(event: { clientY: number }) {
      if (preview === null) return;
      nextY = event.clientY - offsetY;
      if (frame !== null) return;
      frame = window.requestAnimationFrame(() => {
        frame = null;
        if (preview === null) return;
        preview.style.transform = `translate3d(0, ${nextY - originTop}px, 0) rotate(1deg)`;
      });
    },
    clear,
  };
}

/** Strict boundaries preserve the existing sortable-list swapThreshold contract. */
export function crossesSwapThreshold(pointerY: number, bounds: { top: number; bottom: number; height: number }, movingDown: boolean, threshold: number): boolean {
  return movingDown
    ? pointerY > bounds.top + bounds.height * threshold
    : pointerY < bounds.bottom - bounds.height * threshold;
}
