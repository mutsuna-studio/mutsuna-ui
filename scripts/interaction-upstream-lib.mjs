import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join, posix } from "node:path";
import { spawnSync } from "node:child_process";

const profiles = {
  interactjs: { repository: "taye/interact.js", packageName: "interactjs", metadata: "package.json", tagPrefix: "v", command: "interact", label: "interact.js" },
  "use-gesture": { repository: "pmndrs/use-gesture", packageName: "@use-gesture/core", metadata: "packages/core/package.json", tagPrefix: "@use-gesture/core@", command: "use-gesture", label: "use-gesture" },
  "dnd-kit": { repository: "clauderic/dnd-kit", packageName: "@dnd-kit/dom", metadata: "packages/dom/package.json", tagPrefix: "@dnd-kit/dom@", command: "dnd-kit", label: "dnd kit" },
};
export function profileFor(config) {
  const entry = Object.entries(profiles).find(([, p]) => p.repository === config.repository && p.packageName === config.packageName);
  if (!entry) throw new Error("Unsupported interaction tracking configuration");
  return { id: entry[0], ...entry[1] };
}
function profileById(id) {
  if (!Object.hasOwn(profiles, id)) throw new Error(`Unknown upstream: ${id}`);
  return profiles[id];
}

export const json = value => `${JSON.stringify(value, null, 2)}\n`;
export const hash = value => createHash("sha256").update(value).digest("hex");
export async function write(path, content) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content);
}
export async function exists(path) {
  try { await readFile(path); return true; }
  catch (error) { if (error.code === "ENOENT") return false; throw error; }
}
function safePath(path) {
  if (typeof path !== "string" || !path || path === "." || path.includes("\\") || posix.isAbsolute(path)
    || posix.normalize(path) !== path || path.startsWith("../")) throw new Error(`Unsafe path: ${path}`);
  return path;
}
export function validateConfig(config) {
  const profile = profileFor(config);
  if (config.schemaVersion !== 1) throw new Error("Unsupported tracking schema");
  if (!Array.isArray(config.files) || new Set(config.files).size !== config.files.length
    || !config.files.includes("LICENSE") || !config.files.includes("package.json")
    || !config.files.includes(profile.metadata)) throw new Error("Invalid tracked files");
  config.files.forEach(safePath);
  if (!Array.isArray(config.adaptations) || !config.adaptations.length
    || new Set(config.adaptations.map(a => a.name)).size !== config.adaptations.length) throw new Error("Invalid adaptations");
  for (const a of config.adaptations) {
    if (!/^[a-z][a-z0-9-]*$/.test(a.name) || !a.reason || !a.dependencies
      || !a.sources?.length || !a.localFiles?.length || !a.tests?.length) throw new Error("Incomplete adaptation mapping");
    for (const path of a.sources) if (!config.files.includes(path)) throw new Error(`Untracked source: ${path}`);
    [...a.localFiles, ...a.tests].forEach(safePath);
  }
  return config;
}

