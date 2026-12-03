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
    ["@mutsuna/ui/Checkbox", "checkbox"],
    ["@mutsuna/ui", "getting-started"],
    ["hover tooltip", "tooltip"],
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
  }
  const button = output(guide, ["retrieve", "button-loading"]);
  assert.match(button, /icon=\{SaveIcon\} loading=\{saving\}/);
  assert.doesNotMatch(button, /^## Progress$/m);
  const tooltip = output(guide, ["retrieve", "tooltip"]);
  assert.match(tooltip, /dist\/tooltip\/index\.d\.ts/);
  assert.match(tooltip, /専用の利用ガイドは未登録/);
  assert.equal(output(guide, ["--version"]).trim(), manifest.version);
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
