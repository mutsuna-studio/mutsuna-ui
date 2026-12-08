import assert from "node:assert/strict";

export async function verifyShadcnUpdates(page, url) {
  await page.goto(new URL("shadcn-updates/", url).href);
  await page.waitForFunction(() => !document.querySelector("astro-island[ssr]"));

  const year = page.getByRole("combobox", { name: "Calendar year" });
  const month = page.getByRole("combobox", { name: "Calendar month" });
  for (const select of [year, month]) {
    assert.equal(await select.inputValue(), "", "An unavailable current date is not replaced with the first option");
    assert.equal(await select.locator('option[value=""]').evaluate(option => option.disabled), true);
  }
  await year.focus();
  await year.press("ArrowDown");
  await month.focus();
  await month.press("ArrowDown");
  await page.waitForFunction(() => document.querySelector("[data-calendar-date]").textContent === "2027-01-02");

  const upload = page.getByLabel("File upload");
  assert.equal(await page.locator("[data-upload-name]").textContent(), "Empty");
  await upload.setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("sample") });
  await page.waitForFunction(() => document.querySelector("[data-upload-name]").textContent === "notes.txt");
  assert.equal(await upload.evaluate(input => new FormData(input.form).get("attachment").name), "notes.txt");

  const room = page.getByRole("combobox", { name: "Meeting room" });
  assert.equal(await room.locator('[data-slot="select-value"]').textContent(), "Amsterdam");
  await room.press("z");
  await page.waitForFunction(() => document.querySelector("[data-room-value]").textContent === "room-2");
  assert.equal(await room.locator('[data-slot="select-value"]').textContent(), "Zurich");
  await room.press("Enter");
  const roomZ = page.getByRole("option", { name: "Room Z" });
  assert.equal(await roomZ.getAttribute("data-label"), "Zurich");
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.querySelector("[data-room-value]").textContent === "room-1");
  assert.equal(await room.locator('[data-slot="select-value"]').textContent(), "Amsterdam");
  await room.evaluate(button => button.click());
  await roomZ.waitFor();
  await room.press("Escape");
  await roomZ.waitFor({ state: "detached" });

  const breadcrumb = page.locator('[data-slot="breadcrumb-separator"] svg');
  assert.equal(await breadcrumb.evaluate(icon => getComputedStyle(icon).rotate), "180deg");
  const menuTrigger = page.getByRole("button", { name: "Open menu" });
  await menuTrigger.press("Enter");
  const menu = page.getByRole("menu", { name: "All options" });
  await menu.waitFor();
  await page.waitForFunction(() => {
    const menu = document.querySelector('[data-slot="dropdown-menu-content"]');
    return menu?.clientHeight > 0 && menu.scrollHeight > menu.clientHeight && getComputedStyle(menu).maxHeight !== "none";
  });
  const subTrigger = page.getByRole("menuitem", { name: "Manage status" });
  assert.equal(await subTrigger.locator("svg").evaluate(icon => getComputedStyle(icon).rotate), "180deg");
  await subTrigger.press("ArrowLeft");
  const submenu = page.getByRole("menu", { name: "Status options" });
  await submenu.waitFor();
  assert.equal(await submenu.evaluate(element => element.closest("#menu-layer") !== null), true);
  assert.equal(await submenu.evaluate(element => element.closest('[data-slot="dropdown-menu-content"]') === null), true);
  await submenu.getByRole("menuitem", { name: "Publish" }).press("Enter");
  await page.waitForFunction(() => document.querySelector("[data-menu-choice]").textContent === "Published");
  await menu.waitFor({ state: "hidden" });
  await page.waitForFunction(() => document.activeElement?.textContent.trim() === "Open menu");

  const card = page.locator('label[data-slot="field-label"]');
  await page.keyboard.press("Tab");
  assert.equal(await page.getByRole("checkbox", { name: "Notify me" }).evaluate(element => document.activeElement === element), true);
  assert.equal(await card.evaluate(element => getComputedStyle(element).outlineStyle), "solid");
  await page.emulateMedia({ forcedColors: "active" });
  assert.equal(await card.evaluate(element => getComputedStyle(element).outlineWidth), "2px");
  await page.emulateMedia({ forcedColors: null });
  const fieldErrors = page.locator('[data-slot="field-error"]');
  assert.equal(await fieldErrors.count(), 1, "Missing messages do not create an empty alert");
  assert.equal(await fieldErrors.textContent(), "A value is required.");

  await page.getByRole("button", { name: "Send notifications" }).click();
  const toasts = page.locator("[data-sonner-toast]");
  const previousToast = toasts.filter({ hasText: "Settings saved" });
  await previousToast.waitFor();
  await page.waitForFunction(() => {
    const toasts = Array.from(document.querySelectorAll("[data-sonner-toast]"));
    const offset = el => parseFloat(el.style.getPropertyValue("--offset"));
    return toasts.length === 3 && offset(toasts[0]) === 0 && offset(toasts[1]) > 0 && offset(toasts[2]) > offset(toasts[1]);
  });
  await previousToast.hover();
  await previousToast.locator("[data-close-button]").click();
  await previousToast.waitFor({ state: "detached" });
  const frontToast = toasts.filter({ hasText: "Sync started" });
  await frontToast.getByRole("button", { name: "コピー", exact: true }).click();
  await frontToast.getByRole("button", { name: "コピーしました", exact: true }).waitFor();

  const readOnly = page.getByRole("group", { name: "Read-only controls" });
  for (const trigger of [
    readOnly.getByRole("combobox", { name: "Unavailable tier" }),
    readOnly.getByRole("button", { name: "Unavailable actions" }),
  ]) {
    assert.equal(await trigger.isDisabled(), true);
    await trigger.evaluate(element => {
      // Disabled native buttons can still receive pointer events from browsers.
      element.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" }));
      element.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, button: 0, pointerType: "touch" }));
    });
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
  }
  console.log("Astro shared UI: date options, file uploads, keyboard/RTL controls, field focus and stacked notifications passed");
}
