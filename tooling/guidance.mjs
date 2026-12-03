#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { guides } from "./guidance-index.mjs";
import { markdownSections } from "./markdown-sections.mjs";

const packageRoot = new URL("../", import.meta.url);
const { name, version, exports: exported } = JSON.parse(read("package.json"));
const publicEntries = Object.entries(exported)
  .filter(([subpath]) => subpath.startsWith("./") && !subpath.includes("*"))
  .map(([subpath, target]) => {
    const id = subpath.slice(2);
    return {
      id,
      description: `${name}/${id} の公開入口。`,
      modules: [id],
      file: typeof target === "string" ? target : target.types ?? target.default,
      aliases: [],
      kind: "public-api",
    };
  });
const guideIds = new Set(guides.map(({ id }) => id));
const catalog = [
  ...guides.map(guide => ({ ...guide, kind: "guide" })),
  ...publicEntries.filter(({ id }) => !guideIds.has(id)),
];
const byId = new Map(catalog.map(entry => [entry.id, entry]));
const segmenter = new Intl.Segmenter("ja", { granularity: "word" });

function read(path) {
  return readFileSync(new URL(path, packageRoot), "utf8");
}

function normalize(text) {
  return text.normalize("NFKC")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .replace(/@mutsuna\/ui\/?/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function words(text) {
  return [...segmenter.segment(text)]
    .filter(({ segment, isWordLike }) => isWordLike && segment.length >= 2)
    .map(({ segment }) => segment);
}

function printable({ id, kind, description, file, modules = [] }) {
  return { id, kind, description, source: file, imports: modules.map(module => `${name}/${module}`) };
}

function search(query) {
  if (query.normalize("NFKC").trim().toLowerCase() === name) return [printable(byId.get("getting-started"))];
  const text = normalize(query);
  if (!text) return [];
  const compact = text.replaceAll(" ", "");
  const queryWords = [...new Set(words(text))];
  return catalog
    .map(entry => {
      const terms = [entry.id, ...(entry.modules ?? []), ...entry.aliases].map(normalize);
      const compactTerms = terms.map(term => term.replaceAll(" ", ""));
      const description = normalize(entry.description).replaceAll(" ", "");
      const score = Math.max(0, ...compactTerms.map(term => {
        if (term === compact) return 1000;
        if (compact.length >= 2 && term.includes(compact)) return 400;
        if (term.length >= 2 && compact.includes(term)) return 300 + Math.min(term.length, 80);
        return 0;
      }));
      const keywords = queryWords.reduce((total, word) =>
        total + (terms.some(term => term.includes(word)) ? 20 : description.includes(word) ? 4 : 0), 0);
      return { entry, score: score + keywords };
    })
    .filter(result => result.score > 0)
    .sort((a, b) =>
      b.score - a.score || Number(b.entry.kind === "guide") - Number(a.entry.kind === "guide") ||
      a.entry.id.localeCompare(b.entry.id, "en"))
    .slice(0, 10)
    .map(({ entry }) => printable(entry));
}

function selectSections(markdown, titles) {
  const sections = markdownSections(markdown);
  return titles.map(title => {
    if (!sections.has(title)) throw new Error(`Missing guide section: ${title}`);
    return sections.get(title).join("\n").trim();
  }).join("\n\n");
}

function retrieve(entry) {
  const origin = `> ${name} ${version} · ${entry.file}\n\n`;
  if (entry.kind === "guide") {
    const markdown = read(entry.file).trim();
    return origin + (entry.sections ? selectSections(markdown, entry.sections) : markdown);
  }
  const related = guides.filter(guide => guide.modules?.includes(entry.id));
  return origin + [
    `# ${name}/${entry.id}`,
    "",
    `公開入口は \`${name}/${entry.id}\` です。この版の公開APIはパッケージ内の \`${entry.file}\` を確認してください。`,
    ...(related.length
      ? ["", "関連ガイド", ...related.map(guide => `- \`mutsuna-ui-guide retrieve ${guide.id}\` — ${guide.description}`)]
      : ["", "専用の利用ガイドは未登録です。propsやイベントは公開型を確認し、未宣言のdeep importは使わないでください。"]),
  ].join("\n");
}

const usage = [
  "Usage:",
  "  mutsuna-ui-guide search <query>",
  "  mutsuna-ui-guide retrieve <id>",
  "  mutsuna-ui-guide list",
  "  mutsuna-ui-guide --version",
].join("\n");
const [command, ...args] = process.argv.slice(2);
try {
  if (!command || (command === "--help" && args.length === 0)) {
    console.log(usage);
  } else if (command === "--version" && args.length === 0) {
    console.log(version);
  } else if (command === "list" && args.length === 0) {
    console.log(JSON.stringify(catalog.map(printable), null, 2));
  } else if (command === "search" && args.join(" ").trim()) {
    console.log(JSON.stringify(search(args.join(" ")), null, 2));
  } else if (command === "retrieve" && args.length === 1) {
    const entry = byId.get(args[0]);
    if (!entry) throw new Error(`Unknown guide: ${args[0]}. Use mutsuna-ui-guide search <query> or list.`);
    console.log(retrieve(entry));
  } else {
    console.error(usage);
    process.exitCode = 2;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
