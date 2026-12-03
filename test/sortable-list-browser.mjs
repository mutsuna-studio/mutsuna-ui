import assert from "node:assert/strict";

/** Keyboard/focus, real mouse dragging and native DnD cleanup in the packed Astro consumer. */
export async function verifySortableList(page) {
  const items = page.locator('[data-slot="sortable-list"]').first();
  const order = () => items.locator('[data-sortable-key]').evaluateAll(elements => elements.map(element => element.dataset.sortableKey));
  const moveDown = items.getByRole("button", { name: "a down", exact: true });
  await moveDown.focus();
  await page.keyboard.press("Enter");
  assert.deepEqual(await order(), ["b", "fixed", "a", "c"]);
  await page.waitForFunction(() => document.activeElement?.textContent === "a down");
  assert.equal(await items.getByRole("button", { name: "drag fixed", exact: true }).isDisabled(), true);

  // Real mouse input must initiate a browser-owned drag and complete a drop.
  // Synthetic dragstart cannot detect an invisible source aborting native dragging.
  const source = items.getByRole("button", { name: "drag a", exact: true });
  const target = items.locator('[data-sortable-key="b"]');
  await items.evaluate(element => {
    for (const type of ["dragstart", "drop", "dragend"]) {
      element.addEventListener(type, event => { element.dataset[`test${type}`] = String(event.isTrusted); }, { once: true });
    }
  });
  let dragTimeout;
  try {
    // An aborted native drag can leave Chromium's mouse command pending.
    // Bound the regression check independently so the consumer run can close its browser.
    await Promise.race([
      source.dragTo(target, { timeout: 10_000 }),
      new Promise((_, reject) => { dragTimeout = setTimeout(() => reject(new Error("Native mouse drag did not complete")), 12_000); }),
    ]);
  } finally { clearTimeout(dragTimeout); }
  for (const type of ["dragstart", "drop", "dragend"]) {
    assert.equal(await items.getAttribute(`data-test${type}`), "true", `real mouse ${type} completes`);
  }
  assert.deepEqual(await order(), ["a", "fixed", "b", "c"]);
  assert.equal(await page.locator('[data-slot="sortable-list-drag-preview"]').count(), 0);
  assert.equal(await page.locator('[data-slot="sortable-list-drag-image-placeholder"]').count(), 0);

  // Cancelling after scheduling a preview frame must not recreate detached presentation.
  await items.evaluate(element => {
    const source = element.querySelector('[data-sortable-key="a"] button[draggable]');
    const bounds = source.getBoundingClientRect();
    const dataTransfer = new DataTransfer();
    source.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer, clientY: bounds.top }));
    window.dispatchEvent(new DragEvent("dragover", { cancelable: true, dataTransfer, clientY: bounds.top + 20 }));
    source.dispatchEvent(new DragEvent("dragend", { bubbles: true, dataTransfer }));
  });
  await page.evaluate(() => new Promise(requestAnimationFrame));
  assert.equal(await page.locator('[data-slot="sortable-list-drag-preview"]').count(), 0);
  assert.equal(await page.locator('[data-slot="sortable-list-drag-image-placeholder"]').count(), 0);
  assert.deepEqual(await order(), ["a", "fixed", "b", "c"]);
}

