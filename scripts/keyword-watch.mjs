/**
 * Keyword alarm: where Google shows the site for each tracked keyword, this
 * week against last week, straight from Search Console.
 *
 * Why it exists: on 2026-11-11 the vs-agency article was retitled without
 * "freelance digital marketer in Dubai". Google dropped it for that keyword
 * from 12 Nov to 1 Dec and nobody noticed for four weeks, because the daily
 * report scores pages, not rankings. This catches that the next morning.
 *
 * It raises three alarms per keyword (each keyword is a group: the phrase with
 * optional stop words, so "in" and word order variants count together):
 *   GONE     seen last week, not seen at all this week
 *   DROPPED  average position more than 10 places worse
 *   MOVED    Google now shows a different page for it
 *
 * Search Console runs about two days behind, so "this week" is the seven days
 * up to the latest day it has, not up to today.
 *
 * Search Console access comes from Performo (its .env and stored credentials),
 * so Performo must sit at ../performo/performo/web, or set PERFORMO_DIR.
 *
 * Usage:  node scripts/keyword-watch.mjs          (exit 2 if any alarm)
 *         node scripts/keyword-watch.mjs --json
 */
import fs from "fs";
import path from "path";
import { kwRegex } from "./lib/score.mjs";
import { TRACKED } from "./lib/tracked.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const PERFORMO = process.env.PERFORMO_DIR || path.resolve(ROOT, "../performo/performo/web");
const OUT = path.join(ROOT, ".seo-snapshots", "keywords");

// Tracked page keywords plus the variants of the number one target.
const KEYWORDS = [
  ...new Set([
    ...TRACKED.map(([, k]) => k),
    "digital marketing freelancer in dubai",
    "freelance digital marketing dubai",
    "best freelance digital marketer in dubai",
    "freelance web developer dubai",
    "real estate crm dubai",
    "how much does a website cost in dubai",
  ]),
];

const MIN_IMPRESSIONS = 3; // fewer than this and an average position is noise
const DROP = 10;

const { default: mongoose } = await import(path.join(PERFORMO, "node_modules/mongoose/index.js"));
const { searchConsoleAccessToken } = await import(path.join(PERFORMO, "scripts/lib/googleCredentials.mjs"));
const env = Object.fromEntries(
  fs
    .readFileSync(path.join(PERFORMO, ".env"), "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    }),
);

const day = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai" }).format(d);
const addDays = (s, n) => {
  const d = new Date(`${s}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

await mongoose.connect(env.MONGO_URI);
let rows;
let site;
try {
  const db = mongoose.connection.db;
  const company = await db.collection("companies").findOne({ name: "Bilal Shafqat Digital" });
  site = company.googleSearchConsole.siteUrl;
  const token = await searchConsoleAccessToken(db, company, env);
  const res = await fetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        startDate: addDays(day(new Date()), -21),
        endDate: day(new Date()),
        dimensions: ["date", "query", "page"],
        rowLimit: 25000,
      }),
    },
  );
  if (!res.ok) throw new Error(`Search Console ${res.status}: ${await res.text()}`);
  rows = (await res.json()).rows || [];
} finally {
  await mongoose.disconnect();
}

const last = rows.reduce((m, r) => (r.keys[0] > m ? r.keys[0] : m), "");
const thisFrom = addDays(last, -6);
const prevFrom = addDays(last, -13);

const sum = (list) => {
  const imp = list.reduce((a, r) => a + r.impressions, 0);
  const pos = imp ? list.reduce((a, r) => a + r.position * r.impressions, 0) / imp : null;
  const pages = {};
  for (const r of list) pages[r.keys[2]] = (pages[r.keys[2]] || 0) + r.impressions;
  const top = Object.entries(pages).sort((a, b) => b[1] - a[1])[0]?.[0];
  return { imp, pos, page: top ? top.replace(site, "/").replace(/\/+/g, "/") : null };
};

const results = KEYWORDS.map((kw) => {
  const re = kwRegex(kw);
  const hits = rows.filter((r) => re.test(r.keys[1]));
  const now = sum(hits.filter((r) => r.keys[0] >= thisFrom));
  const before = sum(hits.filter((r) => r.keys[0] >= prevFrom && r.keys[0] < thisFrom));
  const alarms = [];
  if (before.imp >= MIN_IMPRESSIONS && now.imp === 0) alarms.push("GONE");
  if (before.imp >= MIN_IMPRESSIONS && now.imp >= MIN_IMPRESSIONS && now.pos - before.pos > DROP) alarms.push("DROPPED");
  // A switch to a page that ranks better is Google choosing well, not an alarm.
  if (before.page && now.page && before.imp >= MIN_IMPRESSIONS && now.imp >= MIN_IMPRESSIONS && before.page !== now.page && now.pos >= before.pos)
    alarms.push("MOVED");
  return { keyword: kw, now, before, alarms };
});

const report = { date: day(new Date()), dataUpTo: last, thisWeek: [thisFrom, last], lastWeek: [prevFrom, addDays(thisFrom, -1)], results };
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, `${report.date}.json`), JSON.stringify(report, null, 2));

const alarms = results.filter((r) => r.alarms.length);
if (process.argv.includes("--json")) {
  console.log(JSON.stringify(report, null, 2));
} else {
  const f = (p) => (p == null ? "  -  " : p.toFixed(1).padStart(5));
  console.log(`\n  KEYWORD WATCH   Search Console data up to ${last}`);
  console.log(`  this week ${thisFrom} to ${last}, against the 7 days before\n`);
  console.log(`    ${"keyword".padEnd(44)} ${"last wk".padStart(7)} ${"this wk".padStart(7)}  seen  page`);
  for (const r of results.filter((x) => x.now.imp || x.before.imp)) {
    console.log(
      `    ${r.keyword.padEnd(44)} ${f(r.before.pos).padStart(7)} ${f(r.now.pos).padStart(7)}  ${String(r.now.imp).padStart(4)}  ${r.now.page || r.before.page || ""}${r.alarms.length ? "   <<< " + r.alarms.join(", ") : ""}`,
    );
  }
  const silent = results.filter((x) => !x.now.imp && !x.before.imp).length;
  console.log(`\n    ${silent} tracked keywords had no impressions in either week`);
  console.log(`\n  ALARMS: ${alarms.length ? alarms.map((a) => `${a.keyword} (${a.alarms.join(", ")})`).join("; ") : "none"}\n`);
}
process.exit(alarms.length ? 2 : 0);
