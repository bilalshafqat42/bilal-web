// Compares two records made by `seo-record.mjs` and says whether a redesign
// changed anything a search engine reads.
//
//   npm run seo-compare -- before after
//
// What must not change, per page: status, redirect, robots (meta and header),
// title, description, canonical, structured data, and inside <main> the text,
// headings, links with their text, and image alt text.
//
// What may change: the links in <header> and <footer>. Those are listed, not
// failed, so the change can be checked against what was agreed.
//
// Site-wide it also fails on: a sitemap URL that had an internal link and now
// has none, any internal link that does not answer 200, and any link target
// that answers differently from before.
//
// Exits 1 on any failure, so it can gate a merge.
import { readFileSync } from "node:fs";

const [a, b] = process.argv.slice(2);
if (!a || !b) {
  console.error("Usage: npm run seo-compare -- <before> <after>");
  process.exit(2);
}
const load = (name) => JSON.parse(readFileSync(new URL(`../.seo-records/${name}.json`, import.meta.url), "utf8"));
const before = load(a);
const after = load(b);

const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const failures = [];
const fail = (page, field, detail) => failures.push({ page, field, detail });

/** First point where two lists part, for a readable report. */
const firstDiff = (x, y) => {
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) {
    if (JSON.stringify(x[i]) !== JSON.stringify(y[i])) {
      return `#${i}: ${JSON.stringify(x[i]) ?? "(none)"} -> ${JSON.stringify(y[i]) ?? "(none)"}`;
    }
  }
  return "";
};
const textDiff = (x, y) => {
  let i = 0;
  while (i < x.length && x[i] === y[i]) i++;
  return `at char ${i}: "${x.slice(Math.max(0, i - 40), i + 60)}" -> "${y.slice(Math.max(0, i - 40), i + 60)}"`;
};

const SCALAR = ["status", "location", "xRobots", "title", "description", "canonical", "robots"];

for (const path of Object.keys(before.pages)) {
  const x = before.pages[path];
  const y = after.pages[path];
  if (!y) {
    fail(path, "sitemap", "missing from the new sitemap");
    continue;
  }
  for (const f of SCALAR) if (x[f] !== y[f]) fail(path, f, `${JSON.stringify(x[f])} -> ${JSON.stringify(y[f])}`);
  if (!same(x.schema, y.schema)) fail(path, "structured data", "changed");
  if (x.main.text !== y.main.text) fail(path, "main text", textDiff(x.main.text, y.main.text));
  for (const f of ["headings", "links", "alts"]) {
    if (!same(x.main[f], y.main[f])) fail(path, `main ${f}`, firstDiff(x.main[f], y.main[f]));
  }
}
for (const path of Object.keys(after.pages)) {
  if (!before.pages[path]) fail(path, "sitemap", "new in the sitemap");
}

// Inbound links: who links to each sitemap URL, anywhere on the page.
const inbound = (rec) => {
  const count = Object.fromEntries(Object.keys(rec.pages).map((p) => [p, new Set()]));
  for (const [from, page] of Object.entries(rec.pages)) {
    for (const l of page.allLinks) {
      const to = l.href.split("#")[0] || "/";
      if (to !== from && count[to]) count[to].add(from);
    }
  }
  return count;
};
const inA = inbound(before);
const inB = inbound(after);
const orphans = [];
for (const [path, set] of Object.entries(inB)) {
  if (path === "/") continue;
  if (set.size === 0) {
    orphans.push(path);
    fail(path, "inbound links", `none (before: ${inA[path]?.size ?? 0} pages)`);
  }
}

// Link targets: every one must answer 200, and none may change status.
const broken = Object.entries(after.linkStatus).filter(([, s]) => s !== 200);
for (const [t, s] of broken) fail(t, "link target", `answers ${s}`);
for (const [t, s] of Object.entries(after.linkStatus)) {
  if (before.linkStatus[t] !== undefined && before.linkStatus[t] !== s) {
    fail(t, "link target", `was ${before.linkStatus[t]}, now ${s}`);
  }
}

// Header and footer: allowed to change, so reported rather than failed.
const chrome = (rec, region) => {
  const set = new Set();
  for (const p of Object.values(rec.pages)) for (const l of p[region]) set.add(`${l.href} | ${l.text}`);
  return set;
};
const chromeDiff = (region) => {
  const x = chrome(before, region);
  const y = chrome(after, region);
  return { removed: [...x].filter((l) => !y.has(l)).sort(), added: [...y].filter((l) => !x.has(l)).sort() };
};
const header = chromeDiff("header");
const footer = chromeDiff("footer");

// Report.
const pages = Object.keys(before.pages).length;
const byField = {};
for (const f of failures) byField[f.field] = (byField[f.field] ?? 0) + 1;
const row = (label, n) => console.log(`| ${label} | ${n === 0 ? "same" : `${n} different`} |`);

console.log(`\nSEO comparison: ${a} (${before.at}) vs ${b} (${after.at}), ${pages} sitemap URLs\n`);
console.log("| Check | Result |\n|---|---|");
row("Status, redirects, robots", (byField.status ?? 0) + (byField.location ?? 0) + (byField.xRobots ?? 0) + (byField.robots ?? 0));
row("Titles", byField.title ?? 0);
row("Descriptions", byField.description ?? 0);
row("Canonicals", byField.canonical ?? 0);
row("Structured data", byField["structured data"] ?? 0);
row("Main text", byField["main text"] ?? 0);
row("Main headings", byField["main headings"] ?? 0);
row("Main links and link text", byField["main links"] ?? 0);
row("Image alt text", byField["main alts"] ?? 0);
row("Pages with no inbound link", orphans.length);
row("Link targets not answering 200 or changed", byField["link target"] ?? 0);
row("Sitemap URLs added or removed", byField.sitemap ?? 0);
console.log(
  `| Header links (allowed to change) | ${header.removed.length} removed, ${header.added.length} added |`,
);
console.log(
  `| Footer links (allowed to change) | ${footer.removed.length} removed, ${footer.added.length} added |`,
);

const show = (title, list) => {
  if (!list.length) return;
  console.log(`\n${title}`);
  for (const l of list) console.log(`  ${l}`);
};
show("Header links removed:", header.removed);
show("Header links added:", header.added);
show("Footer links removed:", footer.removed);
show("Footer links added:", footer.added);

if (failures.length) {
  console.log(`\nFAILURES (${failures.length}):`);
  for (const f of failures.slice(0, 80)) console.log(`  ${f.page}  [${f.field}]  ${f.detail}`);
  if (failures.length > 80) console.log(`  ...and ${failures.length - 80} more`);
  process.exit(1);
}
console.log("\nNo differences outside the header and footer.");
