import assert from 'node:assert/strict';

export async function verifyDrawerDrag(page, url) {
  const previous = page.viewportSize();
  const width = 375;
  const height = 640;
  try {
    await page.setViewportSize({ width, height });
    await page.goto(`${url}drawer-drag/`);
    await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));

    for (const [direction, dx, dy, anchoredEdge, sampleX, sampleY] of [
      ['bottom', 0, -1, 'bottom', width / 2, height - 2],
      ['top', 0, 1, 'top', width / 2, 2],
      ['left', 1, 0, 'left', 2, height / 2],
      ['right', -1, 0, 'right', width - 2, height / 2],
    ]) {
      const trigger = page.getByRole('button', { name: `Open ${direction}` });
      await trigger.click();
      const dialog = page.getByRole('dialog', { name: `${direction} drawer` });
      const initialEdge = dx === -1 ? width : dy === -1 ? height : 0;
      const settled = ({ name, edge, value }) => {
        const el = document.querySelector(`[data-slot="drawer-content"][data-vaul-drawer-direction="${name}"]`);
        return el?.dataset.state === 'open' && Math.abs(el.getBoundingClientRect()[edge] - value) <= 0.5;
      };
      const edgePosition = { name: direction, edge: anchoredEdge, value: initialEdge };
      await page.waitForFunction(settled, edgePosition);
      const body = await dialog.locator('[data-slot="drawer-body"]').boundingBox();
      for (const selector of ['[data-slot="drawer-handle"]', '[data-vaul-handle-hitarea]']) {
        const grip = await dialog.locator(selector).boundingBox();
        assert.ok(grip.width >= 4 && grip.height >= 4);
        assert.ok(grip.x + grip.width <= body.x + 0.5 || body.x + body.width <= grip.x + 0.5 ||
          grip.y + grip.height <= body.y + 0.5 || body.y + body.height <= grip.y + 0.5,
          direction + ': ' + selector + ' must not cover drawer content');
      }
      // Vaul gives vertical drawers a 500 ms scroll-first window on open.
      if (dy) await page.waitForTimeout(510);

      const surface = dialog.locator('[data-drawer-drag-surface]');
      const { x, y, width: w, height: h } = await surface.boundingBox();
      const startX = x + w / 2;
      const startY = y + h / 2;
      await page.mouse.move(startX, startY);
      await page.mouse.down();
      // Reversing an active drag exercises overshoot even where Vaul reserves
      // an initial opening-direction gesture for scrolling vertical content.
      await page.mouse.move(startX - dx * 12, startY - dy * 12, { steps: 3 });
      await page.mouse.move(startX + dx * 90, startY + dy * 90, { steps: 5 });
      const movedEdge = await dialog.evaluate((el, edge) => el.getBoundingClientRect()[edge], anchoredEdge);
      assert.ok((movedEdge - initialEdge) * (dx || dy) > 5, `${direction}: the drawer still moves inward when pulled`);

      // Sample the real painted edge, outside the moving dialog's box. The color is a
      // consumer override, so this also catches a fill that only matches the default theme.
      const image = await page.screenshot({ clip: { x: Math.floor(sampleX), y: sampleY, width: 1, height: 1 } });
      const pixel = await page.evaluate(async base64 => {
        const image = new Image();
        image.src = `data:image/png;base64,${base64}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0);
        return Array.from(context.getImageData(0, 0, 1, 1).data);
      }, image.toString('base64'));
      assert.deepEqual(pixel, [29, 78, 216, 255], `${direction}: the anchored viewport edge is still the drawer's color`);

      await page.mouse.up();
      await page.waitForFunction(settled, edgePosition);

      await page.mouse.move(startX, startY);
      await page.mouse.down();
      await page.mouse.move(startX - dx * 64, startY - dy * 64, { steps: 5 });
      await page.mouse.up();
      await dialog.waitFor({ state: 'hidden' });
      await page.waitForFunction(() => getComputedStyle(document.body).pointerEvents !== 'none');
    }
    console.log('Astro Drawer: rubber-band motion, painted edge and swipe dismissal passed in all four directions');
  } finally {
    if (previous) await page.setViewportSize(previous);
    await page.goto(url);
    await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
  }
}
