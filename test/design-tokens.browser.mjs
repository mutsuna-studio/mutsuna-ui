import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { chromium } from "playwright";
import { themeTemplates } from "../dist/theme/theme.js";
import { motionPresets, motionTokens } from "../dist/motion/index.js";

test("theme appearances render identically before and after token migration", async () => {
  const before = JSON.parse(await readFile(new URL("./fixtures/theme-before-tokens.json", import.meta.url), "utf8"));
  // Browser resolves light-dark() and converts both legacy HSL and canonical sRGB
  // to the same canvas color space. This tests rendering, not our converter twice.
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const differences = await page.evaluate(({ current, previous }) => {
      const element = document.createElement("span");
      document.body.append(element);
      const context = document.createElement("canvas").getContext("2d");
      const render = (value, name, mode) => {
        element.style.cssText = `color-scheme: ${mode}`;
        if (name.startsWith("--theme-font-")) {
          element.style.fontFamily = value;
          return getComputedStyle(element).fontFamily.replaceAll('"', "");
        }
        if (name === "--radius") {
          element.style.borderRadius = value;
          return getComputedStyle(element).borderRadius;
        }
        if (!CSS.supports("color", value)) throw new Error(`Invalid generated color: ${value}`);
        element.style.color = value;
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = getComputedStyle(element).color;
        context.fillRect(0, 0, 1, 1);
        return [...context.getImageData(0, 0, 1, 1).data].join(",");
      };
      const differences = [];
      for (const [index, theme] of current.entries()) {
        for (const [name, value] of Object.entries(theme.appearance ?? {})) {
          for (const mode of ["light", "dark"]) {
            const a = render(value, name, mode);
            const b = render(previous[index].appearance[name], name, mode);
            if (a !== b) differences.push({ theme: theme.key, name, mode, actual: a, expected: b });
          }
        }
      }
      return differences;
    }, { current: themeTemplates, previous: before.templates });
    assert.deepEqual(differences, []);
  } finally {
    await browser.close();
  }
});

test("standalone token CSS resolves motion without Tailwind and respects the OS motion preference", async () => {
  const css = await readFile(new URL("../src/lib/tokens.css", import.meta.url), "utf8");
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setContent(`<style>${css}</style><div id="sample" style="transition: transform var(--motion-duration-reorder) var(--motion-easing-reorder)"></div>`);
    const timing = () => page.locator("#sample").evaluate(element => ({ duration: getComputedStyle(element).transitionDuration, easing: getComputedStyle(element).transitionTimingFunction }));
    const actual = await timing();
    assert.equal(actual.duration, `${motionPresets.reorder.duration / 1000}s`);
    // Computed CSS serializes cubic-bezier coordinates to six significant digits.
    const coordinates = actual.easing.match(/-?\d*\.?\d+/g).map(Number);
    assert.equal(coordinates.length, 4);
    coordinates.forEach((value, i) => assert.ok(Math.abs(value - motionTokens.easing.reorder[i]) < 1e-6));
    await page.emulateMedia({ reducedMotion: "reduce" });
    assert.equal((await timing()).duration, "0s");
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--motion-distance-navigation").trim()), "0px");
  } finally { await browser.close(); }
});
