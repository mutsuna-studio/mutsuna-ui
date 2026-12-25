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
  '- 状態の色はテーマの意味付きトークンから選ぶ。完了・成功・利用中に独自の緑、保留に黄色などを割り当てない。完了は通常の文字色とチェック、状態は文言や既存の Badge の variant で示す。 変更した画面に mutsuna-ui-lint を実行する。',
  '- Mutsuna UI Guidanceで部品の選び方・組み方を確認し、Modern Web GuidanceでWeb標準・ブラウザ互換性を確認する。製品固有の業務ルールと保存処理はアプリ側に置く。',
];

const mutsunaUiDesignGuidance = [
  '## Mutsuna UI Design Guidance',
  '',
  '- 実装前に `pnpm exec mutsuna-ui-guide retrieve design-guidance` を読み、利用者の仕事と合格条件を決める。`search` で用途ごとに指針を探し、該当するIDを `retrieve` して適用する。',
  '- 近接・整列・反復・コントラストに加え、対象と状態、文字の階層、配置、操作と回復を確認する。狭い幅での累積余白と主要情報の位置は `design-layout` を参照する。',
  '- 表示する言葉は `pnpm exec mutsuna-ui-guide retrieve design-copy` を参照する。補足や装飾ラベルを一つずつ隠し、利用者の判断に必要な意味を失わずに削れるか確かめる。',
  '- 提出前に `pnpm exec mutsuna-ui-guide retrieve design-review` に沿って、取得した指針と依頼の成功条件を実物の最新版と照合する。',
  '- 指針が判断を変えた場合は、適用した指針・変更・確認結果を要約で短く報告する。未確認の条件は確認済みと区別する。',
];

const guidanceBlocks = [modernWebGuidance, mutsunaUiGuidance, mutsunaUiDesignGuidance];
const heading = ([title]) => title.slice(3);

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
      console.log(`Added ${guidanceBlocks.map(heading).join(', ')} to ${path}`);
      return;
    }

    const existing = readFileSync(path, 'utf8');
    const sections = markdownSections(existing);
    const missing = guidanceBlocks.filter(block => !sections.has(heading(block)));
    if (!missing.length) {
      console.log(`Guidance sections are already configured in ${path}`);
      return;
    }

    const newline = existing.includes('\r\n') ? '\r\n' : '\n';
    const blankLine = newline.repeat(2);
    const separator = !existing || existing.endsWith(blankLine) ? '' : existing.endsWith(newline) ? newline : blankLine;
    appendFileSync(path, separator + missing.map(block => block.join(newline)).join(blankLine) + newline);
    console.log(`Added ${missing.map(heading).join(', ')} to ${path}`);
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
