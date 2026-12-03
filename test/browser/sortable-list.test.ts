import { expect, test, vi } from "vitest";
import { userEvent } from "storybook/test";
import SortableListInputProbe from "../fixtures/astro/svelte/src/components/SortableListInputProbe.svelte";
import { reactiveProps } from "./props.svelte.js";
import { render } from "./render.js";

function touch(element: Element, type: string, points = [{ x: 100, y: 100, id: 1 }]) {
  const touches = points.map(point => new Touch({ identifier: point.id, target: element, clientX: point.x, clientY: point.y }));
  element.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches, changedTouches: touches }));
}

test("whole-card drag guard protects nested controls and custom exclusion regions", async () => {
  const props = reactiveProps<{ dragArea: "handle" | "item" }>({ dragArea: "item" });
  const view = render(SortableListInputProbe, props);
  const row = view.target.querySelector<HTMLElement>('[data-sortable-key="a"]')!;
  const order = () => Array.from(view.target.querySelectorAll('[data-sortable-key]')).map(el => el.getAttribute("data-sortable-key"));
  for (const element of Array.from(row.querySelectorAll('input, textarea, select, button, a, [contenteditable], [role="button"], [data-sortable-no-drag]'))) {
    element.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }));
    expect(row.draggable).toBe(false);
    window.dispatchEvent(new PointerEvent("pointerup"));
    expect(row.draggable).toBe(true);
  }
  await userEvent.type(view.getByRole("textbox", { name: "name a" }), " updated");
  await userEvent.click(view.getByRole("button", { name: "action a" }));
  expect(view.getByRole("status", { name: "Sortable action count" }).textContent).toBe("1");
  expect(order()).toEqual(["a", "fixed", "b"]);
  props.dragArea = "handle";
  await expect.poll(() => row.draggable).toBe(false);
  expect((view.getByRole("button", { name: "handle a" }) as HTMLButtonElement).draggable).toBe(true);
});

test("touch holds on the default handle, Escape and blur release gestures and their timers", () => {
  const view = render(SortableListInputProbe, { dragArea: "handle" });
  const handle = view.getByRole("button", { name: "handle a" });
  const preview = () => document.querySelector('[data-slot="sortable-list-drag-preview"]');
  // A synthetic hold should not depend on runner load or queued browser scroll events.
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    touch(handle, "touchstart");
    vi.advanceTimersByTime(349);
    expect(preview()).toBeNull();
    vi.advanceTimersByTime(1);
    expect(preview()?.getAttribute("aria-hidden")).toBe("true");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(preview()).toBeNull();
    touch(handle, "touchstart");
    window.dispatchEvent(new Event("blur"));
    vi.advanceTimersByTime(350);
    expect(preview()).toBeNull();
    touch(handle, "touchstart");
    touch(handle, "touchstart", [{ x: 100, y: 100, id: 1 }, { x: 110, y: 110, id: 2 }]);
    vi.advanceTimersByTime(350);
    expect(preview()).toBeNull();
  } finally {
    vi.useRealTimers();
  }
});
