import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { decide, fetchSnapshot, finalize, json, loadReview, prepare, readSnapshot, resolveRelease, validateConfig, write } from "../scripts/interaction-upstream-lib.mjs";

const root = join(import.meta.dirname, "..");
const config = validateConfig(JSON.parse(await readFile(join(root, "scripts/dnd-kit-upstream.json"), "utf8")));
const release = { version: "0.5.1", tag: "@dnd-kit/dom@0.5.1", commit: "c".repeat(40) };
function fixture(changes = {}) {
  const files = new Map(config.files.map(path => [path, Buffer.from(`// ${path}\n`)]));
  files.set("LICENSE", Buffer.from("Copyright Example\nPermission is hereby granted\n"));
  files.set("package.json", Buffer.from(json({ name: "@dnd-kit/root", version: "0.0.0", license: "MIT" })));
  files.set("packages/dom/package.json", Buffer.from(json({ name: config.packageName, version: release.version, license: "MIT" })));
  for (const [path, content] of Object.entries(changes)) files.set(path, Buffer.from(content));
  return async url => {
    const path = new URL(url).pathname.split("/").slice(4).join("/");
    assert.ok(files.has(path), `Unexpected path: ${path}`);
    return files.get(path);
  };
}
async function temporary(t) {
  const path = await mkdtemp(join(tmpdir(), "mutsuna-dnd-kit-test-"));
  t.after(() => rm(path, { recursive: true, force: true }));
  for (const a of config.adaptations) for (const p of [...a.localFiles, ...a.tests]) await write(join(path, p), "local source\n");
  return path;
}

test("dnd-kit resolves its namespaced release tag and verifies the DOM package metadata", async () => {
  const calls = [];
  const resolved = await resolveRelease(config, undefined, async url => {
    calls.push(url);
    return Buffer.from(json(url.includes("registry.npmjs.org") ? { version: release.version } : { sha: release.commit }));
  });
  assert.deepEqual(resolved, release);
  assert.match(calls[1], /commits\/%40dnd-kit%2Fdom%400\.5\.1$/);
  const snapshot = await fetchSnapshot(config, release, fixture());
  assert.equal(JSON.parse(snapshot.source.get("package.json")).version, "0.0.0", "root version is not the published package version");
  await assert.rejects(fetchSnapshot(config, release, fixture({ "packages/dom/package.json": '{"version":"0.0.0","license":"MIT"}' })), /metadata/);
  await assert.rejects(fetchSnapshot(config, { ...release, tag: "v0.5.1" }, fixture()), /pinned/);
});

test("dnd-kit review preserves interact.js data and requires decisions and current local evidence", async t => {
  const path = await temporary(t);
  const sentinel = join(path, "upstream/interactjs/base/manifest.json");
  await write(sentinel, "previous interact state\n");
  await prepare(path, config, release, fixture());
  await assert.rejects(prepare(path, config, release, fixture()), /candidate already exists/);
  await assert.rejects(finalize(path, "dnd-kit"), /Review pending/);
  const { review } = await loadReview(path, "dnd-kit");
  assert.equal(review.entries[0].name, "sortable-touch");
  const summary = await readFile(join(path, "upstream/dnd-kit/candidate/SUMMARY.md"), "utf8");
  assert.match(summary, /pnpm review:dnd-kit -- sortable-touch/);
  assert.doesNotMatch(summary, /review:interact/);
  await assert.rejects(decide(path, "sortable-touch", "reviewed-no-change", "", "dnd-kit"), /non-empty/);
  await decide(path, "sortable-touch", "applied", "Ported touch delay and scroll arbitration", "dnd-kit");
  await write(join(path, config.adaptations[0].tests[0]), "test changed after review\n");
  await assert.rejects(finalize(path, "dnd-kit"), /evidence changed/);
  await decide(path, "sortable-touch", "applied", "Verified changed tests", "dnd-kit");
  await finalize(path, "dnd-kit");
  assert.equal((await readSnapshot(join(path, "upstream/dnd-kit/base"))).manifest.commit, release.commit);
  assert.equal(await readFile(sentinel, "utf8"), "previous interact state\n");
  assert.equal(await prepare(path, config, release, fixture()), false);
  await assert.rejects(loadReview(path, "../interactjs"), /Unknown upstream/);
});

test("dnd-kit dependency-context-only changes require manual review through its own CLI", async t => {
  const path = await temporary(t);
  await prepare(path, config, release, fixture());
  await decide(path, "sortable-touch", "applied", "bootstrap", "dnd-kit");
  await finalize(path, "dnd-kit");
  const next = { ...release, commit: "d".repeat(40) };
  await prepare(path, config, next, fixture({ "packages/geometry/src/distance/types.ts": "new type dependency\n" }));
  assert.deepEqual((await loadReview(path, "dnd-kit")).review.changedFiles, ["packages/geometry/src/distance/types.ts"]);
  const run = (...args) => spawnSync(process.execPath, [join(root, "scripts/review-dnd-kit-upstream.mjs"), ...args], {
    env: { ...process.env, MUTSUNA_UI_DND_KIT_ROOT: path }, encoding: "utf8",
  });
  assert.notEqual(run("sortable-touch", "--apply").status, 0);
  assert.equal(run("sortable-touch", "--decision", "reviewed-no-change", "--note", "No runtime type dependency copied").status, 0);
  assert.equal(run("--finalize").status, 0);
  assert.equal((await readSnapshot(join(path, "upstream/dnd-kit/base"))).manifest.commit, next.commit);
});

test("checked-in dnd-kit BASE preserves original hashes and the complete distributed license", async () => {
  const base = await readSnapshot(join(root, "upstream/dnd-kit/base"));
  assert.ok(base, "bootstrap must be reviewed before merging");
  assert.deepEqual(base.manifest.tracking, config);
  const license = base.source.get("LICENSE").toString().split("\n").map(line => line.trimEnd()).join("\n").trim();
  assert.ok((await readFile(join(root, "LICENSE"), "utf8")).includes(license));
});
