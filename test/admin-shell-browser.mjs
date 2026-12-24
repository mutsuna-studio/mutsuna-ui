import assert from 'node:assert/strict';
export async function verifyAdminShell(page, url) {
  const previous = page.viewportSize();
  try {
    for (const width of [1280, 375]) {
      await page.setViewportSize({ width, height: 812 });
      await page.goto(`${url}shell/`);
      await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
      const content = page.locator('[data-slot="admin-shell-content"]');
      const footer = page.locator('[data-slot="admin-shell-footer"]');
      const footerTop = (await footer.boundingBox()).y;
      assert.equal((await footer.boundingBox()).height, 52);
      if (width >= 768) {
        await page.waitForFunction(() => {
          const account = document.querySelector('[data-slot="sidebar-footer"]');
          const footer = document.querySelector('[data-slot="admin-shell-footer"]');
          return account.getBoundingClientRect().bottom === innerHeight && account.getBoundingClientRect().height === footer.getBoundingClientRect().height + 8;
        });
      }
      if (width >= 768) {
        const account = page.locator('[data-slot="sidebar-footer"] button');
        assert.equal((await account.boundingBox()).height, 32);
        await account.click();
        await page.locator('[data-slot="dropdown-menu-content"]').getByText('user@example.com', { exact: true }).waitFor();
        await page.keyboard.press('Escape');
        assert.equal(await account.evaluate(el => document.activeElement === el), true);
      }
      assert.deepEqual(await content.evaluate(el => { const s = getComputedStyle(el); return [s.borderRadius, s.borderTopWidth, s.padding, s.scrollbarGutter, s.overflowY]; }), ['14px', '1px', '0px', 'auto', 'hidden']);
      const workspace = page.getByRole('region', { name: 'Shell workspace', exact: true });
      const fade = content.locator('[data-slot="admin-shell-fade"]');
      const expectFade = (start, end) => page.waitForFunction(([a, b]) => {
        const layer = document.querySelector('[data-slot="admin-shell-fade"]');
        return layer && getComputedStyle(layer, "::before").opacity === a &&
          getComputedStyle(layer, "::after").opacity === b;
      }, [start, end], { timeout: 3000 });
      await expectFade("0", "1");
      assert.equal(await workspace.evaluate(el => getComputedStyle(el).maskImage), "none");
      assert.equal(await fade.evaluate(el => getComputedStyle(el).pointerEvents), "none");
      await workspace.evaluate(el => el.scrollTop = 24);
      await expectFade("0.5", "1");
      await workspace.evaluate(el => el.scrollTop = el.scrollHeight);
      await expectFade("1", "0");
      await workspace.evaluate(el => el.scrollTop = 240);
      await expectFade("1", "1");
      const mode = page.getByLabel("Fade direction");
      await mode.selectOption("bottom");
      await expectFade("0", "1");
      await mode.selectOption("top");
      await expectFade("1", "0");
      await mode.selectOption("none");
      await fade.waitFor({ state: "detached" });
      await mode.selectOption("both");
      await expectFade("1", "1");
      await workspace.evaluate(el => el.firstElementChild.style.minHeight = "0px");
      await fade.waitFor({ state: "detached" });
      await workspace.evaluate(el => el.firstElementChild.style.minHeight = "1600px");
      await expectFade("0", "1");
      await workspace.evaluate(el => el.scrollTop = 240);
      assert.ok(await workspace.evaluate(el => el.scrollTop > 0));
      assert.equal(await content.evaluate(el => el.scrollTop), 0);
      assert.equal(await content.evaluate(el => el.scrollHeight), await content.evaluate(el => el.clientHeight));
      assert.equal((await footer.boundingBox()).y, footerTop);
      const action = page.getByRole('button', { name: 'Shell action', exact: true });
      await action.click();
      assert.equal(await page.getByLabel('Shell action count', { exact: true }).textContent(), '1');
      assert.equal(await action.evaluate(el => document.activeElement === el), true);

      await footer.waitFor({ state: "detached" });
      const geometry = () => content.evaluate(el => {
        const css = getComputedStyle(el);
        return [css.borderTopLeftRadius, css.borderBottomLeftRadius, css.marginBottom];
      });
      const fixed = ["14px", "14px", "8px"];
      if (width < 640) {
        const settled = async () => page.evaluate(() => new Promise(resolve =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))));
        await settled();
        assert.deepEqual(await geometry(), ["14px", "0px", "0px"]);
        const range = await workspace.evaluate(el => el.scrollHeight - el.clientHeight);
        for (const [remaining, radius, margin] of [[24, "7px", "4px"], [0, "14px", "8px"], [48, "0px", "0px"]]) {
          await workspace.evaluate((el, y) => el.scrollTop = y, range - remaining);
          await settled();
          assert.deepEqual(await geometry(), ["14px", radius, margin]);
          assert.deepEqual(await workspace.evaluate(el => [el.scrollTop, el.scrollHeight - el.clientHeight]),
            [range - remaining, range]);
        }
        await page.emulateMedia({ reducedMotion: "reduce" });
        await settled();
        assert.deepEqual(await geometry(), fixed);
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await settled();
        await action.click();
        await settled();
      }
      assert.deepEqual(await geometry(), fixed);

      await page.goto(`${url}shell-fragments/`);
      await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
      const shellPositions = () => page.evaluate(() =>
        ['admin-shell-header', 'admin-shell-content', 'admin-shell-footer'].map(slot =>
          document.querySelector(`[data-slot="${slot}"]`).getBoundingClientRect().top
        )
      );
      const initial = await shellPositions();
      const jump = page.getByRole('link', { name: 'Jump to settings' });
      await jump.press('Enter');
      await page.waitForURL(u => u.hash === '#shell-anchor-target');
      await page.waitForFunction(() => document.querySelector('[aria-label="Shell workspace"]').scrollTop > 0);
      assert.deepEqual(await shellPositions(), initial);
      assert.equal(await page.locator('[data-slot="admin-shell-content"]').evaluate(el => el.scrollTop), 0);
      assert.ok(await workspace.evaluate(el => el.scrollTop > 0));
      assert.equal(await page.locator('[data-slot="sidebar-inset"]').evaluate(el => el.scrollTop), 0);
      await page.goto(`${url}shell-fragments/#shell-anchor-target`);
      await page.waitForFunction(() => document.querySelector('[aria-label="Shell workspace"]').scrollTop > 0);
      assert.deepEqual(await shellPositions(), initial);
      assert.equal(await page.locator('[data-slot="admin-shell-content"]').evaluate(el => el.scrollTop), 0);
    }
    for (const width of [1280, 375]) {
      await page.setViewportSize({ width, height: 812 });
      await page.goto(`${url}shell/`);
      await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
      await page.locator('[data-slot="sidebar-trigger"]').click();
      const nav = page.getByRole('navigation', {name:'メインメニュー'});
      assert.equal(await nav.getByRole('link', {name:'Navigation'}).getAttribute('aria-current'), 'page');
      assert.ok(await nav.getByRole('button', {name:'Unavailable'}).isDisabled());
      await page.getByRole('button', {name:/Workspace/}).filter({hasNotText:'action'}).first().click();
      await page.getByRole('menuitem', {name:/Second space/}).click();
      await page.getByRole('button', {name:/Second space/}).waitFor();
      await nav.getByRole('button', {name:'Run action'}).press('Enter');
      await page.locator('output[aria-label="Runs"]').filter({hasText:'1'}).waitFor();
      if (width < 768) await nav.waitFor({state:'hidden'});
    }
    console.log('Astro AppShell: default rounded frame, inner scrolling, footer and focus passed');
  } finally {
    if (previous) await page.setViewportSize(previous);
    await page.goto(url);
    await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
  }
}
