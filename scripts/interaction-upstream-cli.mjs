import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { decide, finalize, loadReview, prepare, profileFor, resolveRelease, validateConfig } from "./interaction-upstream-lib.mjs";

export async function syncCLI({ command, configFile, rootEnv }) {
  const root = process.env[rootEnv] ? resolve(process.env[rootEnv]) : resolve(import.meta.dirname, "..");
  const args = process.argv.slice(2).filter(a => a !== "--");
  if (args.length && (args.length !== 2 || args[0] !== "--version")) throw new Error(`Usage: sync:${command} [--version x.y.z]`);
  const config = validateConfig(JSON.parse(await readFile(join(root, "scripts", configFile), "utf8")));
  const profile = profileFor(config);
  if (profile.command !== command) throw new Error("Tracking configuration belongs to another command");
  const release = await resolveRelease(config, args[1]);
  const changed = await prepare(root, config, release);
  console.log(changed ? `Prepared ${config.packageName} ${release.tag} (${release.commit}). Review upstream/${profile.id}/candidate/SUMMARY.md with pnpm review:${command} -- ${config.adaptations[0].name}; src/lib was not modified.` : "Already at the reviewed BASE.");
}

export async function reviewCLI({ id, command, rootEnv }) {
  const root = process.env[rootEnv] ? resolve(process.env[rootEnv]) : resolve(import.meta.dirname, "..");
  const args = process.argv.slice(2).filter(a => a !== "--");
  if (args.length === 1 && args[0] === "--finalize") {
    await finalize(root, id);
    console.log("Review archived; candidate is now the reviewed BASE.");
    return;
  }
  const name = args.shift();
  let decision, note;
  while (args.length) {
    const flag = args.shift();
    const value = args.shift();
    if (!value || value.startsWith("--")) throw new Error(`${flag} requires a value`);
    if (flag === "--decision" && decision === undefined) decision = value;
    else if (flag === "--note" && note === undefined) note = value;
    else throw new Error(`Unknown or repeated option: ${flag}`);
  }
  if (!name || name.startsWith("--") || (note !== undefined && decision === undefined)) throw new Error(`Specify an adaptation for review:${command}, optionally --decision and --note, or --finalize`);
  if (decision !== undefined) await decide(root, name, decision, note, id);
  const { review } = await loadReview(root, id);
  const entry = review.entries.find(a => a.name === name);
  if (!entry) throw new Error(`Unknown adaptation: ${name}`);
  console.log(JSON.stringify({ ...entry, changedFiles: review.changedFiles }, null, 2));
  console.log(`Original diff: upstream/${id}/candidate/UPSTREAM.diff. Edit the adaptation explicitly; no automatic apply.`);
}
