import test from 'node:test';
import assert from 'node:assert/strict';
import { checkDrawerLifecycle } from '../tooling/drawer-lifecycle.mjs';
const imports = `<script>import * as D from '@mutsuna/ui/drawer'; import { Drawer as Panel } from '@mutsuna/ui/drawer';</script>\n`;
test('detects drawers removed at close or pinned open', () => {
  for (const html of ['<D.Root open={true}/>', '<Panel open/>', '<D.Root bind:open={()=>true,v=>close()}/>',
    '{#if shown}<div><Panel bind:open={shown}/></div>{/if}', '{#if open}<D.Root bind:open/>{/if}']) {
    assert.equal(checkDrawerLifecycle(imports+html)[0]?.line, 2, html);
  }
});
test('permits independent lifetime, defaultOpen, and unrelated components', () => {
  for (const html of ['<D.Root bind:open/>','<Panel defaultOpen/>','{#if item}<D.Root bind:open/>{/if}', '<Other open/>']) {
    assert.deepEqual(checkDrawerLifecycle(imports+html), []);
  }
});
