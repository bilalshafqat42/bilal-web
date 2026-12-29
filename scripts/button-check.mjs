// Fails if a page passes anything but outside spacing to a Button.
//
//   npm run button-check
//
// Added 2026-12-29 with the shared `Button`. The look of every button lives in
// `src/components/ui/Button.tsx`; a call site may only add margin (`mt-9`,
// `md:ml-4`). A colour, corner, font size, padding or `style` passed in at one
// call site is how the old buttons drifted into four sizes, so this catches it
// before review does. Checks `<Button` and `<BookButton` in every .tsx file.
import { readdirSync, readFileSync } from "node:fs";

const ROOT = new URL("../src/", import.meta.url);
const files = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? files(new URL(`${d.name}/`, dir)) : d.name.endsWith(".tsx") ? [new URL(d.name, dir)] : [],
  );

// Any variant prefixes (`md:`, `hover:`), an optional minus, then a margin.
const MARGIN = /^(?:[a-z0-9-]+:)*-?m[trblxyse]?-[\w.[\]/-]+$/;

const problems = [];
for (const file of files(ROOT)) {
  const src = readFileSync(file, "utf8");
  const rel = file.pathname.slice(ROOT.pathname.length);
  for (const m of src.matchAll(/<(Button|BookButton)\b([^>]*?)\/?>/gs)) {
    const line = src.slice(0, m.index).split("\n").length;
    const props = m[2];
    if (/\bstyle=/.test(props)) problems.push(`${rel}:${line}  <${m[1]}> is given a style prop`);
    const cls = props.match(/className=(?:"([^"]*)"|\{`([^`]*)`\}|\{"([^"]*)"\})/);
    if (!cls) {
      if (/className=\{/.test(props)) problems.push(`${rel}:${line}  <${m[1]}> className is not a plain string`);
      continue;
    }
    const value = cls[1] ?? cls[2] ?? cls[3];
    for (const token of value.split(/\s+/).filter(Boolean)) {
      if (token.includes("${")) continue;
      if (!MARGIN.test(token)) problems.push(`${rel}:${line}  <${m[1]}> className "${token}" is not outside spacing`);
    }
  }
}

if (problems.length) {
  console.log(`Button check: ${problems.length} problem(s). Only margin classes may be passed; add a variant to Button.tsx instead.\n`);
  for (const p of problems) console.log(`  ${p}`);
  process.exit(1);
}
console.log("Button check: every Button and BookButton call site passes spacing only.");