/** Whole-item dragging coexists with controls and protected selectable content. */
export async function verifySortableItemInputs(page) {
  const scope = page.getByRole("region", { name: "Editable sortable items", exact: true });
  const list = scope.locator('[data-slot="sortable-list"]');
  const order = () => list.locator('[data-sortable-key]').evaluateAll(elements => elements.map(element => element.dataset.sortableKey));
  const initial = ["a", "fixed", "b"];
  const name = scope.getByRole("textbox", { name: "name a", exact: true });
  await name.fill("Changed name");
  await name.press("Home");
  await name.press("Shift+End");
  assert.equal(await name.evaluate(input => input.selectionEnd - input.selectionStart), "Changed name".length);
  const notes = scope.getByRole("textbox", { name: "notes a", exact: true });
  await notes.fill("Changed notes");
  await scope.getByRole("checkbox", { name: "enabled a", exact: true }).check();
  await scope.getByRole("combobox", { name: "choice a", exact: true }).selectOption("second");
  await scope.getByRole("button", { name: "action a", exact: true }).click();
  assert.equal(await scope.getByRole("status", { name: "Sortable action count" }).textContent(), "1");
  await scope.getByRole("button", { name: "custom a", exact: true }).click();
  assert.equal(await scope.getByRole("status", { name: "Sortable action count" }).textContent(), "2");
  await scope.getByRole("link", { name: "link a", exact: true }).click();
  assert.equal(new URL(page.url()).hash, "#sortable-probe-info");
  const editor = scope.getByRole("textbox", { name: "editor a", exact: true });
  await editor.fill("Edited content");
  assert.deepEqual(await order(), initial, "editing and clicking must not reorder");

  // Dragging across a control or protected copy must preserve native selection.
  // Check the ancestor while the pointer is down, before the guard is restored.
  for (const control of [name, notes, editor, scope.getByTestId("no-drag-a"), scope.getByRole("button", { name: "action a", exact: true })]) {
    await control.scrollIntoViewIfNeeded();
    const box = await control.boundingBox();
    await page.mouse.move(box.x + 8, box.y + box.height / 2);
    await page.mouse.down();
    assert.equal(await list.locator('[data-sortable-key="a"]').getAttribute("draggable"), "false");
    await page.mouse.move(box.x + Math.min(box.width - 4, 75), box.y + box.height / 2, { steps: 4 });
    await page.mouse.up();
    if (control === name) assert.ok(await name.evaluate(input => input.selectionEnd > input.selectionStart), "mouse selection remains in the input");
    if (await control.getAttribute("data-sortable-no-drag") !== null) {
      assert.ok(await page.evaluate(() => (getSelection()?.toString().length ?? 0) > 0), "protected copy remains selected after mouseup");
    }
    assert.equal(await page.locator('[data-slot="sortable-list-drag-preview"]').count(), 0);
    assert.deepEqual(await order(), initial);
  }
  assert.equal(await name.inputValue(), "Changed name");
  assert.equal(await notes.inputValue(), "Changed notes");
  assert.equal(await editor.textContent(), "Edited content");

  // A label starts a real card drag; locked positions and edited values survive.
  await scope.getByTestId("item-label-a").dragTo(list.locator('[data-sortable-key="b"]'), { timeout: 10_000 });
  assert.deepEqual(await order(), ["b", "fixed", "a"]);
  assert.equal(await name.inputValue(), "Changed name");
  assert.equal(await notes.inputValue(), "Changed notes");
  assert.equal(await editor.textContent(), "Edited content");
  assert.equal(await list.locator('[data-sortable-key="fixed"]').getAttribute("draggable"), "false");
  assert.equal(await page.locator('[data-slot="sortable-list-drag-preview"]').count(), 0);

  // The decorative grip uses the same card drag handling as the label.
  await scope.getByTestId("item-grip-a").dragTo(list.locator('[data-sortable-key="b"]'), { timeout: 10_000 });
  assert.deepEqual(await order(), initial);
  await scope.getByRole("button", { name: "down a", exact: true }).focus();
  await page.keyboard.press("Enter");
  assert.deepEqual(await order(), ["b", "fixed", "a"]);
  console.log("Astro SortableList: whole-card mouse dragging from labels and decorative grips, input/selection, clicks, locked positions and keyboard passed");
}

