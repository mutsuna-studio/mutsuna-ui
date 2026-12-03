import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { decide, fetchSnapshot, finalize, json, loadReview, prepare, readSnapshot, resolveRelease, validateConfig, write } from "../scripts/interaction-upstream-lib.mjs";

const root = join(import.meta.dirname, "..");
const config = validateConfig(JSON.parse(await readFile(join(root, "scripts/use-gesture-upstream.json"), "utf8")));
const release = { version: "10.3.1", tag: "@use-gesture/core@10.3.1", commit: "c".repeat(40) };
function fixture(changes = {}) {
  const files = new Map(config.files.map(path => [path, Buffer.from(`// ${path}\n`)]));
  files.set("LICENSE", Buffer.from("Copyright Example\nPermission is hereby granted\n"));
  files.set("package.json", Buffer.from(json({ name: "@use-gesture/root", version: "0.0.0", license: "MIT" })));
  files.set("packages/core/package.json", Buffer.from(json({ name: config.packageName, version: release.version, license: "MIT" })));
  for (const [path, content] of Object.entries(changes)) files.set(path, Buffer.from(content));
  return async url => {
    const path = new URL(url).pathname.split("/").slice(4).join("/");
    assert.ok(files.has(path), `Unexpected path: ${path}`);
    return files.get(path);
  };
}
async function temporary(t) {
  const path = await mkdtemp(join(tmpdir(), "mutsuna-use-gesture-test-"));
  t.after(() => rm(path, { recursive: true, force: true }));
  for (const a of config.adaptations) for (const p of [...a.localFiles, ...a.tests]) await write(join(path, p), "local source\n");
  return path;
}

test("use-gesture resolves its namespaced annotated release tag and verifies the core package metadata", async () => {
  const calls = [];
  const resolved = await resolveRelease(config, undefined, async url => {
    calls.push(url);
    return Buffer.from(json(url.includes("registry.npmjs.org") ? { version: release.version } : { sha: release.commit }));
  });
  assert.deepEqual(resolved, release);
  assert.match(calls[1], /commits\/%40use-gesture%2Fcore%4010\.3\.1$/);
  const snapshot = await fetchSnapshot(config, release, fixture());
  assert.equal(JSON.parse(snapshot.source.get("package.json")).version, "0.0.0", "root version is not the published package version");
  await assert.rejects(fetchSnapshot(config, release, fixture({ "packages/core/package.json": '{"version":"0.0.0","license":"MIT"}' })), /metadata/);
  await assert.rejects(fetchSnapshot(config, { ...release, tag: "v10.3.1" }, fixture()), /pinned/);
});

test("use-gesture review preserves interact.js data and requires decisions and current local evidence", async t => {
  const path = await temporary(t);
  const sentinel = join(path, "upstream/interactjs/base/manifest.json");
  await write(sentinel, "previous interact state\n");
  await prepare(path, config, release, fixture());
  await assert.rejects(prepare(path, config, release, fixture()), /candidate already exists/);
  await assert.rejects(finalize(path, "use-gesture"), /Review pending/);
  const { review } = await loadReview(path, "use-gesture");
  assert.equal(review.entries[0].name, "image-gesture-input");
  const summary = await readFile(join(path, "upstream/use-gesture/candidate/SUMMARY.md"), "utf8");
  assert.match(summary, /pnpm review:use-gesture -- image-gesture-input/);
  assert.doesNotMatch(summary, /review:interact/);
  await assert.rejects(decide(path, "image-gesture-input", "reviewed-no-change", "", "use-gesture"), /non-empty/);
  await decide(path, "image-gesture-input", "applied", "Ported geometry with existing unit policy", "use-gesture");
  await write(join(path, config.adaptations[0].tests[0]), "test changed after review\n");
  await assert.rejects(finalize(path, "use-gesture"), /evidence changed/);
  await decide(path, "image-gesture-input", "applied", "Verified changed tests", "use-gesture");
  await finalize(path, "use-gesture");
  assert.equal((await readSnapshot(join(path, "upstream/use-gesture/base"))).manifest.commit, release.commit);
  assert.equal(await readFile(sentinel, "utf8"), "previous interact state\n");
  assert.equal(await prepare(path, config, release, fixture()), false);
  await assert.rejects(loadReview(path, "../interactjs"), /Unknown upstream/);
});

test("use-gesture dependency-context-only changes require manual review through its own CLI", async t => {
  const path = await temporary(t);
  await prepare(path, config, release, fixture());
  await decide(path, "image-gesture-input", "applied", "bootstrap", "use-gesture");
  await finalize(path, "use-gesture");
  const next = { ...release, commit: "d".repeat(40) };
  await prepare(path, config, next, fixture({ "packages/core/src/types.ts": "new type dependency\n" }));
  assert.deepEqual((await loadReview(path, "use-gesture")).review.changedFiles, ["packages/core/src/types.ts"]);
  const run = (...args) => spawnSync(process.execPath, [join(root, "scripts/review-use-gesture-upstream.mjs"), ...args], {
    env: { ...process.env, MUTSUNA_UI_USE_GESTURE_ROOT: path }, encoding: "utf8",
  });
  assert.notEqual(run("image-gesture-input", "--apply").status, 0);
  assert.equal(run("image-gesture-input", "--decision", "reviewed-no-change", "--note", "No runtime type dependency copied").status, 0);
  assert.equal(run("--finalize").status, 0);
  assert.equal((await readSnapshot(join(path, "upstream/use-gesture/base"))).manifest.commit, next.commit);
});

test("checked-in use-gesture BASE preserves original hashes and the complete distributed license", async () => {
  const base = await readSnapshot(join(root, "upstream/use-gesture/base"));
  assert.ok(base, "bootstrap must be reviewed before merging");
  assert.deepEqual(base.manifest.tracking, config);
  const license = base.source.get("LICENSE").toString().split("\n").map(line => line.trimEnd()).join("\n").trim();
  assert.ok((await readFile(join(root, "LICENSE"), "utf8")).includes(license));
});