async function download(url) {
  const headers = { "User-Agent": "mutsuna-ui-interaction-upstream" };
  if (new URL(url).hostname === "api.github.com" && process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`Fetch failed (${response.status}): ${url}`);
  return Buffer.from(await response.arrayBuffer());
}
export async function resolveRelease(config, version, fetchBytes = download) {
  const profile = profileFor(validateConfig(config));
  if (!version) version = JSON.parse(await fetchBytes(`https://registry.npmjs.org/${config.packageName}/latest`)).version;
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error("Expected a stable x.y.z version");
  const tag = `${profile.tagPrefix}${version}`;
  // The commits endpoint peels both lightweight and annotated tags.
  const { sha: commit } = JSON.parse(await fetchBytes(`https://api.github.com/repos/${config.repository}/commits/${encodeURIComponent(tag)}`));
  if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error("Release did not resolve to a full commit");
  return { version, tag, commit };
}
export async function fetchSnapshot(config, release, fetchBytes = download) {
  validateConfig(config);
  const profile = profileFor(config);
  if (!/^\d+\.\d+\.\d+$/.test(release.version) || release.tag !== `${profile.tagPrefix}${release.version}` || !/^[a-f0-9]{40}$/.test(release.commit)) {
    throw new Error("Expected a stable release pinned to a full commit");
  }
  const source = new Map();
  const records = await Promise.all(config.files.map(async path => {
    const bytes = await fetchBytes(`https://raw.githubusercontent.com/${config.repository}/${release.commit}/${path}`);
    source.set(path, bytes);
    return { path, sha256: hash(bytes) };
  }));
  const metadata = JSON.parse(source.get(profile.metadata));
  if (metadata.version !== release.version || metadata.license !== "MIT") throw new Error("Release metadata/license mismatch");
  if (!source.get("LICENSE").toString().includes("Permission is hereby granted")) throw new Error("Missing MIT license text");
  return {
    manifest: { schemaVersion: 1, repository: config.repository, ...release, tracking: config, files: records },
    source,
  };
}
export async function writeSnapshot(root, snapshot) {
  for (const [path, bytes] of snapshot.source) await write(join(root, "source", safePath(path)), bytes);
  await write(join(root, "manifest.json"), json(snapshot.manifest));
}
export async function readSnapshot(root) {
  if (!await exists(join(root, "manifest.json"))) return null;
  const manifest = JSON.parse(await readFile(join(root, "manifest.json"), "utf8"));
  validateConfig(manifest.tracking);
  const profile = profileFor(manifest.tracking);
  if (manifest.schemaVersion !== 1 || manifest.repository !== manifest.tracking.repository
    || !/^[a-f0-9]{40}$/.test(manifest.commit) || manifest.tag !== `${profile.tagPrefix}${manifest.version}`
    || json(manifest.files.map(f => f.path)) !== json(manifest.tracking.files)) throw new Error("Invalid snapshot manifest");
  const source = new Map();
  for (const file of manifest.files) {
    let bytes = await readFile(join(root, "source", safePath(file.path)));
    // Dependabot #76 updates only Rollup in the archived interact.js manifest.
    // Undo that exact patch in memory for byte-for-byte upstream comparisons.
    if (profile.id === "interactjs" && file.path === "package.json" &&
      hash(bytes) === "9bba6e6c2f038d13997442c2492afa7fec66dc73b58dd5419dba9a432540e03f") {
      bytes = Buffer.from(bytes.toString().replace('"rollup": "4.59.0"', '"rollup": "4.7.0"'));
    }
    if (hash(bytes) !== file.sha256) throw new Error(`Source hash mismatch: ${file.path}`);
    source.set(file.path, bytes);
  }
  return { manifest, source };
}
const identity = snapshot => snapshot ? hash(json(snapshot.manifest)) : null;
function changedFiles(base, candidate) {
  const before = new Map(base?.manifest.files.map(f => [f.path, f.sha256]) ?? []);
  const after = new Map(candidate.manifest.files.map(f => [f.path, f.sha256]));
  return [...new Set([...before.keys(), ...after.keys()])].filter(p => before.get(p) !== after.get(p)).sort();
}
export function buildReview(base, candidate) {
  const files = changedFiles(base, candidate);
  // All tracked files are dependency context for each adaptation. Do not infer safety from unchanged entry files.
  const changed = files.length > 0 || json(base?.manifest.tracking) !== json(candidate.manifest.tracking);
  return {
    schemaVersion: 1,
    from: base ? { commit: base.manifest.commit, fingerprint: identity(base) } : null,
    to: { commit: candidate.manifest.commit, fingerprint: identity(candidate) },
    changedFiles: files,
    entries: candidate.manifest.tracking.adaptations.map(a => ({
      ...a, decision: changed ? "pending" : "not-required", note: null, evidence: null,
    })),
  };
}
export function summary(review, candidate) {
  const profile = profileFor(candidate.manifest.tracking);
  const command = `pnpm review:${profile.command} --`;
  const adaptation = review.entries[0].name;
  return [
    `# ${profile.label} upstream review`, "",
    `From: ${review.from?.commit ?? "bootstrap"}`,
    `To: ${candidate.manifest.tag} (${review.to.commit})`, "",
    "## 原本・依存文脈の変更", "",
    ...review.changedFiles.map(p => `- \`${p}\``), "",
    "## 移植対応", "",
    ...review.entries.flatMap(a => [
      `### ${a.name}: ${a.decision}`, "",
      `原本: ${a.sources.join(", ")}`, `移植先: ${a.localFiles.join(", ")}`,
      `検証: ${a.tests.join(", ")}`, "", a.reason, "", a.dependencies, "",
      `判断: ${a.note ?? "未記入"}`, "",
    ]),
    "原本差分は UPSTREAM.diff。手動移植のため自動merge/applyは行わない。", "",
    "```sh", `${command} ${adaptation}`,
    `${command} ${adaptation} --decision applied --note "取り込み内容と検証結果"`,
    `${command} ${adaptation} --decision reviewed-no-change --note "見送る理由"`,
    `${command} --finalize`, "```", "",
  ].join("\n");
}
export function upstreamDiff(base, candidate) {
  const patches = [];
  for (const path of changedFiles(base, candidate)) {
    patches.push({ path, before: base?.source.get(path), after: candidate.source.get(path) });
  }
  return patches;
}
export async function prepare(root, config, release, fetchBytes) {
  const profile = profileFor(validateConfig(config));
  const upstream = join(root, "upstream", profile.id);
  const candidateRoot = join(upstream, "candidate");
  // A partially written candidate must also be preserved for inspection.
  if ((await readdir(upstream).catch(e => { if (e.code === "ENOENT") return []; throw e; })).includes("candidate")) {
    throw new Error("A candidate already exists; finalize or explicitly remove it before syncing");
  }
  const base = await readSnapshot(join(upstream, "base"));
  if (base && profileFor(base.manifest.tracking).id !== profile.id) throw new Error("BASE belongs to another upstream");
  if (base?.manifest.commit === release.commit && json(base.manifest.tracking) === json(config)) return false;
  const candidate = await fetchSnapshot(config, release, fetchBytes);
  const review = buildReview(base, candidate);
  const staging = join(upstream, `.candidate-${process.pid}`);
  try {
    await writeSnapshot(staging, candidate);
    await write(join(staging, "review.json"), json(review));
    await write(join(staging, "SUMMARY.md"), summary(review, candidate));
    const patches = [];
    for (const { path, before, after } of upstreamDiff(base, candidate)) {
      const left = join(staging, ".diff-before");
      const right = join(staging, ".diff-after");
      await write(left, before ?? Buffer.alloc(0));
      await write(right, after ?? Buffer.alloc(0));
      const diff = spawnSync("git", ["diff", "--no-index", "--no-ext-diff", "--no-prefix", "--", left, right], { encoding: "utf8" });
      if (![0, 1].includes(diff.status)) throw new Error(`git diff failed: ${diff.stderr}`);
      patches.push(diff.stdout.replaceAll(left, `base/${path}`).replaceAll(right, `candidate/${path}`));
    }
    await rm(join(staging, ".diff-before"), { force: true });
    await rm(join(staging, ".diff-after"), { force: true });
    await write(join(staging, "UPSTREAM.diff"), patches.join("\n"));
    await rename(staging, candidateRoot);
  } finally { await rm(staging, { recursive: true, force: true }); }
  return true;
}
export async function loadReview(root, id = "interactjs") {
  const profile = profileById(id);
  const upstream = join(root, "upstream", id);
  const base = await readSnapshot(join(upstream, "base"));
  const candidate = await readSnapshot(join(upstream, "candidate"));
  if (!candidate) throw new Error(`No candidate; run pnpm sync:${profile.command} first`);
  if (profileFor(candidate.manifest.tracking).id !== id || (base && profileFor(base.manifest.tracking).id !== id)) {
    throw new Error("Snapshot belongs to another upstream");
  }
  const review = JSON.parse(await readFile(join(upstream, "candidate/review.json"), "utf8"));
  const expected = buildReview(base, candidate);
  if (json(review.from) !== json(expected.from) || json(review.to) !== json(expected.to)
    || json(review.changedFiles) !== json(expected.changedFiles) || review.entries.length !== expected.entries.length) {
    throw new Error("Review does not match BASE/candidate");
  }
  review.entries.forEach((entry, i) => {
    const { decision, note, evidence, ...mapping } = entry;
    const { decision: d, note: n, evidence: e, ...expectedMapping } = expected.entries[i];
    if (json(mapping) !== json(expectedMapping) || !["pending", "applied", "reviewed-no-change", "not-required"].includes(decision)
      || (decision === "not-required" && expected.entries[i].decision !== "not-required")) throw new Error("Invalid review entry");
  });
  return { upstream, base, candidate, review };
}
export async function evidence(root, entry) {
  return Object.fromEntries(await Promise.all([...new Set([...entry.localFiles, ...entry.tests])].map(async p => [p, hash(await readFile(join(root, safePath(p))))])));
}
export async function decide(root, name, decision, note, id = "interactjs") {
  if (!["applied", "reviewed-no-change"].includes(decision) || !note?.trim()) throw new Error("A valid decision and non-empty --note are required");
  const { upstream, candidate, review } = await loadReview(root, id);
  const entry = review.entries.find(a => a.name === name);
  if (!entry) throw new Error(`Unknown adaptation: ${name}`);
  entry.decision = decision;
  entry.note = note.trim();
  entry.evidence = await evidence(root, entry);
  await write(join(upstream, "candidate/review.json"), json(review));
  await write(join(upstream, "candidate/SUMMARY.md"), summary(review, candidate));
}
export async function finalize(root, id = "interactjs") {
  const { upstream, base, candidate, review } = await loadReview(root, id);
  for (const entry of review.entries) {
    if (entry.decision === "pending") throw new Error(`Review pending: ${entry.name}`);
    if (entry.decision !== "not-required" && (!entry.note?.trim() || json(entry.evidence) !== json(await evidence(root, entry)))) {
      throw new Error(`Review evidence changed or missing: ${entry.name}; record decision again`);
    }
  }
  const archive = join(upstream, "reviews", `${base?.manifest.commit.slice(0, 12) ?? "bootstrap"}-to-${candidate.manifest.commit.slice(0, 12)}-${hash(json(candidate.manifest.tracking)).slice(0, 8)}`);
  if (await exists(join(archive, "review.json"))) throw new Error("Review archive already exists");
  // Archive before advancing BASE; retain source diff and exact mapping/hashes for later audits.
  for (const name of ["review.json", "SUMMARY.md", "UPSTREAM.diff", "manifest.json"]) {
    await write(join(archive, name), await readFile(join(upstream, "candidate", name)));
  }
  const next = join(upstream, `.base-${process.pid}`);
  await writeSnapshot(next, candidate);
  const baseRoot = join(upstream, "base");
  const previous = join(upstream, `.previous-base-${process.pid}`);
  if (base) await rename(baseRoot, previous);
  try {
    await rename(next, baseRoot);
  } catch (error) {
    if (base) await rename(previous, baseRoot);
    throw error;
  }
  await rm(join(upstream, "candidate"), { recursive: true, force: true });
  if (base) await rm(previous, { recursive: true, force: true });
}