/** Browser-owned touch input verifies scroll arbitration, rather than synthetic drag events. */
export async function verifySortableTouch(page) {
  const originalViewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 760 });
  const session = await page.context().newCDPSession(page);
  const scope = page.getByRole("region", { name: "Touch sortable items", exact: true });
  const viewport = scope.getByTestId("touch-sortable-viewport");
  const list = scope.locator('[data-slot="sortable-list"]');
  const preview = page.locator('[data-slot="sortable-list-drag-preview"]');
  const initial = Array.from({ length: 9 }, (_, i) => `touch-${i}`);
  const order = () => list.locator('[data-sortable-key]').evaluateAll(rows => rows.map(row => row.dataset.sortableKey));
  let touching = false;
  const send = async (type, touchPoints = []) => {
    await session.send("Input.dispatchTouchEvent", { type, touchPoints });
    touching = type !== "touchEnd" && type !== "touchCancel";
  };
  const center = async locator => {
    const box = await locator.boundingBox();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 };
  };
  const reset = async () => {
    await scope.getByRole("button", { name: "Reset touch items", exact: true }).click();
    await viewport.evaluate(el => { el.scrollTop = 0; });
    await viewport.scrollIntoViewIfNeeded();
    await page.waitForTimeout(100);
  };
  const hold = async locator => {
    await locator.scrollIntoViewIfNeeded();
    await page.waitForTimeout(100);
    const point = await center(locator);
    await send("touchStart", [point]);
    await preview.waitFor({ timeout: 2000 });
    return point;
  };
  const moveToThird = async point => {
    const row = await list.locator('[data-sortable-key="touch-2"]').boundingBox();
    const bounds = await viewport.boundingBox();
    const y = Math.min(row.y + row.height * 0.6, bounds.y + bounds.height - 12);
    for (let i = 1; i <= 4; i++) await send("touchMove", [{ ...point, y: point.y + (y - point.y) * i / 4 }]);
  };
  try {
    await session.send("Emulation.setTouchEmulationEnabled", { enabled: true });
    await reset();
    let point = await center(scope.getByTestId("touch-label-touch-0"));
    await send("touchStart", [point]);
    await send("touchEnd");
    await page.waitForTimeout(400);
    assert.equal(await preview.count(), 0, "a tap cannot leave an armed hold");
    assert.deepEqual(await order(), initial);

    // A normal swipe scrolls the real nested container and never starts a drag.
    point = await center(scope.getByTestId("touch-label-touch-0"));
    await send("touchStart", [point]);
    for (let i = 1; i <= 6; i++) {
      await send("touchMove", [{ ...point, y: point.y - i * 12 }]);
      await page.waitForTimeout(20);
    }
    await send("touchEnd");
    await page.waitForTimeout(450);
    assert.ok(await viewport.evaluate(el => el.scrollTop) > 0, "swipe remains native scrolling");
    assert.equal(await preview.count(), 0);
    assert.deepEqual(await order(), initial);

    await reset();
    const name = scope.getByRole("textbox", { name: "Touch name touch-0", exact: true });
    await name.fill("Edited on mobile");
    await name.blur();
    point = await hold(scope.getByTestId("touch-label-touch-0"));
    const pageScroll = await page.evaluate(() => scrollY);
    await moveToThird(point);
    await send("touchEnd");
    assert.deepEqual((await order()).slice(0, 3), ["touch-2", "touch-1", "touch-0"]);
    assert.equal(await name.inputValue(), "Edited on mobile");
    assert.equal(await page.evaluate(() => scrollY), pageScroll, "active dragging prevents native page scrolling");
    assert.equal(await preview.count(), 0);

    // Cancellation rolls back live reorders, and a new gesture starts cleanly.
    await reset();
    point = await hold(scope.getByTestId("touch-label-touch-0"));
    await moveToThird(point);
    assert.notDeepEqual(await order(), initial);
    await send("touchCancel");
    assert.deepEqual(await order(), initial);
    assert.equal(await preview.count(), 0);
    point = await hold(scope.getByTestId("touch-label-touch-0"));
    await moveToThird(point);
    await send("touchStart", [{ ...point }, { x: 4, y: 4, id: 2 }]);
    await send("touchEnd");
    assert.deepEqual(await order(), initial, "a second finger cancels and restores order");
    assert.equal(await preview.count(), 0);

    // Keep the finger still at the edge; scrolling must continue frame by frame.
    await reset();
    point = await hold(scope.getByTestId("touch-label-touch-0"));
    const bounds = await viewport.boundingBox();
    await send("touchMove", [{ ...point, y: bounds.y + bounds.height - 8 }]);
    await page.waitForTimeout(450);
    assert.ok(await viewport.evaluate(el => el.scrollTop) > 30, "stationary edge touch auto-scrolls the nearest container");
    await send("touchEnd");
    assert.equal((await order())[1], "touch-1", "the fixed item retains its index during auto-scroll");
    const afterDrop = await viewport.evaluate(el => el.scrollTop);
    await page.waitForTimeout(80);
    assert.equal(await viewport.evaluate(el => el.scrollTop), afterDrop, "drop stops the scroll loop");

    await reset();
    for (const locator of [scope.getByTestId("touch-label-touch-1"), name, scope.getByRole("button", { name: "Touch action touch-0", exact: true })]) {
      point = await center(locator);
      await send("touchStart", [point]);
      await page.waitForTimeout(400);
      assert.equal(await preview.count(), 0, "locked items and interactive descendants never start a drag");
      await send("touchEnd");
    }
    assert.equal(await scope.getByRole("status", { name: "Touch action count" }).textContent(), "1", "normal touch clicks still work");
    assert.deepEqual(await order(), initial);

    point = await hold(scope.getByTestId("touch-label-touch-0"));
    await scope.getByRole("button", { name: "Toggle touch items", exact: true }).click();
    await send("touchEnd");
    assert.equal(await preview.count(), 0, "unmount clears the preview and active gesture");
    await scope.getByRole("button", { name: "Toggle touch items", exact: true }).click();
    console.log("Astro SortableList: real touch hold/scroll, reorder, input/click, fixed positions, cancellation/multitouch, edge auto-scroll and unmount passed");
  } finally {
    if (touching) await send("touchCancel");
    await session.send("Emulation.setTouchEmulationEnabled", { enabled: false });
    await session.detach();
    if (originalViewport) await page.setViewportSize(originalViewport);
  }
}
