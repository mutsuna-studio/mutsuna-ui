<script lang="ts" generics="T">
import { motionFlip } from "../internal/motion/flip.js";
import { createMotionController } from "../internal/motion/controller.js";
import { motionTokens } from "../motion/index.js";
import { getMotionOptions } from "../internal/motion/options.js";
import { onDestroy, onMount, tick, type Snippet } from "svelte";
import type { HTMLAttributes } from "svelte/elements";
import { cn } from "../utils.js";
import { createNativeDragPreview, crossesSwapThreshold, isItemDragExcluded } from "../internal/interaction/sortable.js";
import { reorderItems } from "../internal/interaction/reorder.js";
import { createSortableTouchDrag } from "../internal/interaction/sortable-touch.js";
import type { Point } from "../internal/interaction/geometry.js";
import type { SortableListControls } from "./types.js";

type Props = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  items?: T[];
  getKey: (item: T) => string;
  getLabel?: (item: T) => string;
  isLocked?: (item: T) => boolean;
  itemClass?: string;
  /** Drag from the handle, or from non-interactive item content. */
  dragArea?: "handle" | "item";
  swapThreshold?: number;
  animationDuration?: number;
  onReorder?: (items: T[]) => void;
  children: Snippet<[item: T, index: number, controls: SortableListControls]>;
};

let {
  items = $bindable<T[]>([]),
  getKey,
  getLabel = getKey,
  isLocked = () => false,
  itemClass,
  dragArea = "handle",
  swapThreshold = 1 / 3,
  animationDuration,
  onReorder,
  children,
  class: className,
  ...restProps
}: Props = $props();

let draggedKey = $state<string | null>(null);
let movedKeys = $state<readonly string[]>([]);
let announcement = $state("");
const dragPreview = createNativeDragPreview();
let movedKeysTimer: number | null = null;
let listElement: HTMLDivElement;
let guardedItem: { element: HTMLElement; key: string } | null = null;
let touchActive = $state(false);
let reducedMotion = $state(false);
const motion = createMotionController();
let touchOriginalKeys: string[] = [];
const touchDrag = createSortableTouchDrag({
  onStart(source, point) {
    const key = source.dataset.sortableKey;
    const item = items.find(item => getKey(item) === key);
    if (draggedKey !== null || item === undefined || isLocked(item)) return false;
    touchOriginalKeys = items.map(getKey);
    dragPreview.start(source, { clientY: point.y });
    draggedKey = getKey(item);
    touchActive = true;
    announcement = `「${getLabel(item)}」の移動を開始しました。`;
    return true;
  },
  onMove(source, point) {
    const item = items.find(item => getKey(item) === draggedKey);
    if (item === undefined || isLocked(item)) { touchDrag.cancel(); return; }
    dragPreview.move({ clientY: point.y });
    moveTouchItem(source, point);
  },
  onEnd(cancelled) {
    const item = items.find(item => getKey(item) === draggedKey);
    if (cancelled) {
      // Use current records so edits made during a drag survive cancellation.
      const current = new Map(items.map(item => [getKey(item), item]));
      if (current.size === touchOriginalKeys.length && touchOriginalKeys.every(key => current.has(key))) {
        const restored = touchOriginalKeys.map(key => current.get(key)!);
        if (restored.some((item, index) => item !== items[index])) commitItems(restored);
      }
      announcement = "並べ替えをキャンセルしました。";
    } else if (item !== undefined) {
      announcement = `「${getLabel(item)}」を${items.indexOf(item) + 1}番目に移動しました。`;
    }
    touchOriginalKeys = [];
    touchActive = false;
    endDrag();
  },
});

onMount(() => touchDrag.mount());
onMount(() => motion.mount(value => {
  reducedMotion = value;
  if (value) {
    movedKeys = [];
    if (movedKeysTimer !== null) window.clearTimeout(movedKeysTimer);
    movedKeysTimer = null;
  }
}));

let normalizedSwapThreshold = $derived(Math.min(0.9, Math.max(0.1, swapThreshold)));

onDestroy(() => {
  touchDrag.cancel();
  motion.destroy();
  restoreItemDraggable();
  dragPreview.clear();
  if (movedKeysTimer !== null) window.clearTimeout(movedKeysTimer);
});

function commitItems(nextItems: T[]): void {
  items = nextItems;
  onReorder?.(nextItems);
}

function restoreItemDraggable(): void {
  const guarded = guardedItem;
  if (!guarded) return;
  guardedItem = null;
  const item = items.find(item => getKey(item) === guarded.key);
  guarded.element.draggable = dragArea === "item" && item !== undefined && !isLocked(item);
}

function prepareItemDrag(event: PointerEvent, item: T): void {
  restoreItemDraggable();
  if (dragArea !== "item") return;
  const element = event.currentTarget as HTMLElement;
  guardedItem = { element, key: getKey(item) };
  // Change the DOM property before the browser's default mouse action, so text
  // selection and editing inside controls are not captured by a draggable ancestor.
  element.draggable = !isLocked(item) && !event.altKey && !isItemDragExcluded(event.target, element);
}

