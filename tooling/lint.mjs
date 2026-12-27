#!/usr/bin/env node
import { lstat, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'svelte/compiler';
import { checkThemeColors } from './theme-colors.mjs';
import { checkButtonIcons } from './button-icons.mjs';

import { checkDrawerLifecycle } from './drawer-lifecycle.mjs';

const paths = process.argv.slice(2);
if (!paths.length || paths.includes('--help')) {
  console.log('Usage: mutsuna-ui-lint <file-or-directory> [...]\nChecks Drawer exit lifecycle, shared Button child icons and native-button spinner overlap (.svelte), and direct palette colors (.svelte, .css).');
  process.exit(paths.includes('--help') ? 0 : 2);
}
const ignored = new Set(['node_modules', '.git', '.svelte-kit', 'dist', 'build', 'storybook-static']);
const visited = new Set();
async function check(path) {
  if (visited.has(path)) return;
  visited.add(path);
  const stat = await lstat(path);
  if (stat.isSymbolicLink()) return;
  if (stat.isDirectory()) {
    for (const name of (await readdir(path)).sort()) if (!ignored.has(name)) await check(join(path, name));
  } else if (path.endsWith('.svelte') || path.endsWith('.css')) {
    const source = await readFile(path, 'utf8');
    const ast = path.endsWith('.svelte') ? parse(source, { filename:path }) : null;
    function report(rule, diagnostics) {
      for (const {line,column,message} of diagnostics) {
        console.error(`${path}:${line}:${column} mutsuna/${rule} ${message}`);
        process.exitCode = 1;
      }
    }
    if (ast) report('drawer-lifecycle', checkDrawerLifecycle(source, ast));
    if (ast) report('button-icon', checkButtonIcons(source, path, ast));
    report('theme-color', checkThemeColors(source, ast));
  }
}
for (const path of paths) {
  try { await check(path); }
  catch (error) { console.error(`${path}: ${error.message}`); process.exitCode = 1; }
}
