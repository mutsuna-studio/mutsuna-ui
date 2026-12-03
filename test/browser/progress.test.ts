import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { Progress } from "@mutsuna/ui/progress";
import { render } from "./render.js";

test("exposes labeled native progress with a custom maximum", () => {
  const { getByRole } = render(Progress, { "aria-label": "Upload", value: 13, max: 20 });
  const bar = getByRole<HTMLProgressElement>("progressbar", { name: "Upload" });
  expect(bar.tagName).toBe("PROGRESS");
  expect(bar.position).toBe(0.65);
  expect(bar.tabIndex).toBe(-1);
  expect(bar.dataset.slot).toBe("progress");
});

test.each([8, 12])("rounds the fill at %ipx without shortening its center line", async (height) => {
  render(Progress, {
    "aria-label": "Upload",
    style: `width: 160px; height: ${height}px; --muted: white; --primary: black`,
    value: 50,
  });
  const base64 = await page.getByRole("progressbar", { name: "Upload" }).screenshot({
    save: false,
    scale: "css",
  });
  const image = new Image();
  image.src = `data:image/png;base64,${base64}`;
  await image.decode();
  const context = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
  context.drawImage(image, 0, 0);
  const redAt = (x: number, y: number) => context.getImageData(x, y, 1, 1).data[0];

  const end = Math.floor(image.width / 2);
  const center = Math.floor(image.height / 2);
  expect(redAt(end - 2, center)).toBeLessThan(30);
  expect(redAt(end + 2, center)).toBeGreaterThan(225);
  // The screenshot can include a partial pixel above the bar at fractional scales.
  const top = Array.from({ length: center + 1 }, (_, y) => y)
    .find((y) => redAt(Math.floor(end / 2), y) < 128)!;
  expect(redAt(end - 1, top) - redAt(end - 1, center)).toBeGreaterThan(64);
});

test.each([
  { value: 0, position: 0 },
  { value: -1, position: 0 },
  { value: 120, position: 1 },
  { value: null, position: -1 },
  { value: undefined, position: -1 },
  { value: Infinity, position: -1 },
])("renders value $value with native position $position", ({ value, position }) => {
  const { getByRole } = render(Progress, { "aria-label": "Upload", value, max: 0 });
  const bar = getByRole<HTMLProgressElement>("progressbar", { name: "Upload" });
  expect(bar.max).toBe(100);
  expect(bar.position).toBe(position);
  expect(bar.hasAttribute("value")).toBe(position >= 0);
});