function startItemDrag(event: DragEvent, item: T): void {
  if (touchDrag.tracking) { event.preventDefault(); return; }
  const element = event.currentTarget as HTMLElement;
  // A handle may already have started this same bubbling native drag.
  if (draggedKey !== null || dragArea !== "item" || !element.draggable || isItemDragExcluded(event.target, element)) return;
  startDrag(event, item);
}

function startDrag(event: DragEvent, item: T): void {
  if (touchDrag.tracking) { event.preventDefault(); return; }
  if (isLocked(item)) { event.preventDefault(); return; }
  const sourceElement = (event.currentTarget as HTMLElement).closest<HTMLElement>("[data-slot=sortable-list-item]");
  if (sourceElement === null || event.dataTransfer === null) return;

  draggedKey = getKey(item);
  // Keep the source's visibility during dragstart; hiding it aborts native dragging.
  // The row uses opacity so its layout and the browser's drag source remain intact.
  event.dataTransfer.setData("text/plain", draggedKey);
  event.dataTransfer.effectAllowed = "move";

  dragPreview.start(sourceElement, event);
}

function startTouchDrag(event: TouchEvent, item: T, handle = false): void {
  if (isLocked(item) || draggedKey !== null || (!handle && dragArea !== "item")) return;
  const element = (event.currentTarget as HTMLElement).closest<HTMLElement>('[data-slot="sortable-list-item"]');
  if (!element || !handle && isItemDragExcluded(event.target, element)) return;
  touchDrag.start(event, element);
}

function moveTouchItem(source: HTMLElement, point: Point): void {
  const list = source.parentElement;
  if (!list) return;
  const bounds = list.getBoundingClientRect();
  if (point.x < bounds.left || point.x > bounds.right) return;
  for (const element of Array.from(list.children)) {
    if (!(element instanceof HTMLElement) || element.dataset.slot !== "sortable-list-item") continue;
    const rect = element.getBoundingClientRect();
    if (point.y < rect.top || point.y > rect.bottom) continue;
    const target = items.find(item => getKey(item) === element.dataset.sortableKey);
    if (target !== undefined) moveDraggedItem(target, point.y, element);
    break;
  }
}

function endDrag(): void {
  draggedKey = null;
  dragPreview.clear();
  restoreItemDraggable();
}

function moveDraggedItem(targetItem: T, pointerY: number, targetElement: HTMLElement): void {
  if (draggedKey === null) return;
  const sourceIndex = items.findIndex((item) => getKey(item) === draggedKey);
  const targetIndex = items.findIndex((item) => getKey(item) === getKey(targetItem));
  if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return;

  const targetBounds = targetElement.getBoundingClientRect();
  const movingDown = sourceIndex < targetIndex;
  if (!crossesSwapThreshold(pointerY, targetBounds, movingDown, normalizedSwapThreshold)) return;

  const reordered = reorderItems(items, draggedKey, getKey(targetItem), getKey, isLocked);
  if (reordered) commitItems(reordered);
}

function moveItem(item: T, offset: -1 | 1): void {
  if (isLocked(item)) return;
  const movableItems = items.filter((candidate) => !isLocked(candidate));
  const sourceIndex = movableItems.findIndex((candidate) => getKey(candidate) === getKey(item));
  const targetIndex = sourceIndex + offset;
  if (sourceIndex < 0 || targetIndex < 0 || targetIndex >= movableItems.length) return;

  const targetItem = movableItems[targetIndex];
  const reordered = reorderItems(items, getKey(item), getKey(targetItem), getKey, isLocked);
  if (!reordered) return;
  const focused = document.activeElement;
  commitItems(reordered);
  void tick().then(() => {
    // Moving a keyed DOM node can drop focus in browsers without state-preserving moves.
    if (focused instanceof HTMLElement && focused.isConnected && !focused.matches(":disabled") && document.activeElement === document.body) {
      focused.focus({ preventScroll: true });
    }
  });
  markMoved([getKey(item), getKey(targetItem)]);
  announcement = `「${getLabel(item)}」を${targetIndex + 1}番目に移動しました。`;
}

function markMoved(keys: readonly string[]): void {
  movedKeys = keys;
  if (movedKeysTimer !== null) window.clearTimeout(movedKeysTimer);
  const rows = Array.from(listElement.children).filter((element): element is HTMLElement => element instanceof HTMLElement && keys.includes(element.dataset.sortableKey ?? ""));
  const duration = motion.reduced ? 0 : rows.length ? Math.max(...rows.map(element => getMotionOptions(element, "highlight").duration)) : motionTokens.duration.highlight;
  movedKeysTimer = window.setTimeout(() => {
    movedKeys = [];
    movedKeysTimer = null;
  }, duration);
}

