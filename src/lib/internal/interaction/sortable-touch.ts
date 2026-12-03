/**
 * Touch adapter referencing @dnd-kit/dom 0.5.1 PointerSensor.ts:
 * early non-passive touchmove binding, prevent scrolling only after activation,
 * suppress competing native drag/context menus, and clean up on cancellation.
 * Copyright (c) 2021, Claudéric Demers — MIT; see package LICENSE.
 * Svelte state, reordering and announcements remain with SortableList.
 */
import { createDelayConstraint } from "./dnd-kit/delay.js";
import { clientPoint, type Point } from "./geometry.js";

/** Scroll the nearest eligible container, then its ancestors, at the vertical edge. */
function scrollAtTouchEdge(source: HTMLElement, point: Point, step: number): boolean {
  const document = source.ownerDocument;
  const viewport = document.defaultView!;
  const scrollingElement = document.scrollingElement;
  for (let element: Element | null = source.parentElement; element; element = element.parentElement) {
    const page = element === scrollingElement;
    if (!page && !/(auto|scroll|overlay)/.test(viewport.getComputedStyle(element).overflowY)) continue;
    if (element.scrollHeight <= element.clientHeight) continue;
    const rect = page ? { top: 0, bottom: viewport.innerHeight, left: 0, right: viewport.innerWidth } : element.getBoundingClientRect();
    if (point.x < rect.left || point.x > rect.right) continue;
    const top = Math.max(0, rect.top), bottom = Math.min(viewport.innerHeight, rect.bottom);
    const edge = Math.min(48, (bottom - top) / 3);
    if (edge <= 0) continue;
    const amount = point.y < top + edge
      ? -Math.min(1, (top + edge - point.y) / edge) * step
      : point.y > bottom - edge ? Math.min(1, (point.y - bottom + edge) / edge) * step : 0;
    const before = element.scrollTop;
    element.scrollTop += amount;
    if (element.scrollTop !== before) return true;
  }
  return false;
}

export function createSortableTouchDrag(options: {
  onStart: (source: HTMLElement, point: Point) => boolean;
  onMove: (source: HTMLElement, point: Point) => void;
  onEnd: (cancelled: boolean) => void;
}) {
  let source: HTMLElement | null = null;
  let identifier: number | null = null;
  let point: Point = { x: 0, y: 0 };
  let active = false;
  let frame: number | null = null;
  let lastFrame = 0;
  let suppressClickUntil = 0;
  let clickScope: Element | null = null;
  const delay = createDelayConstraint({ delay: 350, tolerance: 8, onActivate() {
    if (!source?.isConnected || !options.onStart(source, point)) { finish(true); return; }
    active = true;
    source.ownerDocument.getSelection()?.removeAllRanges();
    lastFrame = 0;
    frame = requestAnimationFrame(scroll);
  } });

  function finish(cancelled: boolean) {
    delay.cancel();
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    const wasActive = active;
    if (wasActive) {
      clickScope = source?.closest('[data-slot="sortable-list"]') ?? null;
      suppressClickUntil = performance.now() + 400;
    }
    active = false;
    source = null;
    identifier = null;
    if (wasActive) options.onEnd(cancelled);
  }

  function scroll(time: number) {
    frame = null;
    if (!source?.isConnected) { finish(true); return; }
    const step = Math.min(2, lastFrame ? (time - lastFrame) / 16.67 : 1) * 12;
    lastFrame = time;
    if (scrollAtTouchEdge(source, point, step)) options.onMove(source, point);
    if (active) frame = requestAnimationFrame(scroll);
  }

  function move(event: TouchEvent) {
    if (!source) return;
    const touch = Array.from(event.touches).find(touch => touch.identifier === identifier);
    if (event.touches.length !== 1 || !touch) { finish(true); return; }
    point = clientPoint(touch);
    if (!active) {
      if (delay.move(point)) finish(true);
      return;
    }
    // Once the browser has claimed a scroll, do not compete with it.
    if (!event.cancelable) { finish(true); return; }
    event.preventDefault();
    options.onMove(source, point);
  }

  return {
    get tracking() { return source !== null; },
    start(event: TouchEvent, element: HTMLElement) {
      if (source || event.defaultPrevented || event.touches.length !== 1) return;
      source = element;
      identifier = event.touches[0].identifier;
      point = clientPoint(event.touches[0]);
      delay.begin(point);
    },
    cancel: () => finish(true),
    /** Bind before the first touch so Safari can cancel touchmove after a hold. */
    mount() {
      const controller = new AbortController();
      const { signal } = controller;
      window.addEventListener("touchmove", move, { passive: false, signal });
      window.addEventListener("touchend", event => {
        if (!source || !Array.from(event.changedTouches).some(touch => touch.identifier === identifier)) return;
        if (active && event.cancelable) event.preventDefault();
        finish(false);
      }, { passive: false, signal });
      window.addEventListener("touchcancel", () => finish(true), { signal });
      window.addEventListener("touchstart", event => {
        suppressClickUntil = 0;
        if (source && event.touches.length !== 1) finish(true);
      }, { capture: true, passive: true, signal });
      window.addEventListener("pointerdown", () => {
        if (!source) suppressClickUntil = 0;
      }, { capture: true, signal });
      window.addEventListener("scroll", () => { if (source && !active) finish(true); }, { capture: true, passive: true, signal });
      window.addEventListener("blur", () => finish(true), { signal });
      document.addEventListener("visibilitychange", () => { if (document.hidden) finish(true); }, { signal });
      window.addEventListener("keydown", event => {
        if (source && event.key === "Escape") { event.preventDefault(); finish(true); }
      }, { signal });
      window.addEventListener("contextmenu", event => {
        if (source && event.target instanceof Node && source.contains(event.target)) event.preventDefault();
      }, { capture: true, signal });
      window.addEventListener("click", event => {
        if (performance.now() >= suppressClickUntil || event.detail === 0) return;
        if (event.target === document.body || event.target instanceof Node && clickScope?.contains(event.target)) {
          event.preventDefault();
          event.stopPropagation();
        }
      }, { capture: true, signal });
      return () => { controller.abort(); finish(true); };
    },
  };
}
