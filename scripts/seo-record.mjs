// Records what every sitemap URL says to a search engine, so a redesign can be
// checked against it. Pair with `seo-compare.mjs`.
//
//   npm run build && npx next start -p 3100
//   npm run seo-record -- --base http://localhost:3100 --out before
//   ...make the change, rebuild, restart...
//   npm run seo-record -- --base http://localhost:3100 --out after
//   npm run seo-compare -- before after
//
// Added 2026-12-29 for the navbar redesign, and kept for the redesigns after
// it. Records land in `.seo-records/` (gitignored): they are measurements of a
// build, not source, and a "before" taken from the old build cannot be
// re-taken once the code has changed, so they must survive branch switches.
//
// Reads the rendered HTML, like every measuring script here. Splits each page
// into head, <header>, <main> and <footer>, because a redesign of the chrome
// is allowed to change the header and footer but nothing inside <main>.
import { mkdirSync, writeFileSync } from "node:fs";
import { fetchPage } from "./lib/fetchPage.mjs";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};

const BASE = arg("base", "http://localhost:3100").replace(/\/$/, "");
const OUT = arg("out", "record");
const DIR = new URL("../.seo-records/", import.meta.url);
const SITE = "https://bilalshafqat.com";

const decode = (s) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));

// Inline tags (a link inside a sentence, bold, code) join their text to the
// words around them without a space, as a browser shows it: "back-end</a>,"
// reads "back-end,". Every other tag separates words.
const INLINE = /<\/?(?:a|abbr|b|code|em|i|kbd|mark|small|span|strong|sub|sup|time|u)\b[^>]*>/gi;
const clean = (s) => decode(s.replace(INLINE, "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}=(?:"([^"]*)"|'([^']*)')`, "i"));
  return m ? decode(m[1] ?? m[2]) : null;
};

/** Drops what a reader and a crawler never see as text. */
const stripInvisible = (html) =>
  html
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<template\b[\s\S]*?<\/template>/gi, " ")
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, " ");

/** The first element of `tag` and everything inside it, or "". Regions on
 *  this site are not nested in themselves, so the first close tag after the
 *  first open tag is the right one. */
const region = (html, tag) => {
  const m = html.match(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, "i"));
  return m ? m[0] : "";
};

/** Internal links as path plus link text, in page order. */
const links = (html) => {
  const out = [];
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    let href = attr(m[1], "href");
    if (!href) continue;
    if (href.startsWith(SITE)) href = href.slice(SITE.length) || "/";
    if (!href.startsWith("/") || href.startsWith("//")) continue;
    const label = clean(m[2]) || attr(m[1], "aria-label") || "";
    out.push({ href, text: label });
  }
  return out;
};

const headings = (html) =>
  [...html.matchAll(/<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => `${m[1].toLowerCase()}: ${clean(m[2])}`);

const alts = (html) =>
  [...html.matchAll(/<img\b([^>]*)>/gi)].map((m) => `${attr(m[1], "src") ?? ""} | ${attr(m[1], "alt") ?? "(no alt)"}`);

const meta = (head, name) => {
  for (const m of head.matchAll(/<meta\b[^>]*>/gi)) {
    if ((attr(m[0], "name") ?? attr(m[0], "property")) === name) return attr(m[0], "content");
  }
  return null;
};

async function record(path) {
  const res = await fetchPage(BASE + path, { redirect: "manual" });
  const raw = await res.text();
  const head = region(raw, "head");
  const body = stripInvisible(raw);
  const main = region(body, "main");
  const canonical = head.match(/<link\b[^>]*rel="canonical"[^>]*>/i);
  return {
    status: res.status,
    location: res.headers?.get?.("location") ?? null,
    xRobots: res.headers?.get?.("x-robots-tag") ?? null,
    title: clean(head.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? ""),
    description: meta(head, "description"),
    canonical: canonical ? attr(canonical[0], "href") : null,
    robots: meta(head, "robots"),
    schema: [...raw.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map((m) =>
      m[1].trim(),
    ),
    main: {
      text: clean(main),
      headings: headings(main),
      links: links(main),
      alts: alts(region(raw, "main")),
    },
    // Whole page, for the counts that do not care which region a link is in.
    allHeadings: headings(body),
    header: links(region(body, "header")),
    footer: links(region(body, "footer")),
    allLinks: links(body),
  };
}

const sitemapXml = await (await fetchPage(`${BASE}/sitemap.xml`)).text();
const paths = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => {
  const u = new URL(decode(m[1]));
  return u.pathname + u.search;
});
if (!paths.length) throw new Error(`No URLs in ${BASE}/sitemap.xml`);

const pages = {};
let done = 0;
for (const path of paths) {
  pages[path] = await record(path);
  if (++done % 25 === 0) console.log(`  ${done}/${paths.length}`);
}

// Every internal link target on the site, sitemap or not, with the status it
// answers. A redesign may not add a broken link or a redirect.
const targets = new Set();
for (const p of Object.values(pages)) for (const l of p.allLinks) targets.add(l.href.split("#")[0] || "/");
const linkStatus = {};
for (const t of [...targets].sort()) {
  if (pages[t]) {
    linkStatus[t] = pages[t].status;
    continue;
  }
  const r = await fetchPage(BASE + t, { redirect: "manual", method: "GET" });
  linkStatus[t] = r.status;
}

mkdirSync(DIR, { recursive: true });
const file = new URL(`${OUT}.json`, DIR);
writeFileSync(file, JSON.stringify({ base: BASE, at: new Date().toISOString(), pages, linkStatus }, null, 1));
console.log(`Recorded ${paths.length} URLs and ${targets.size} link targets to .seo-records/${OUT}.json`);
