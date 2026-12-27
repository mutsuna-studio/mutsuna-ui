import { expect, test } from "vitest";
import { CustomerAvatar } from "@mutsuna/ui/avatar";
import { render } from "./render.js";

test("avatar shape changes the silhouette of the fallback and border, preserving the seed and size", () => {
  const circle = render(CustomerAvatar, { id: "same-user", name: "同じユーザー" }).getByRole("img");
  const rounded = render(CustomerAvatar, { id: "same-user", name: "同じユーザー", shape: "rounded" }).getByRole("img");
  const fallback = (element: Element) => element.querySelector('[data-slot="avatar-fallback"]')!;
  expect(getComputedStyle(fallback(circle)).backgroundImage).toBe(getComputedStyle(fallback(rounded)).backgroundImage);
  expect(circle.getBoundingClientRect().width).toBe(rounded.getBoundingClientRect().width);
  expect(getComputedStyle(circle).borderRadius).not.toBe(getComputedStyle(rounded).borderRadius);
  for (const avatar of [circle, rounded]) {
    expect(getComputedStyle(fallback(avatar)).borderRadius).toBe(getComputedStyle(avatar).borderRadius);
    expect(getComputedStyle(avatar, "::after").borderRadius).toBe(getComputedStyle(avatar).borderRadius);
  }
});

test("seeded avatars interpolate chromatic colors along an OKLCH arc in small steps", () => {
  const gradients = ["customer-1", "customer-2", "customer-10"].map((id) => {
    const avatar = render(CustomerAvatar, { id, name: id }).getByRole("img");
    const style = getComputedStyle(avatar.querySelector('[data-slot="avatar-fallback"]')!);
    expect(style.backgroundImage).toContain("in oklch");
    const arc = Number(style.getPropertyValue("--avatar-arc"));
    expect(Math.abs(arc)).toBeGreaterThanOrEqual(30);
    expect(Math.abs(arc)).toBeLessThanOrEqual(180);
    const stops = [...style.getPropertyValue("--avatar-stops").matchAll(/oklch\(([\d.]+) ([\d.]+) ([\d.]+)\) ([\d.]+)%/g)];
    expect(stops.length % 2).toBe(1);
    const speeds: number[] = [];
    expect(Number(stops[0][4])).toBe(0);
    expect(Number(stops[stops.length - 1][4])).toBe(100);
    const lab = (stop: RegExpMatchArray) => {
      const hue = Number(stop[3]) * Math.PI / 180;
      return [Number(stop[1]), Number(stop[2]) * Math.cos(hue), Number(stop[2]) * Math.sin(hue)];
    };
    let total = 0;
    for (let i = 1; i < stops.length; i++) {
      const delta = (Number(stops[i][3]) - Number(stops[i - 1][3]) + 540) % 360 - 180;
      expect(Math.abs(delta)).toBeLessThanOrEqual(12.01);
      const prev = lab(stops[i - 1]);
      const distance = Math.hypot(...lab(stops[i]).map((v, j) => v - prev[j]));
      const width = Number(stops[i][4]) - Number(stops[i - 1][4]);
      expect(width).toBeGreaterThan(0);
      speeds.push(distance / width);
      expect(Math.abs(Number(stops[i][2]) - Number(stops[i - 1][2]))).toBeLessThanOrEqual(0.0121);
      total += delta;
    }
    expect(Math.max(...speeds) / Math.min(...speeds)).toBeLessThan(1.03);
    expect(total).toBeCloseTo(arc);
    const chromas = stops.map(stop => Number(stop[2]));
    expect(Math.max(...chromas)).toBeGreaterThan(0.115);
    expect(new Set(chromas).size).toBeGreaterThan(2);
    return style.backgroundImage;
  });
  expect(gradients[0]).not.toBe(gradients[1]);
});

test("sequential customer IDs vary in hue, direction and color balance", () => {
  const angles = new Set<string>();
  const ranges = new Set<number>();
  const signs = new Set<number>();
  const sectors = new Set(Array.from({ length: 12 }, (_, index) => {
    const id = `customer-${index}`;
    const avatar = render(CustomerAvatar, { id, name: id }).getByRole("img");
    const style = getComputedStyle(avatar.querySelector('[data-slot="avatar-fallback"]')!);
    angles.add(style.getPropertyValue("--avatar-angle"));
    const arc = Number(style.getPropertyValue("--avatar-arc"));
    signs.add(Math.sign(arc));
    ranges.add([60, 120, 160, 181].findIndex(limit => Math.abs(arc) < limit));
    return Math.floor(Number(style.getPropertyValue("--avatar-hue")) / 60);
  }));
  expect(angles.size).toBeGreaterThanOrEqual(4);
  expect(ranges).toEqual(new Set([0, 1, 2, 3]));
  expect(signs.size).toBe(2);
  expect(sectors.size).toBeGreaterThanOrEqual(5);
});
