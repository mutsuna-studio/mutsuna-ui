import test from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'svelte/compiler';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkThemeColors } from '../tooling/theme-colors.mjs';

const check = s => checkThemeColors(s, parse(s));
test('palette colors in conditional classes, directives, variants and TS literals', () => {
  const s = `<script lang="ts">const cls: string = "border-red-500";</script>
<span class={['text-xs', ok ? 'text-emerald-800 dark:text-emerald-300' : 'hover:!bg-amber-500/50']} class:ring-blue-200={ok}></span>`;
  assert.deepEqual(check(s).map(d=>d.message.split('」')[0].slice(1)), [
    'border-red-500','text-emerald-800','text-emerald-300','bg-amber-500','ring-blue-200'
  ]);
});
test('direct literals in CSS, SVG, style directive and arbitrary class values', () => {
  const s = '<svg fill="#fff" stroke="currentColor"></svg><div class="bg-[#123456] text-[rgb(12_23_34)]" style:color="green" style="border:1px solid #abcd"></div><style>.demo { color: oklch(70% 0.1 20); }</style>';
  assert.equal(check(s).length,6);
});
test('theme tokens, comments, copy, size utilities and labels are allowed', () => {
  assert.deepEqual(check(`<!-- text-emerald-800 --><span title="bg-red-500" class="text-foreground bg-primary/50 text-[12px] border-border fill-current dark:text-muted-foreground" style="background:var(--background);color:currentColor">text-green-500</span><style>/* color:red; */ .x{background:transparent;color:var(--primary)}</style>`),[]);
});
test('CLI reports source positions and fails on palette violations', t=>{
  const dir=mkdtempSync(join(tmpdir(),'theme-lint-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  writeFileSync(join(dir,'Demo.svelte'),'\n<p class="text-green-600">Done</p>');
  writeFileSync(join(dir,'theme.css'),'.dot { @apply bg-yellow-500; }');
  const r=spawnSync(process.execPath,['tooling/lint.mjs',dir],{encoding:'utf8'});
  assert.equal(r.status,1);
  assert.match(r.stderr,/Demo\.svelte:2:11 mutsuna\/theme-color/);
  assert.match(r.stderr,/theme\.css:1:15 mutsuna\/theme-color/);
});
