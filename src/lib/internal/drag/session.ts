/** Native drag feedback shared by sortable items and board cards. No DOM work at module evaluation. */
export function createDragPreview({ slot, axis = "both", lockHeight = false }: {
  slot: string;
  axis?: "y" | "both";
  lockHeight?: boolean;
}) {
  let preview: HTMLElement | null = null;
  let placeholder: HTMLElement | null = null;
  let view: Window | null = null;
  let frame: number | null = null;
  let originX = 0;
  let originY = 0;
  let nextX = 0;
  let nextY = 0;

  function end() {
    if (frame !== null) view?.cancelAnimationFrame(frame);
    frame = null;
    preview?.remove();
    placeholder?.remove();
    preview = null;
    placeholder = null;
    view = null;
  }

  function start(source: HTMLElement, event: { clientX?: number; clientY: number; dataTransfer?: DataTransfer | null }): boolean {
    end();
    const document = source.ownerDocument;
    view = document.defaultView;
    if (!view) return false;
    const bounds = source.getBoundingClientRect();
    originX = event.clientX ?? 0;
    originY = event.clientY;
    nextX = nextY = 0;
    preview = source.cloneNode(true) as HTMLElement;
    preview.dataset.slot = `${slot}-drag-preview`;
    preview.inert = true;
    preview.setAttribute("aria-hidden", "true");
    preview.removeAttribute("id");
    preview.removeAttribute("name");
    preview.removeAttribute("form");
    for (const node of preview.querySelectorAll("[id], [name], [form]")) {
      node.removeAttribute("id");
      node.removeAttribute("name");
      node.removeAttribute("form");
    }
    Object.assign(preview.style, {
      position: "fixed", zIndex: "100", pointerEvents: "none", margin: "0",
      width: `${bounds.width}px`,
      ...(lockHeight ? { height: `${bounds.height}px` } : {}),
      left: `${bounds.left}px`, top: `${bounds.top}px`,
      borderColor: "var(--primary)", background: "var(--card)",
      boxShadow: "0 16px 32px color-mix(in srgb, black 22%, transparent)",
      opacity: "0.94", transform: "translate3d(0, 0, 0) rotate(1deg)",
      willChange: "transform", contain: "layout paint",
    });
    document.body.append(preview);
    if (event.dataTransfer) {
      placeholder = document.createElement("div");
      placeholder.dataset.slot = `${slot}-drag-image-placeholder`;
      Object.assign(placeholder.style, { position: "fixed", left: "-10000px", top: "-10000px", width: "1px", height: "1px", opacity: "0" });
      document.body.append(placeholder);
      event.dataTransfer.setDragImage(placeholder, 0, 0);
    }
    return true;
  }

  function move(event: { clientX?: number; clientY: number }) {
    if (!preview || !view) return;
    nextX = axis === "y" ? 0 : (event.clientX ?? originX) - originX;
    nextY = event.clientY - originY;
    if (frame !== null) return;
    frame = view.requestAnimationFrame(() => {
      frame = null;
      if (preview) preview.style.transform = `translate3d(${nextX}px, ${nextY}px, 0) rotate(1deg)`;
    });
  }

  return { start, move, clear: end };
}

/** Embedded controls keep their native interaction when their enclosing card is draggable. */
export function isDragControl(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest('button, a, input, select, textarea, summary, [contenteditable]:not([contenteditable="false"]), [role="button"], [role="checkbox"], [role="combobox"], [data-no-drag]'));
}
