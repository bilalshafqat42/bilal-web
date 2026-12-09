/**
 * Ranking guard, run as a git pre-commit hook (.githooks/pre-commit).
 *
 * Blocks a commit that takes a tracked keyword out of a title, meta title,
 * headline or description, the change that cost the main keyword three weeks
 * on 2026-11-11 (commit c71a613 retitled the vs-agency article without
 * "freelance digital marketer in Dubai"; Google dropped it 12 Nov to 1 Dec).
 *
 * How: for each staged file, take the title-like lines the commit removes and
 * the title-like lines it adds. A keyword that appears in a removed one and in
 * no added one, in the same file, is a keyword being taken off a page.
 * Keywords are matched with optional stop words (scripts/lib/score.mjs).
 *
 * To commit anyway, after checking Search Console shows that page does not
 * rank for the keyword: git commit --no-verify
 */
import { execSync } from "child_process";
import { kwRegex } from "./lib/score.mjs";
import { TRACKED } from "./lib/tracked.mjs";

const KEYWORDS = [
  ...new Set([
    ...TRACKED.map(([, k]) => k),
    "digital marketing freelancer in dubai",
    "freelance digital marketing dubai",
    "freelance web developer dubai",
    "real estate crm dubai",
    "how much does a website cost in dubai",
  ]),
];

// Title-like fields across the blog JSON, service data and page metadata.
const FIELD = /["']?\b(title|metaTitle|seoTitle|headline|h1|description|metaDescription)\b["']?\s*[:=]/;

const files = execSync("git diff --cached --name-only --diff-filter=M", { encoding: "utf8" })
  .split("\n")
  .filter((f) => /\.(json|ts|tsx|mdx?)$/.test(f) && f.startsWith("src/"));

const problems = [];
for (const file of files) {
  const diff = execSync(`git diff --cached -U0 -- "${file}"`, { encoding: "utf8" }).split("\n");
  const removed = diff.filter((l) => l.startsWith("-") && !l.startsWith("---") && FIELD.test(l));
  const added = diff.filter((l) => l.startsWith("+") && !l.startsWith("+++") && FIELD.test(l));
  for (const kw of KEYWORDS) {
    const re = kwRegex(kw);
    const was = removed.find((l) => re.test(l));
    if (was && !added.some((l) => re.test(l))) problems.push({ file, kw, line: was.slice(1).trim() });
  }
}

if (problems.length) {
  console.error("\n  RANKING GUARD: this commit takes a tracked keyword out of a title or description.\n");
  for (const p of problems) console.error(`    ${p.file}\n      keyword: ${p.kw}\n      was:     ${p.line.slice(0, 140)}\n`);
  console.error("  On 11 Nov this exact change cost the main keyword three weeks in Google.");
  console.error("  Keep the keyword, or check Search Console first and commit with --no-verify.\n");
  process.exit(1);
}
