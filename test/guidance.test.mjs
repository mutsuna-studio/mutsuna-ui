import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const manifest = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));
const guide = fileURLToPath(new URL("tooling/guidance.mjs", root));
const init = fileURLToPath(new URL("tooling/init.mjs", root));

function run(file, args, cwd) {
  return spawnSync(process.execPath, [file, ...args], { encoding: "utf8", cwd });
}

function output(file, args = [], cwd) {
  const result = run(file, args, cwd);
  assert.equal(result.status, 0, result.stderr || result.error?.message);
  return result.stdout;
}

test("guide search ranks installed guidance ahead of generic public entry points", () => {
  for (const [query, id] of [
    ["保存中のボタン", "button-loading"],
    ["pending button", "button-loading"],
    ["アップロードの進捗", "progress"],
    ["ラジオボタン", "radio-group"],
    ["@mutsuna/ui/Checkbox", "checkbox"],
    ["@mutsuna/ui", "getting-started"],
    ["hover tooltip", "tooltip"],
    ["デザインの4原則", "design-guidance"],
    ["詳細ドロワー", "design-detail"],
    ["予約詳細", "design-detail"],
    ["状態バッジの位置", "design-polish"],
    ["余計なラベル", "design-copy"],
    ["microcopy", "design-copy"],
    ["デザインレビュー", "design-review"],
    ["画面の境界条件", "design-stress"],
    ["保存ボタン", "design-form"],
    ["自動保存", "design-form"],
    ["フォームレイアウト", "design-form"],
    ["一覧の組み立て", "design-list"],
    ["モバイルの余白", "design-layout"],
    ["アクセシビリティ設計", "design-interaction"],
    ["遅い回線", "design-performance"],
    ["ダッシュボード設計", "design-data"],
    ["公開サイト", "design-landing"],
    ["スクロール演出", "design-scroll"],
    ["スライド設計", "design-slides"],
    ["図解", "design-diagrams"],
    ["参照デザイン", "design-reference"],
    ["デザインの引き渡し", "design-system"],
    ["製品説明動画", "design-assets"],
    ["デザインガイドの出典", "design-sources"],
  ]) {
    assert.equal(JSON.parse(output(guide, ["search", query]))[0]?.id, id, query);
  }
  assert.deepEqual(JSON.parse(output(guide, ["search", "zzquuxunmatched"])), []);
});

