#!/usr/bin/env node
import { appendFileSync, lstatSync, mkdirSync, readFileSync, rmdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const heading = '## Modern Web Guidance';
const guidance = [
  heading,
  '',
  'Web UIの実装・変更前に [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) で対象機能を調べる。',
  '- `modern-web-guidance` スキルを使う。CLIでは `DISABLE_TELEMETRY=1 npx -y modern-web-guidance@latest search "autosize textarea"` で検索し、`DISABLE_TELEMETRY=1 npx -y modern-web-guidance@latest retrieve "<guide-id>"` で該当ガイドを読む。検索語には一般的な英語を使い、製品固有の情報や実データは含めない。',
  '- `@mutsuna/ui` の公開コンポーネントとテーマを優先し、画面の組み立てや製品固有の部品にガイドを適用する。',
  '- 対応ブラウザと未対応環境での主要な操作を確認する。変更に応じてキーボード操作、フォーカス、動きの軽減設定、SSR・hydrationも確認する。',
  '',
];

function installGuidance(directory) {
  const path = resolve(directory, 'AGENTS.md');
  const lock = resolve(directory, '.mutsuna-ui-init.lock');
  mkdirSync(lock);
  try {
    const metadata = lstatSync(path, { throwIfNoEntry: false });
    if (metadata && !metadata.isFile()) {
      throw new Error(`${path} must be a regular file`);
    }

    if (!metadata) {
      writeFileSync(path, ['# Agent Instructions', '', ...guidance].join('\n'), { flag: 'wx' });
      console.log(`Added Modern Web Guidance to ${path}`);
      return;
    }

    const existing = readFileSync(path, 'utf8');
    const lines = existing.split(/\r?\n/);
    if (lines.some((line) => line.trimEnd() === heading)) {
      console.log(`Modern Web Guidance is already configured in ${path}`);
      return;
    }

    const newline = existing.includes('\r\n') ? '\r\n' : '\n';
    const separator = existing.endsWith(newline) ? newline : newline.repeat(2);
    appendFileSync(path, (existing ? separator : '') + guidance.join(newline));
    console.log(`Added Modern Web Guidance to ${path}`);
  } finally {
    rmdirSync(lock);
  }
}

const args = process.argv.slice(2);
const usage = 'Usage: mutsuna-ui-init [project-directory]';
if (args.length === 1 && args[0] === '--help') {
  console.log(usage);
} else if (args.length > 1 || args[0]?.startsWith('-')) {
  console.error(usage);
  process.exitCode = 2;
} else {
  try {
    installGuidance(args[0] ?? '.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
