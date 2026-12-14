import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import {
  buildReview, decide, exists, fetchSnapshot, finalize, hash, json, loadReview,
  prepare, readSnapshot, resolveRelease, validateConfig, write,
} from "../scripts/interact-upstream-lib.mjs";

const root = join(import.meta.dirname, "..");
const config = validateConfig(JSON.parse(await readFile(join(root, "scripts/interact-upstream.json"), "utf8")));
const release = { version: "1.10.28", tag: "v1.10.28", commit: "a".repeat(40) };
function fixture(changes = {}) {
  const files = new Map(config.files.map(path => [path, Buffer.from(`// ${path}\n`)]));
  files.set("package.json", Buffer.from(json({ version: release.version, license: "MIT" })));
  files.set("LICENSE", Buffer.from("Copyright Example\nPermission is hereby granted\n"));
  for (const [path, bytes] of Object.entries(changes)) files.set(path, Buffer.from(bytes));
  return async url => {
    const path = new URL(url).pathname.split("/").slice(4).join("/");
    assert.ok(files.has(path), `fixture requested unexpected path: ${path}`);
    return files.get(path);
  };
}
async function temporary(t) {
  const path = await mkdtemp(join(tmpdir(), "mutsuna-interact-test-"));
  t.after(() => rm(path, { recursive: true, force: true }));
  for (const a of config.adaptations) for (const p of [...a.localFiles, ...a.tests]) await write(join(path, p), "local source\n");
  return path;
}

test("interact release resolution pins a stable version to a full tag commit", async () => {
  const urls = [];
  const resolved = await resolveRelease(config, undefined, async url => {
    urls.push(url);
    return Buffer.from(json(url.includes("registry.npmjs.org") ? { version: "1.10.28" } : { sha: release.commit }));
  });
  assert.deepEqual(resolved, release);
  assert.match(urls[1], /commits\/v1\.10\.28$/);
  await assert.rejects(resolveRelease(config, "1.10.28-beta.1"), /stable/);
  await assert.rejects(resolveRelease(config, "1.10.28", async () => Buffer.from('{"sha":"short"}')), /full commit/);
});

test("snapshot keeps original bytes and rejects metadata or hash mismatches", async t => {
  const path = await temporary(t);
  const raw = "// original  \r\n";
  await prepare(path, config, release, fixture({ "packages/@interactjs/auto-start/hold.ts": raw }));
  const candidate = await readSnapshot(join(path, "upstream/interactjs/candidate"));
  assert.equal(candidate.source.get("packages/@interactjs/auto-start/hold.ts").toString(), raw);
  await write(join(path, "upstream/interactjs/candidate/source/LICENSE"), "tampered");
  await assert.rejects(readSnapshot(join(path, "upstream/interactjs/candidate")), /hash mismatch/);
  await assert.rejects(fetchSnapshot(config, release, fixture({ "package.json": '{"version":"9.0.0","license":"MIT"}' })), /metadata/);
});

test("candidate failure leaves BASE/local sources intact and never overwrites pending work", async t => {
  const path = await temporary(t);
  await assert.rejects(prepare(path, config, release, async () => { throw new Error("offline"); }), /offline/);
  assert.equal(await exists(join(path, "upstream/interactjs/candidate/manifest.json")), false);
  await prepare(path, config, release, fixture());
  const pending = await readFile(join(path, "upstream/interactjs/candidate/review.json"));
  await assert.rejects(prepare(path, config, release, fixture()), /candidate already exists/);
  assert.deepEqual(await readFile(join(path, "upstream/interactjs/candidate/review.json")), pending);
  await assert.rejects(finalize(path), /Review pending/);
  for (const p of config.adaptations[0].localFiles) assert.equal(await readFile(join(path, p), "utf8"), "local source\n");
});