test("every indexed guide retrieves its canonical Markdown and every exact public subpath is discoverable", () => {
  const catalog = JSON.parse(output(guide, ["list"]));
  assert.equal(new Set(catalog.map(entry => entry.id)).size, catalog.length, "no duplicate guide IDs");
  const knownImports = new Set(catalog.flatMap(entry => entry.imports));
  for (const path of Object.keys(manifest.exports).filter(path => path.startsWith("./") && !path.includes("*"))) {
    assert.ok(knownImports.has(`${manifest.name}/${path.slice(2)}`), path);
  }
  for (const doc of catalog.filter(entry => entry.kind === "guide")) {
    const rendered = output(guide, ["retrieve", doc.id]);
    assert.ok(rendered.startsWith(`> ${manifest.name} ${manifest.version} · ${doc.source}\n\n#`), doc.id);
    if (doc.id.startsWith("design-")) assert.ok(manifest.files.includes(doc.source), doc.source);
  }
  const button = output(guide, ["retrieve", "button-loading"]);
  assert.match(button, /icon=\{SaveIcon\} loading=\{saving\}/);
  assert.doesNotMatch(button, /^## Progress$/m);
  const tooltip = output(guide, ["retrieve", "tooltip"]);
  assert.match(tooltip, /dist\/tooltip\/index\.d\.ts/);
  assert.match(tooltip, /専用の利用ガイドは未登録/);
  assert.equal(output(guide, ["--version"]).trim(), manifest.version);
});

test("the design workflow routes to applicable guidance rather than combining unrelated rules", () => {
  const overview = output(guide, ["retrieve", "design-guidance"]);
  assert.match(overview, /^## 設計の進め方$/m);
  assert.match(overview, /^## 設計前の判断$/m);
  assert.deepEqual([...overview.matchAll(/^### (ステップ\d — .+)$/gm)].map(match => match[1]), [
    "ステップ1 — 用途を検索する",
    "ステップ2 — 指針を取得して適用する",
    "ステップ3 — 照合して短く報告する",
  ]);
  assert.match(overview, /mutsuna-ui-guide search "画面の文言"/);
  assert.match(overview, /mutsuna-ui-guide retrieve design-copy/);
  assert.match(overview, /取得した指針と依頼の成功条件の両方を、実物の最新版と突き合わせる/);
  for (const id of ["design-layout", "design-interaction", "design-polish", "design-copy", "design-performance", "design-review", "design-stress",
    "design-detail", "design-form", "design-list", "design-data", "design-landing", "design-scroll", "design-slides",
    "design-assets", "design-diagrams", "design-reference", "design-system"]) {
    assert.ok(overview.includes(`\`${id}\``), id);
  }
  const review = output(guide, ["retrieve", "design-review"]);
  assert.match(review, /最初の画面と全体を別々に見る/);
  assert.match(review, /文言を一つずつ取り除いて読み直す/);
  assert.match(review, /確認済み・要修正・未確認・対象外/);
  assert.match(review, /^### 提出時の報告$/m);
  assert.match(review, /指針 → 実際に変えたこと → 確認条件と結果/);
  assert.match(review, /独立した見出しや決まった引用形式は要らない/);
  assert.match(review, /読むだけで使わなかった指針に効果を帰さない/);
  assert.match(review, /`design-copy`/);
  assert.match(review, /`design-stress`/);
  const copy = output(guide, ["retrieve", "design-copy"]);
  assert.match(copy, /候補を一つずつ隠して読み直す/);
  assert.match(copy, /操作群のアクセシブルな名前を失わせない/);
  assert.match(output(guide, ["retrieve", "design-stress"]), /同じ画面幅でも狭い列/);
  assert.match(output(guide, ["retrieve", "design-layout"]), /余白は足し合わせた結果で判断する/);
  const slides = output(guide, ["retrieve", "design-slides"]);
  assert.match(slides, /固定ステージの制約を持ち込まない/);
  assert.doesNotMatch(slides, /^## スクロール演出と3D$/m);
  for (const id of ["design-data", "design-landing", "design-scroll", "design-slides", "design-diagrams",
    "design-reference", "design-system", "design-assets"]) {
    assert.match(output(guide, ["retrieve", id]), /実物で通す検査/, id);
  }
});

test("the design source guide maps each pinned upstream to retrievable guidance", () => {
  const sources = output(guide, ["retrieve", "design-sources"]);
  const catalog = new Set(JSON.parse(output(guide, ["list"])).map(entry => entry.id));
  const sections = sources.split(/^## \d\d .+$/m).slice(1);
  const upstreams = [
    "Nutlope/hallmark", "nextlevelbuilder/ui-ux-pro-max-skill", "Leonxlnx/taste-skill", "oso95/scroll-world",
    "jakubkrehel/skills", "zarazhangrui/frontend-slides", "cathrynlavery/diagram-design", "tt-a1i/archify",
    "JCodesMore/ai-website-cloner-template", "google-labs-code/stitch-skills",
  ];
  assert.equal(sections.length, upstreams.length);
  for (const [i, repo] of upstreams.entries()) {
    const section = sections[i];
    assert.ok(section.includes(`https://github.com/${repo}/blob/`), repo);
    assert.match(section, /\/blob\/[\da-f]{40}\/README\.md\)/);
    assert.match(section, /\/blob\/[\da-f]{40}\/(?:[^)]+\/)?SKILL\.md\)/);
    const ids = [...section.matchAll(/`(design-[a-z-]+)`/g)].map(match => match[1]);
    assert.ok(ids.length > 0, repo);
    assert.ok(ids.every(id => catalog.has(id)), repo);
    assert.match(section, /^- \*\*採用した検査。\*\*.*`design-[a-z-]+`/m, repo);
  }
});

test("guide errors do not read unregistered file paths", () => {
  const missing = run(guide, ["retrieve", "../../package.json"]);
  assert.equal(missing.status, 1);
  assert.equal(missing.stdout, "");
  assert.match(missing.stderr, /Unknown guide/);
  assert.equal(run(guide, ["search", " "]).status, 2);
});

test("init upgrades existing Modern Web Guidance without rewriting it and is idempotent", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "mutsuna-guidance-init-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const path = join(directory, "AGENTS.md");
  const existing = "# App instructions\r\n\r\n## Modern Web Guidance\r\n\r\nKeep the existing rules.\r\n";
  writeFileSync(path, existing);

  output(init, [directory]);
  const initialized = readFileSync(path, "utf8");
  assert.ok(initialized.startsWith(existing + "\r\n## Mutsuna UI Guidance\r\n"));
  assert.match(initialized, /pnpm exec mutsuna-ui-guide search/);
  assert.match(initialized, /pnpm exec mutsuna-ui-guide retrieve/);
  assert.ok(!/(^|[^\r])\n/.test(initialized), "CRLF is preserved");
  assert.equal(initialized.match(/^## Modern Web Guidance$/gm)?.length, 1);
  output(init, [directory]);
  assert.equal(readFileSync(path, "utf8"), initialized);
});

test("init creates instructions and ignores headings inside fenced examples", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "mutsuna-guidance-new-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const path = join(directory, "AGENTS.md");
  output(init, [], directory);
  const created = readFileSync(path, "utf8");
  assert.match(created, /^# Agent Instructions\n\n## Modern Web Guidance\n/);
  assert.match(created, /^## Mutsuna UI Guidance$/m);
  const example = "# App instructions\n\n```md\n## Mutsuna UI Guidance\n```\n";
  writeFileSync(path, example);
  output(init, [], directory);
  assert.ok(readFileSync(path, "utf8").startsWith(example));
  assert.match(readFileSync(path, "utf8").slice(example.length), /^## Mutsuna UI Guidance$/m);
});

test("init adds design guidance without touching existing guidance sections", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "mutsuna-design-init-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const path = join(directory, "AGENTS.md");
  const existing = "# App instructions\n\n## Modern Web Guidance\n\nLocal rules.\n\n## Mutsuna UI Guidance\n\nLocal edits.\n";
  writeFileSync(path, existing);
  output(init, [], directory);
  const initialized = readFileSync(path, "utf8");
  assert.ok(initialized.startsWith(existing + "\n## Mutsuna UI Design Guidance\n"));
  assert.match(initialized, /retrieve design-guidance/);
  assert.match(initialized, /retrieve design-review/);
  assert.match(initialized, /retrieve design-copy/);
  assert.match(initialized, /`design-layout`/);
  assert.match(initialized, /近接・整列・反復・コントラスト/);
  assert.match(initialized, /`search` で用途ごとに指針を探し、該当するIDを `retrieve`/);
  assert.match(initialized, /実物の最新版と照合する/);
  assert.match(initialized, /適用した指針・変更・確認結果を要約で短く報告する/);
  output(init, [], directory);
  assert.equal(readFileSync(path, "utf8"), initialized);

  const customized = existing + "\n## Mutsuna UI Design Guidance\n\n既存のローカルルール。\n";
  writeFileSync(path, customized);
  output(init, [], directory);
  assert.equal(readFileSync(path, "utf8"), customized);
});
