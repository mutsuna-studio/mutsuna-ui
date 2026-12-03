#!/usr/bin/env node
import { appendFileSync, lstatSync, mkdirSync, readFileSync, rmdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { markdownSections } from './markdown-sections.mjs';

const modernWebGuidance = [
  '## Modern Web Guidance',
  '',
  'Web UIの実装・変更前に [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) で対象機能を調べる。',
  '- `modern-web-guidance` スキルを使う。CLIでは `DISABLE_TELEMETRY=1 npx -y modern-web-guidance@latest search "autosize textarea"` で検索し、`DISABLE_TELEMETRY=1 npx -y modern-web-guidance@latest retrieve "<guide-id>"` で該当ガイドを読む。検索語には一般的な英語を使い、製品固有の情報や実データは含めない。',
  '- `@mutsuna/ui` の公開コンポーネントとテーマを優先し、画面の組み立てや製品固有の部品にガイドを適用する。',
  '- 対応ブラウザと未対応環境での主要な操作を確認する。変更に応じてキーボード操作、フォーカス、動きの軽減設定、SSR・hydrationも確認する。',
];
const mutsunaUiGuidance = [
  '## Mutsuna UI Guidance',
  '',
  '- `@mutsuna/ui` を使うUIの実装・変更前に、対象のアプリから `pnpm exec mutsuna-ui-guide search "<作りたいUIや部品名>"` を実行し、`pnpm exec mutsuna-ui-guide retrieve "<guide-id>"` で関連ガイドを読む。npmでは `npm exec --no -- mutsuna-ui-guide` に続けて同じ引数を指定する。',
  '- 複数のアプリがある場合は、対象のアプリがインストールしている版のCLIと公開型を確認する。最新版のサイトや、別の版のprops・サンプルを前提にしない。',
  '- 公開コンポーネントとテーマを優先し、公開subpathからimportする。ガイドに専用例がない場合も公開型を確認し、内部実装や未宣言のdeep importに依存しない。',
  '- Mutsuna UI Guidanceで部品の選び方・組み方を確認し、Modern Web GuidanceでWeb標準・ブラウザ互換性を確認する。製品固有の業務ルールと保存処理はアプリ側に置く。',
];

const guidanceBlocks = [modernWebGuidance, mutsunaUiGuidance];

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
      const content = guidanceBlocks.map(block => block.join('\n')).join('\n\n');
      writeFileSync(path, `# Agent Instructions\n\n${content}\n`, { flag: 'wx' });
      console.log(`Added Modern Web Guidance and Mutsuna UI Guidance to ${path}`);
      return;
    }

    const existing = readFileSync(path, 'utf8');
    const sections = markdownSections(existing);
    const missing = guidanceBlocks.filter(([heading]) => !sections.has(heading.slice(3)));
    if (!missing.length) {
      console.log(`Modern Web Guidance and Mutsuna UI Guidance are already configured in ${path}`);
      return;
    }

    const newline = existing.includes('\r\n') ? '\r\n' : '\n';
    const blankLine = newline.repeat(2);
    const separator = !existing || existing.endsWith(blankLine) ? '' : existing.endsWith(newline) ? newline : blankLine;
    appendFileSync(path, separator + missing.map(block => block.join(newline)).join(blankLine) + newline);
    console.log(`Added ${missing.map(([heading]) => heading.slice(3)).join(' and ')} to ${path}`);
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
