import assert from "node:assert/strict";

/** Native drags exercise the gap, real layout changes and drop acceptance. */
export async function verifyTaskBoardDrag(page, board, options) {
  const viewport = page.viewportSize();
  try {
    // Keep all fixture cards on screen; auto-scrolling is a separate interaction.
    if (viewport) await page.setViewportSize({ width: viewport.width, height: Math.max(viewport.height, 1100) });
    await verifyAtViewport(page, board, options);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

async function verifyAtViewport(page, board, { id, targetStatus }) {
  const card = board.locator(`[data-task-id="${id}"]`);
  const sourceStatus = await card.evaluate(element => element.closest('[data-task-column]').dataset.taskColumn);
  const order = status => board.locator(`[data-task-column="${status}"] [data-task-id]`).evaluateAll(elements => elements.map(element => element.dataset.taskId));
  await board.evaluate(element => {
    element.dataset.observedDrops = "0";
    element.addEventListener("drop", () => { element.dataset.observedDrops = String(Number(element.dataset.observedDrops) + 1); });
  });

  async function dragTo(status, beforeId, { cancel = false, reduced = false } = {}) {
    const target = board.locator(`[data-task-column="${status}"]`);
    await board.evaluate(async element => {
      await Promise.all(element.getAnimations({ subtree: true }).map(animation => animation.finished.catch(() => {})));
    });
    await board.scrollIntoViewIfNeeded();
    await card.scrollIntoViewIfNeeded();
    const sourceBounds = await card.boundingBox();
    assert.equal(await card.getAttribute("draggable"), "true");
    const from = { x: sourceBounds.x + sourceBounds.width - 8, y: sourceBounds.y + sourceBounds.height / 2 };
    try {
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(from.x + 12, from.y + 12, { steps: 4 });
      await board.locator('[data-task-gap]').waitFor();
      const anchor = beforeId === null ? target.locator(`[data-task-id]:not([data-task-id="${id}"])`).last() : target.locator(`[data-task-id="${beforeId}"]`);
      const bounds = await anchor.count() ? await anchor.boundingBox() : await target.boundingBox();
      const to = { x: bounds.x + bounds.width / 2, y: beforeId === null && await anchor.count() ? bounds.y + bounds.height + 5 : bounds.y + 10 };
      await page.mouse.move(to.x, to.y, { steps: 8 });
      await page.mouse.move(to.x + 2, to.y + 2);
      const preview = page.locator('[data-slot="task-board-drag-preview"]');
      const gap = target.locator('[data-task-gap]');
      await gap.waitFor();
      assert.equal(await preview.getAttribute("aria-hidden"), "true");
      assert.equal(await preview.evaluate(element => element.inert), true);
      assert.equal(Math.round(await preview.evaluate(element => parseFloat(element.style.width))), Math.round(sourceBounds.width));
      assert.equal(Math.round(await gap.evaluate(element => element.offsetHeight)), Math.round(sourceBounds.height));
      assert.equal(await gap.evaluate((element, sourceId) => {
        let next = element.nextElementSibling;
        while (next?.getAttribute("data-task-id") === sourceId) next = next.nextElementSibling;
        return next?.getAttribute("data-task-id") ?? null;
      }, id), beforeId, "The gap shows the committed anchor");
      if (reduced) {
        assert.equal(await target.locator('[data-task-items]').evaluate(element => element.getAnimations({ subtree: true }).filter(animation => animation.playState === "running" && animation.effect?.getKeyframes().some(frame => "transform" in frame)).length), 0);
      }
      const drops = Number(await board.getAttribute("data-observed-drops"));
      if (cancel) await page.keyboard.press("Escape");
      await page.mouse.up();
      assert.equal(Number(await board.getAttribute("data-observed-drops")), drops + (cancel ? 0 : 1));
      assert.equal(await preview.count(), 0, "Preview is removed immediately");
      assert.equal(await board.locator('[data-task-gap]').count(), 0, "Insertion gap is cleared");
      if (!cancel) await target.locator(`[data-task-id="${id}"]`).waitFor();
    } finally {
      await page.mouse.up();
    }
  }

  const original = await order(sourceStatus);
  const next = original[original.indexOf(id) + 1] ?? null;
  await dragTo(sourceStatus, next);
  assert.deepEqual(await order(sourceStatus), original, "A drop at the same position is an accepted no-op");
  if (original.length > 1) {
    await dragTo(sourceStatus, null);
    assert.deepEqual(await order(sourceStatus), [...original.filter(key => key !== id), id]);
    const first = (await order(sourceStatus))[0];
    await dragTo(sourceStatus, first);
    assert.equal((await order(sourceStatus))[0], id);
  }
  const destination = (await order(targetStatus)).filter(key => key !== id);
  const beforeId = destination[1] ?? destination[0] ?? null;
  await dragTo(targetStatus, beforeId);
  const expected = [...destination];
  expected.splice(beforeId === null ? expected.length : expected.indexOf(beforeId), 0, id);
  assert.deepEqual(await order(targetStatus), expected, "Column and insertion position are applied together");
  const snapshot = await board.locator('[data-task-id]').evaluateAll(elements => elements.map(element => element.dataset.taskId));
  const cancelBefore = (await order(sourceStatus))[0] ?? null;
  await dragTo(sourceStatus, cancelBefore, { cancel: true });
  assert.deepEqual(await board.locator('[data-task-id]').evaluateAll(elements => elements.map(element => element.dataset.taskId)), snapshot);
  if (expected.indexOf(id) > 0) {
    const trigger = card.getByRole('button', { name: /の並び順$/ });
    await trigger.focus();
    await page.keyboard.press("Enter");
    await page.getByRole('menuitem', { name: "上へ移動" }).focus();
    await page.keyboard.press("Enter");
    const moved = [...expected];
    const index = moved.indexOf(id);
    moved.splice(index, 1);
    moved.splice(index - 1, 0, id);
    await page.waitForFunction(({ id }) => document.activeElement?.getAttribute('data-task-move') === id, { id });
    assert.deepEqual(await order(targetStatus), moved);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await dragTo(sourceStatus, cancelBefore, { cancel: true, reduced: true });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  console.log("TaskBoard: same-column order, positioned column moves, card-sized gaps, cancellation, keyboard/focus and reduced motion passed");
}
