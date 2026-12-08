import { expect, test } from "vitest";
import { Badge } from "../../src/lib/badge/index.js";
import { render } from "./render.js";

for (const dark of [false, true]) {
  test(`shared selection colors distinguish primary badges and surfaces in ${dark ? "dark" : "light"} mode`, () => {
    document.documentElement.classList.toggle("dark", dark);
    const view = render(Badge, {});
    const badge = view.target.querySelector<HTMLElement>('[data-slot="badge"]')!;
    const text = document.createElement("strong");
    text.textContent = "公開中";
    badge.append(text);

    const customSurface = document.createElement("div");
    customSurface.className = "selection-on-primary";
    customSurface.style.cssText = "background-color: var(--primary); color: var(--primary-foreground)";
    customSurface.append(text.cloneNode(true));
    view.target.append(customSurface);

    const neutral = document.createElement("p");
    neutral.textContent = "通常のテキスト";
    view.target.append(neutral);

    const selection = document.getSelection()!;
    const range = document.createRange();
    range.selectNodeContents(text);
    selection.removeAllRanges();
    selection.addRange(range);
    try {
      expect(selection.toString()).toBe("公開中");
      const normal = getComputedStyle(badge);
      for (const target of [badge, text, customSurface, customSurface.firstElementChild!]) {
        const selected = getComputedStyle(target, "::selection");
        expect(selected.backgroundColor).toBe(normal.color);
        expect(selected.color).toBe(normal.backgroundColor);
      }
      const ordinary = getComputedStyle(neutral, "::selection");
      expect(ordinary.backgroundColor).toBe(normal.backgroundColor);
      expect(ordinary.color).toBe(normal.color);
    } finally {
      selection.removeAllRanges();
    }
  });
}
