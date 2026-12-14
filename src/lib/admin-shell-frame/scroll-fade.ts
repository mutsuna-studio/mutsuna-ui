export type ScrollFade = "both" | "top" | "bottom" | "none";

export interface ScrollEdge {
  target: HTMLElement;
  fadeLeft: number;
  fadeTop: number;
  top: number;
  width: number;
  height: number;
  /** Independent of focus suppression of the visual fade. */
  remaining: number;
  start: number;
  end: number;
}

// Measure the actual workspace, never the outer frame or its header/footer.
export function observeScrollEdges(root: HTMLElement, render: (edges: ScrollEdge[]) => void) {
  let frame = 0;
  let ports: HTMLElement[] = [];
  let observed = new Set<HTMLElement>();
  const resize = new ResizeObserver(refresh);

  function refresh() {
    const next = new Set<HTMLElement>([root]);
    ports = [];
    function visit(node: HTMLElement) {
      if (node.matches("input, textarea, select, [data-slot=admin-shell-content], [data-slot=admin-shell-fade]")) return;
      const style = getComputedStyle(node);
      if (style.position === "fixed" || style.display === "none") return;
      if (/^(auto|scroll|overlay)$/.test(style.overflowY)) {
        next.add(node);
        for (const child of node.children) if (child instanceof HTMLElement) next.add(child);
        ports.push(node);
        if (node.scrollHeight > node.clientHeight) return;
      }
      for (const child of node.children) if (child instanceof HTMLElement) visit(child);
    }
    for (const child of root.children) if (child instanceof HTMLElement) visit(child);
    for (const el of observed) if (!next.has(el)) resize.unobserve(el);
    for (const el of next) if (!observed.has(el)) resize.observe(el);
    observed = next;
    measure();
  }

  function measure() {
    const bounds = root.getBoundingClientRect();
    // Keep the frame static so absolutely positioned workspace children
    // cannot extend its scroll range during fragment navigation.
    const host = getComputedStyle(root).position === "static" ? root.offsetParent ?? root : root;
    const origin = host.getBoundingClientRect();
    const edges: ScrollEdge[] = [];
    for (const target of ports) {
      const range = target.scrollHeight - target.clientHeight;
      if (range <= 0 || !target.clientHeight || !target.clientWidth) continue;
      const rect = target.getBoundingClientRect();
      const distance = Math.min(48, target.clientHeight * 0.15);
      const depth = (remaining: number) => remaining < 1 ? 0 : Math.min(1, remaining / distance);
      const active = root.ownerDocument.activeElement;
      const focused = active && active !== target && target.contains(active) && active.matches(":focus-visible")
        ? active.getBoundingClientRect() : null;
      const fadeHeight = Math.min(56, target.clientHeight * 0.15);
      edges.push({
        target,
        fadeLeft: rect.left + target.clientLeft - origin.left - host.clientLeft,
        fadeTop: rect.top + target.clientTop - origin.top - host.clientTop,
        top: rect.top + target.clientTop - bounds.top - root.clientTop,
        width: target.clientWidth,
        height: target.clientHeight,
        remaining: Math.max(0, range - Math.max(0, target.scrollTop)),
        start: focused && focused.bottom > rect.top && focused.top < rect.top + fadeHeight ? 0 : depth(target.scrollTop),
        end: focused && focused.top < rect.bottom && focused.bottom > rect.bottom - fadeHeight ? 0 : depth(range - target.scrollTop),
      });
    }
    render(edges);
  }

  function schedule() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      refresh();
    });
  }

  const mutations = new MutationObserver(records => {
    if (frame || records.every(record => record.target instanceof Element &&
      (record.target.closest("[data-slot=admin-shell-fade]") || (record.target === root && record.attributeName === "style")))) return;
    schedule();
  });
  mutations.observe(root, { subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: ["class", "style", "hidden"] });
  root.addEventListener("scroll", measure, true);
  root.addEventListener("focusin", schedule);
  root.addEventListener("focusout", schedule);
  refresh();
  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    mutations.disconnect();
    root.removeEventListener("scroll", measure, true);
    root.removeEventListener("focusin", schedule);
    root.removeEventListener("focusout", schedule);
  };
}
