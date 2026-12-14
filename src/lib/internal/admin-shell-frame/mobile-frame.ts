import type { ScrollEdge } from "../../admin-shell-frame/scroll-fade.js";

// A paused additive effect preserves the workspace's own responsive padding.
// Compensate for the extra viewport height so reaching the end never moves it.
export function createMobileFrame(root: HTMLElement) {
  const padding = new Map<HTMLElement, Animation>();
  let progress = 0;

  function reset() {
    for (const effect of padding.values()) effect.cancel();
    padding.clear();
    root.removeAttribute("data-mobile-frame");
    root.style.removeProperty("--admin-shell-open");
    progress = 0;
  }

  function update(edges: ScrollEdge[]) {
    const bottom = root.clientHeight;
    const targets = edges.filter(edge => Math.abs(edge.top + edge.height - bottom) <= 1);
    const open = Math.min(1, Math.max(0, ...targets.map(edge => edge.remaining)) / 48);
    if (!open) {
      if (progress) reset();
      return;
    }

    for (const [node, effect] of padding) {
      if (!targets.some(edge => edge.target === node)) {
        effect.cancel();
        padding.delete(node);
      }
    }
    for (const { target } of targets) {
      let effect = padding.get(target);
      if (!effect) {
        effect = target.animate([{ paddingBottom: "0px" }, { paddingBottom: "8px" }], {
          duration: 1, fill: "both", composite: "add",
        });
        effect.pause();
        padding.set(target, effect);
      }
      if (effect.currentTime !== open) effect.currentTime = open;
    }
    if (progress !== open) {
      root.style.setProperty("--admin-shell-open", String(open));
      root.setAttribute("data-mobile-frame", "adaptive");
      progress = open;
    }
  }
  return { update, destroy: reset };
}
