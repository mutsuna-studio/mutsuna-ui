import assert from 'node:assert/strict';

export async function verifyChatLongAnswer(page, url) {
  const previous = page.viewportSize();
  try {
    const article = page.getByRole('article', { name: 'Long answer assistant' });
    const history = page.getByLabel('Long answer history', { exact: true });
    for (const width of [1280, 375]) {
      await page.setViewportSize({ width, height: 812 });
      await page.goto(`${url}long-answer/`);
      await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
      await page.evaluate(dark => document.documentElement.classList.toggle('dark', dark), width === 375);
      for (const name of ['Long answer code', 'Long answer comparison']) {
        const block = page.getByRole('region', { name, exact: true });
        assert.ok(await block.evaluate(el => el.scrollWidth > el.clientWidth), `${name} scrolls locally`);
        await block.evaluate(async el => {
          el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
          el.focus({ preventScroll: true });
          el.scrollTo({ left: 0, behavior: 'instant' });
          // Let the resized viewport and the native scroll targets settle before key input.
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        });
        assert.ok(await block.evaluate(el => document.activeElement === el), `${name} is keyboard focused at width ${width}`);
        const top = await history.evaluate(el => el.scrollTop);
        await page.keyboard.press('ArrowRight');
        try {
          await page.waitForFunction(el => el.scrollLeft > 0, await block.elementHandle(), { timeout: 5000 });
        } catch (error) {
          throw new Error(`${name} did not scroll with ArrowRight at width ${width}`, { cause: error });
        }
        assert.ok(Math.abs(await history.evaluate(el => el.scrollTop) - top) < 1, 'Horizontal scrolling preserves the conversation position');
      }
      assert.ok(await article.evaluate(el => el.scrollWidth <= el.clientWidth), 'The response fits its column');
      assert.ok(await history.evaluate(el => el.scrollWidth <= el.clientWidth), 'The conversation does not scroll horizontally');
      const copy = page.getByRole('button', { name: 'Copy complete answer', exact: true });
      await copy.focus();
      await page.keyboard.press('Enter');
      await page.getByRole('status').filter({ hasText: 'Answer copied' }).waitFor();
      assert.ok(await copy.evaluate(el => el === document.activeElement), 'Footer actions retain focus');
    }
    await history.focus();
    const primaryColor = await history.evaluate(el => {
      const sample = document.createElement('span');
      sample.style.cssText = 'display: none; color: var(--primary)';
      el.append(sample);
      const color = getComputedStyle(sample).color;
      sample.remove();
      return color;
    });
    await history.press('Control+Home');
    await page.waitForFunction(() => document.querySelector('[aria-label="Long answer history"]').scrollTop === 0);
    await page.waitForFunction(primary => {
      const history = document.querySelector('[aria-label="Long answer history"]');
      const style = getComputedStyle(history);
      if (history.dataset.scrollbarState !== 'visible' || style.scrollbarGutter !== 'stable') return false;
      return CSS.supports('selector(::-webkit-scrollbar-button)')
        ? getComputedStyle(history, '::-webkit-scrollbar-thumb').backgroundColor === primary
          && getComputedStyle(history, '::-webkit-scrollbar-button').display === 'none'
          && getComputedStyle(history, '::-webkit-scrollbar').width === '10px'
        : style.scrollbarColor === `${primary} rgba(0, 0, 0, 0)` && style.scrollbarWidth === 'thin';
    }, primaryColor);
    await page.waitForFunction(() => {
      const style = getComputedStyle(document.querySelector('[aria-label="Long answer history"]'));
      return style.maskImage.includes('linear-gradient') && style.getPropertyValue('--mutsuna-scroll-fade-edge') !== '0px';
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal(await history.evaluate(el => getComputedStyle(el).maskImage), 'none');
    await page.emulateMedia({ reducedMotion: null, forcedColors: 'active' });
    assert.equal(await history.evaluate(el => getComputedStyle(el).maskImage), 'none');
    assert.equal(await history.evaluate(el => getComputedStyle(el).scrollbarColor), 'auto');
    await page.emulateMedia({ forcedColors: null });
    const latest = page.getByRole('button', { name: '最新のメッセージへ', exact: true });
    await page.waitForFunction(button => button.getAttribute('data-active') === 'true', await latest.elementHandle());
    const before = await history.evaluate(el => el.scrollTop);
    await page.getByRole('button', { name: 'Append answer paragraph', exact: true }).click();
    await page.locator('[data-long-added]').waitFor();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.ok(Math.abs(await history.evaluate(el => el.scrollTop) - before) < 1, 'Appending to a long response preserves the reading position');
    await latest.click();
    await page.waitForFunction(() => { const el = document.querySelector('[aria-label="Long answer history"]'); return el.scrollHeight - el.clientHeight - el.scrollTop < 10; });
    await page.waitForFunction(() => document.querySelector('[aria-label="Long answer history"]').getAnimations().some(
      animation => animation.animationName === 'mutsuna-message-scroll-fade' && animation.effect.getComputedTiming().progress === 1
    ));
    console.log('Astro ChatMessage: long prose, local keyboard scrolling, footer actions and reading position passed');
  } finally {
    if (previous) await page.setViewportSize(previous);
    await page.goto(url);
    await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
  }
}
