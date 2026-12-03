import assert from "node:assert/strict";

export async function verifyMotion(page) {
  const scope = page.getByRole("region", { name: "Motion verification", exact: true });
  const list = scope.locator('[data-slot="sortable-list"]');
  const order = () => list.locator('[data-sortable-key]').evaluateAll(rows => rows.map(row => row.dataset.sortableKey));
  const allStopped = () => list.evaluate(el => Array.from(el.children).every(row => row.getAnimations().length === 0));
  const down = scope.getByRole("button", { name: "down motion-a", exact: true });
  try {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    assert.equal(await scope.getByRole("status", { name: "Motion default" }).textContent(), "200");
    await down.focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => Array.from(document.querySelectorAll('[aria-label="Motion verification"] [data-sortable-key]')).some(row => row.getAnimations().some(animation => animation.effect.getTiming().duration === 900)));
    assert.deepEqual(await order(), ["motion-b", "motion-fixed", "motion-a", "motion-c"]);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForFunction(() => Array.from(document.querySelectorAll('[aria-label="Motion verification"] [data-sortable-key]')).every(row => row.getAnimations().length === 0));
    assert.equal(await down.evaluate(el => document.activeElement === el), true, "preference changes retain keyboard focus");
    const reducedDuration = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--motion-duration-content").trim());
    assert.match(reducedDuration, /^0(?:ms|s)$/, "development and minified CSS both resolve to zero duration");
    await scope.getByRole("button", { name: "up motion-a", exact: true }).press("Enter");
    assert.deepEqual(await order(), ["motion-a", "motion-fixed", "motion-b", "motion-c"]);
    assert.equal(await allStopped(), true, "reduced motion prevents subsequent row animations");

    await page.emulateMedia({ reducedMotion: "no-preference" });
    await scope.getByRole("button", { name: "Open motion dialog", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Motion height", exact: true });
    await dialog.waitFor();
    await page.waitForFunction(() => document.querySelector('[role="dialog"]')?.getAnimations().length === 0);
    const toggle = dialog.getByRole("button", { name: "Toggle motion content", exact: true });
    await toggle.click();
    await page.waitForFunction(() => document.querySelector('[role="dialog"]')?.getAnimations().some(animation => animation.effect.getTiming().duration === 900));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForFunction(() => document.querySelector('[role="dialog"]')?.getAnimations().length === 0);
    assert.equal(await dialog.evaluate(el => el.style.height), "", "stopping height motion leaves natural layout");
    assert.equal(await dialog.getByTestId("motion-extra").isVisible(), true);
    await toggle.click();
    await page.waitForTimeout(50);
    assert.equal(await dialog.evaluate(el => el.getAnimations().length), 0);
    await dialog.getByRole("button", { name: "Close motion dialog", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });
    console.log("Astro motion: public defaults, scoped CSS duration, live reduced-motion cancellation, focus, fixed order, natural dialog height and instant subsequent updates passed");
  } finally {
    await page.emulateMedia({ reducedMotion: "no-preference" });
  }
}