function controlsFor(item: T): SortableListControls {
  const locked = isLocked(item);
  const movableItems = items.filter((candidate) => !isLocked(candidate));
  const movableIndex = movableItems.findIndex((candidate) => getKey(candidate) === getKey(item));
  return {
    dragHandleProps: {
      draggable: !locked,
      ondragstart: (event) => startDrag(event, item),
      ondragend: endDrag,
      ontouchstart: (event) => startTouchDrag(event, item, true),
    },
    canMoveUp: !locked && movableIndex > 0,
    canMoveDown: !locked && movableIndex >= 0 && movableIndex < movableItems.length - 1,
    moveUp: () => moveItem(item, -1),
    moveDown: () => moveItem(item, 1),
    locked,
  };
}

function handleWindowDragOver(event: DragEvent): void {
  if (draggedKey === null) return;
  event.preventDefault();
  dragPreview.move(event);
}

function handleItemDrop(event: DragEvent, targetItem: T): void {
  if (draggedKey === null) return;
  event.preventDefault();
  const sourceKey = draggedKey ?? event.dataTransfer?.getData("text/plain");
  const sourceItem = items.find((item) => getKey(item) === sourceKey);
  if (sourceItem !== undefined && sourceKey !== getKey(targetItem)) {
    announcement = `「${getLabel(sourceItem)}」を「${getLabel(targetItem)}」の位置へ移動しました。`;
  }
  endDrag();
}
</script>

<svelte:window ondragover={handleWindowDragOver} onpointerup={restoreItemDraggable} onpointercancel={restoreItemDraggable} onblur={restoreItemDraggable} />

<p class="sr-only" aria-live="polite">{announcement}</p>

<div bind:this={listElement} data-slot="sortable-list" class={cn(className)} role="list" {...restProps}>
  {#each items as item, index (getKey(item))}
    {@const key = getKey(item)}
    <div
      data-slot="sortable-list-item"
      data-sortable-key={key}
      data-sortable-drag-area={dragArea}
      data-sortable-touch-active={touchActive && draggedKey === key ? "true" : undefined}
      use:motion.track
      draggable={dragArea === "item" && !isLocked(item)}
      onpointerdowncapture={(event) => prepareItemDrag(event, item)}
      ontouchstart={(event) => startTouchDrag(event, item)}
      ondragstart={(event) => startItemDrag(event, item)}
      ondragend={endDrag}
      class={cn(itemClass, dragArea === "item" && !isLocked(item) && "sortable-list-item-draggable", draggedKey === key && "opacity-0", movedKeys.includes(key) && "sortable-list-item-moved")}
      role="listitem"
      animate:motionFlip={{ duration: touchActive || reducedMotion ? 0 : animationDuration }}
      ondragover={(event) => {
        if (draggedKey === null) return;
        event.preventDefault();
        if (draggedKey === key) return;
        moveDraggedItem(item, event.clientY, event.currentTarget as HTMLElement);
      }}
      ondrop={(event) => handleItemDrop(event, item)}
    >
      {@render children(item, index, controlsFor(item))}
    </div>
  {/each}
</div>

<style>
  .sortable-list-item-draggable { cursor: grab; }
  [data-sortable-touch-active="true"] { -webkit-touch-callout: none; user-select: none; }
  .sortable-list-item-draggable :global(:is(input, textarea, [contenteditable]:not([contenteditable="false"]), [data-sortable-no-drag])) { cursor: auto; user-select: text; }
  .sortable-list-item-draggable :global(:is(button, a[href], select, label, summary, [role="button"], [role="link"]):not([draggable="true"])) { cursor: pointer; }
  :global([data-slot="sortable-list-drag-preview"]) {
    position: fixed;
    z-index: 100;
    pointer-events: none;
    border-color: var(--primary);
    background: var(--card);
    box-shadow: 0 16px 32px color-mix(in srgb, black 22%, transparent);
    opacity: 0.94;
    transform: translate3d(0, 0, 0) rotate(1deg);
    will-change: transform;
    contain: layout paint;
  }

  :global([data-slot="sortable-list-drag-image-placeholder"]) {
    position: fixed;
    left: -10000px;
    top: -10000px;
    width: 1px;
    height: 1px;
    opacity: 0;
  }

  :global(.sortable-list-item-moved) {
    animation: sortable-list-item-moved var(--motion-duration-highlight, 700ms) var(--motion-easing-emphasized, cubic-bezier(0.16, 1, 0.3, 1));
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.sortable-list-item-moved) { animation: none; }
  }

  @keyframes sortable-list-item-moved {
    0% {
      border-color: var(--primary);
      background: color-mix(in srgb, var(--primary) 14%, transparent);
      box-shadow: 0 0 0 0 color-mix(in srgb, var(--primary) 28%, transparent);
    }
    55% {
      border-color: var(--primary);
      background: color-mix(in srgb, var(--primary) 8%, transparent);
      box-shadow: 0 0 0 6px color-mix(in srgb, var(--primary) 0%, transparent);
    }
    100% {
      border-color: inherit;
      background: transparent;
      box-shadow: none;
    }
  }
</style>