test("manual review requires a reason, detects stale evidence, archives, and advances only after review", async t => {
  const path = await temporary(t);
  await prepare(path, config, release, fixture());
  await assert.rejects(decide(path, "drag-activation", "applied", ""), /non-empty/);
  await assert.rejects(decide(path, "unknown", "applied", "test"), /Unknown/);
  await decide(path, "drag-activation", "applied", "Ported hold with local thresholds; tests passed");
  await write(join(path, config.adaptations[0].localFiles[0]), "new local change\n");
  await assert.rejects(finalize(path), /evidence changed/);
  await decide(path, "drag-activation", "applied", "Reviewed the new local change and verified tests");
  await finalize(path);
  const base = await readSnapshot(join(path, "upstream/interactjs/base"));
  assert.equal(base.manifest.commit, release.commit);
  assert.equal(await exists(join(path, "upstream/interactjs/candidate/manifest.json")), false);
  const [archive] = await readdir(join(path, "upstream/interactjs/reviews"));
  const decision = JSON.parse(await readFile(join(path, "upstream/interactjs/reviews", archive, "review.json")));
  assert.equal(decision.entries[0].decision, "applied");
  assert.equal(await prepare(path, config, release, fixture()), false);

  const next = { ...release, commit: "b".repeat(40) };
  await prepare(path, config, next, fixture({ "packages/@interactjs/core/package.json": '{"dependencies":{"new-dependency":"1.0"}}' }));
  const { review } = await loadReview(path);
  assert.deepEqual(review.changedFiles, ["packages/@interactjs/core/package.json"]);
  assert.equal(review.entries[0].decision, "pending", "dependency-only changes also require review");
  assert.match(await readFile(join(path, "upstream/interactjs/candidate/UPSTREAM.diff"), "utf8"), /new-dependency/);
  await decide(path, "drag-activation", "reviewed-no-change", "Dependency belongs to the upstream plugin framework; local port does not use it");
  await finalize(path);
  assert.equal((await readSnapshot(join(path, "upstream/interactjs/base"))).manifest.commit, next.commit);
});

test("tracking changes at the same commit and removed files require explicit review", async t => {
  const path = await temporary(t);
  await prepare(path, config, release, fixture());
  await decide(path, "drag-activation", "applied", "bootstrap");
  await finalize(path);
  const before = await readSnapshot(join(path, "upstream/interactjs/base"));
  const changed = structuredClone(config);
  changed.files = changed.files.filter(p => p !== "packages/@interactjs/utils/hypot.ts");
  changed.adaptations[0].reason += " dependency mapping reviewed";
  assert.equal(await prepare(path, changed, release, fixture()), true);
  const { review, candidate } = await loadReview(path);
  assert.deepEqual(review.changedFiles, ["packages/@interactjs/utils/hypot.ts"]);
  assert.equal(buildReview(before, candidate).entries[0].decision, "pending");
  // The from/to fingerprints guard against a candidate or BASE changed during review.
  const manifest = candidate.manifest;
  manifest.version = "1.10.29";
  manifest.tag = "v1.10.29";
  await write(join(path, "upstream/interactjs/candidate/manifest.json"), json(manifest));
  await assert.rejects(loadReview(path), /does not match/);
});

test("tracking rejects path escapes and CLI rejects unsupported apply without mutations", async t => {
  for (const bad of ["../secret", "/etc/passwd", "x/../../secret", "x\\y", "."]) {
    assert.throws(() => validateConfig({ ...config, files: [...config.files, bad] }), /Unsafe path/);
  }
  const path = await temporary(t);
  await prepare(path, config, release, fixture());
  const run = (...args) => spawnSync(process.execPath, [join(root, "scripts/review-interact-upstream.mjs"), ...args], {
    env: { ...process.env, MUTSUNA_UI_INTERACT_ROOT: path }, encoding: "utf8",
  });
  const preview = run("drag-activation");
  assert.equal(preview.status, 0, preview.stderr);
  assert.match(preview.stdout, /pending/);
  assert.notEqual(run("drag-activation", "--apply").status, 0);
  assert.equal((await loadReview(path)).review.entries[0].decision, "pending");
  const result = run("drag-activation", "--decision", "reviewed-no-change", "--note", "No relevant changes");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(run("--finalize").status, 0);
});

test("checked-in interact BASE is verified and each tracked source has its original hash", async () => {
  const base = await readSnapshot(join(root, "upstream/interactjs/base"));
  assert.ok(base, "bootstrap must be reviewed before merging");
  assert.deepEqual(base.manifest.tracking, config);
  const metadata = base.source.get("package.json");
  assert.equal(hash(metadata), base.manifest.files.find(f => f.path === "package.json").sha256);
  if (base.manifest.version === "1.10.28") {
    const local = await readFile(join(root, "upstream/interactjs/base/source/package.json"), "utf8");
    assert.equal(local, metadata.toString().replace('"rollup": "4.7.0"', '"rollup": "4.59.0"'));
  }
  assert.equal(hash(base.source.get("LICENSE")), base.manifest.files.find(f => f.path === "LICENSE").sha256);
  const originalLicense = base.source.get("LICENSE").toString().split("\n").map(line => line.trimEnd()).join("\n").trim();
  assert.ok((await readFile(join(root, "LICENSE"), "utf8")).includes(originalLicense), "the distributed license must include the complete upstream notice");
});
