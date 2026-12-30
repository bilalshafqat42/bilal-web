// Checks the navbar, menus and phone booking bar in a real browser.
//
//   npm run nav-check -- --base http://localhost:3100
//
// Added 2026-12-29 with the floating navbar. Everything here was a written
// requirement, and each is the kind of thing that breaks quietly in a later
// edit: keyboard order, a closed menu that is still tabbable, Escape not
// returning focus, the booking bar covering a form, links missing from the
// HTML when scripts do not run. Exits 1 on any failure. Screenshots of the
// open menus go to .seo-records/screens/nav-check/.
import { mkdirSync, writeFileSync } from "node:fs";
import { launch } from "./lib/browser.mjs";
import { serviceGroups, panelFooterLinks, primaryLinks } from "../src/data/navigation.ts";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};
const BASE = arg("base", "http://localhost:3100").replace(/\/$/, "");
const shots = new URL("../.seo-records/screens/nav-check/", import.meta.url);
mkdirSync(shots, { recursive: true });

const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: Boolean(ok), detail });

const page = await launch({ port: 9334 });
const KEYS = { Tab: 9, Enter: 13, Escape: 27 };
const press = async (key, shift = false) => {
  const base = { key, code: key, windowsVirtualKeyCode: KEYS[key], modifiers: shift ? 8 : 0 };
  await page.send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...base });
  if (key === "Enter") await page.send("Input.dispatchKeyEvent", { type: "char", ...base, text: "\r" });
  await page.send("Input.dispatchKeyEvent", { type: "keyUp", ...base });
  await new Promise((r) => setTimeout(r, 120));
};
const shot = async (name) => {
  const s = await page.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(new URL(`${name}.png`, shots), Buffer.from(s.data, "base64"));
};
const active = () =>
  page.eval(`(() => { const a = document.activeElement; if (!a || a === document.body) return "(body)";
    return (a.getAttribute("aria-label") || a.textContent || a.tagName).replace(/\\s+/g, " ").trim().slice(0, 40); })()`);
/** Dismiss the cookie banner the way a visitor would, so it does not sit over
 *  what is being checked. It appears a moment after load, so wait for it. */
const decline = () =>
  page.eval(`new Promise((done) => { let n = 0; const t = setInterval(() => {
    const b = [...document.querySelectorAll("button")].find((x) => x.textContent.trim() === "Decline");
    if (b || ++n > 40) { clearInterval(t); b?.click(); setTimeout(() => done(Boolean(b)), 150); } }, 100); })`);

const services = serviceGroups.flatMap((g) => g.links.map((l) => l.href));

// ---- Desktop, 1440 -------------------------------------------------------
await page.open(`${BASE}/services/seo`, 1440);
await decline();

const bar = await page.eval(`(() => { const r = document.querySelector(".navbar-bar").getBoundingClientRect();
  return { top: r.top, left: r.left, right: innerWidth - r.right, height: r.height }; })()`);
check("Desktop bar: 16px from top, even sides, 72px tall", bar.top === 16 && bar.left === bar.right && bar.height === 72, JSON.stringify(bar));

// Since 2026-12-30 the logo starts exactly where the page content does (40px
// in at 1440, the `.site-container` gutter). Checked at 1440, at 1920 where
// the content is centred, and at 1024 below the desktop menu.
for (const w of [1440, 1920, 1024]) {
  if (w !== 1440) await page.open(`${BASE}/services/seo`, w);
  const edges = await page.eval(`(() => {
    const logo = document.querySelector(".navbar-bar a img, .navbar-bar a svg").getBoundingClientRect().left;
    const h1 = document.querySelector("main h1").getBoundingClientRect().left;
    return { logo: Math.round(logo), h1: Math.round(h1) }; })()`);
  check(`${w}px: logo lines up with the page heading`, Math.abs(edges.logo - edges.h1) <= 1, JSON.stringify(edges));
}
await page.open(`${BASE}/services/seo`, 1440);

check(
  "Services is current under /services/seo (aria-current=true)",
  (await page.eval(`document.querySelector('nav[aria-label="Main"] a[href="/services"]').getAttribute("aria-current")`)) === "true",
);

const short = await page.eval(`[...document.querySelectorAll(".navbar-bar a, .navbar-bar button")]
  .filter((e) => e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().height < 56).map((e) => e.textContent.trim() || e.getAttribute("aria-label"))`);
check("Every visible link and button in the bar is at least 56px tall", short.length === 0, short.join(", "));

const panelState = () => page.eval(`(() => { const b = document.querySelector('button[aria-label="Services menu"]');
  const p = document.getElementById(b.getAttribute("aria-controls"));
  return { expanded: b.getAttribute("aria-expanded"), visible: getComputedStyle(p).visibility }; })()`);

// Tab from the top of the page with the panel closed.
await page.eval("document.activeElement?.blur(); window.scrollTo(0, 0)");
const stops = [];
for (let i = 0; i < 8; i++) {
  await press("Tab");
  stops.push(await active());
}
check("Keyboard order: skip link, logo, Services, arrow, Work, About, Book", stops.slice(0, 7).join(" > ") === "Skip to content > Bilal Shafqat, home > Services > Services menu > Work > About > Book a free consultation", stops.join(" > "));
check("Closed panel: no service link reached by Tab", !stops.some((s) => s === "Paid Marketing"));

await page.eval(`document.querySelector('button[aria-label="Services menu"]').focus()`);
const ring = await page.eval(`(() => { const s = getComputedStyle(document.activeElement); return [s.outlineColor, s.outlineWidth, s.outlineOffset].join(" "); })()`);
check("Focus ring in the light navbar: 3px ink, 3px gap", ring === "rgb(11, 11, 13) 3px 3px", ring);

await press("Enter");
let st = await panelState();
check("Enter on the arrow opens the panel", st.expanded === "true" && st.visible === "visible", JSON.stringify(st));
// Layout of the open menu: even spacing, a visible open state, and a panel
// that lines up with the bar above it.
// Wait out the 150ms colour fade first.
await new Promise((r) => setTimeout(r, 300));
const look = await page.eval(`(() => {
  const textBox = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
  const nav = document.querySelector('nav[aria-label="Main"]');
  const arrow = nav.querySelector('button svg').getBoundingClientRect();
  const work = textBox(nav.querySelector('a[href="/portfolio"]'));
  const about = textBox(nav.querySelector('a[href="/about"]'));
  const btn = nav.querySelector('button[aria-label="Services menu"]');
  const panel = document.getElementById(btn.getAttribute("aria-controls")).getBoundingClientRect();
  const bar = document.querySelector(".navbar-bar").getBoundingClientRect();
  const logo = document.querySelector('.navbar-bar a[href="/"] img').getBoundingClientRect();
  const first = textBox(document.getElementById(btn.getAttribute("aria-controls")).querySelector("a"));
  return { gapA: Math.round(work.left - arrow.right), gapB: Math.round(about.left - work.right),
    openBg: getComputedStyle(btn.parentElement).backgroundColor,
    panelEdges: [Math.round(panel.left - bar.left), Math.round(bar.right - panel.right)],
    textVsLogo: Math.round(first.left - logo.left) };
})()`);
check("Services, Work and About are evenly spaced", Math.abs(look.gapA - look.gapB) <= 2, `arrow>Work ${look.gapA}px, Work>About ${look.gapB}px`);
check("Services shows a grey background while open", look.openBg === "rgb(240, 240, 242)", look.openBg);
check("Panel is exactly the bar's width", look.panelEdges.join() === "0,0", look.panelEdges.join());
check("Panel text lines up with the logo", Math.abs(look.textVsLogo) <= 1, `${look.textVsLogo}px`);

await press("Tab");
check("Tab after opening goes into the panel", (await active()) === "Paid Marketing", await active());
await shot("desktop-services-panel");
await press("Escape");
st = await panelState();
check("Escape closes the panel and returns focus to the arrow", st.expanded === "false" && (await active()) === "Services menu", `${JSON.stringify(st)} focus=${await active()}`);

await page.eval(`document.querySelector('button[aria-label="Services menu"]').click()`);
await page.send("Input.dispatchMouseEvent", { type: "mousePressed", x: 700, y: 820, button: "left", clickCount: 1 });
await page.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 700, y: 820, button: "left", clickCount: 1 });
await new Promise((r) => setTimeout(r, 150));
check("A click outside closes the panel", (await panelState()).expanded === "false");

// A key press first: focus moved by script only counts as keyboard focus (and
// only then draws the ring) when the last thing the visitor did was a key.
await press("Escape");
// The footer links fade their colours (outline included) over 150ms, so read
// the ring once that has finished.
const darkRing = await page.eval(`new Promise((done) => { const a = document.querySelector("footer a[href='/privacy']"); a.focus();
  setTimeout(() => done(getComputedStyle(a).outlineColor), 400); })`);
check("Focus ring in a dark area (footer): white", darkRing === "rgb(255, 255, 255)", darkRing);

// ---- Tablet, 1024 and 768 --------------------------------------------------
for (const w of [1024, 768]) {
  await page.open(`${BASE}/`, w);
  const t = await page.eval(`(() => { const vis = (s) => { const e = document.querySelector(s); return Boolean(e && e.offsetParent); };
    return { book: [...document.querySelectorAll(".navbar-bar a")].some((a) => a.textContent.includes("Book") && a.offsetParent),
      menu: vis('.navbar-bar button[aria-controls]:not([aria-label])'), nav: vis('nav[aria-label="Main"].desk\\\\:flex'),
      bookBar: vis(".mobile-book-bar") }; })()`);
  check(`${w}px: booking button and Menu in the bar, no desktop links, no bottom bar`, t.book && t.menu && !t.nav && !t.bookBar, JSON.stringify(t));
}

// ---- Phone, 390 ---------------------------------------------------------------
await page.open(`${BASE}/`, 390);
await decline();
await new Promise((r) => setTimeout(r, 300));
const phone = await page.eval(`(() => { const bar = document.querySelector(".mobile-book-bar"); const wa = document.querySelector(".whatsapp-float");
  const qe = document.querySelector('[aria-label="Quick Enquiry"]');
  const b = bar.getBoundingClientRect(), w = wa.getBoundingClientRect();
  return { barShown: getComputedStyle(bar).display !== "none", barHeight: b.height, barBottomGap: innerHeight - b.bottom, barSides: [b.left, innerWidth - b.right],
    whatsappAbove: w.bottom <= b.top, quickEnquiry: getComputedStyle(qe).display, pad: getComputedStyle(document.body).paddingBottom }; })()`);
check("Phone: booking bar shown, 64px tall, 16px from edges", phone.barShown && phone.barHeight === 64 && phone.barBottomGap === 16 && phone.barSides.every((x) => x === 16), JSON.stringify(phone));
check("Phone: WhatsApp sits above the booking bar", phone.whatsappAbove);
check("Phone: Quick Enquiry hidden", phone.quickEnquiry === "none", phone.quickEnquiry);
check("Phone: space at the end of the page for the bar", phone.pad !== "0px", phone.pad);

const menuBtn = `document.querySelector('.navbar-bar button[aria-controls]:not([aria-label])')`;
await page.eval(`${menuBtn}.click()`);
await new Promise((r) => setTimeout(r, 200));
const open = await page.eval(`(() => { const b = ${menuBtn}; return { expanded: b.getAttribute("aria-expanded"), label: b.textContent.trim(),
  lock: document.body.style.overflow, flag: document.documentElement.dataset.menuOpen, bar: getComputedStyle(document.querySelector(".mobile-book-bar")).display }; })()`);
check("Menu opens, reads Close, locks the page, hides the booking bar", open.expanded === "true" && open.label === "Close" && open.lock === "hidden" && open.flag === "true" && open.bar === "none", JSON.stringify(open));
await page.eval(`document.querySelectorAll('details[name="mobile-services"] summary')[0].click()`);
await page.eval(`document.querySelectorAll('details[name="mobile-services"] summary')[3].click()`);
await new Promise((r) => setTimeout(r, 150));
const groups = await page.eval(`[...document.querySelectorAll('details[name="mobile-services"]')].map((d) => d.open)`);
check("Only one service group open at a time", groups.filter(Boolean).length === 1 && groups[3], JSON.stringify(groups));
await shot("phone-menu-open");
await press("Escape");
check("Escape closes the menu and returns focus to Menu", (await page.eval(`${menuBtn}.getAttribute("aria-expanded")`)) === "false" && (await active()) === "Menu");

await page.eval("document.activeElement?.blur(); window.scrollTo(0, 0)");
const phoneStops = [];
for (let i = 0; i < 4; i++) {
  await press("Tab");
  phoneStops.push(await active());
}
check("Phone, menu closed: Tab skips the hidden menu links", !phoneStops.some((s) => services.length && s === "Paid Marketing"), phoneStops.join(" > "));

await page.open(`${BASE}/services/seo`, 390);
const typing = await page.eval(`(() => { const i = [...document.querySelectorAll("main input:not([type=hidden]), main textarea")].find((x) => x.offsetParent && x.tabIndex >= 0); if (!i) return "no field";
  i.focus(); return getComputedStyle(document.querySelector(".mobile-book-bar")).display; })()`);
check("Phone: booking bar hides while a form field has focus (keyboard up)", typing === "none", typing);

for (const p of ["/appointment", "/contact"]) {
  await page.open(`${BASE}${p}`, 390);
  check(`Phone: no booking bar on ${p}`, (await page.eval(`document.querySelectorAll(".mobile-book-bar").length`)) === 0);
}

// ---- Scripts off: every menu link still in the HTML ------------------------
await page.send("Emulation.setScriptExecutionDisabled", { value: true });
await page.open(`${BASE}/blog`, 1440);
const inHtml = await page.eval(`[...new Set([...document.querySelectorAll("header a[href]")].map((a) => a.getAttribute("href")))]`);
const expected = [...services, ...panelFooterLinks.map((l) => l.href), ...primaryLinks.map((l) => l.href), "/"];
const missing = expected.filter((h) => !inHtml.includes(h));
check(`Scripts off: all ${expected.length} menu links are real <a href> in the header HTML`, missing.length === 0, missing.join(", "));
await page.close();

// ---- Report -----------------------------------------------------------------
for (const r of results) console.log(`${r.ok ? "pass" : "FAIL"}  ${r.name}${r.ok || !r.detail ? "" : `\n      ${r.detail}`}`);
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed} of ${results.length} passed. Screenshots: .seo-records/screens/nav-check/`);
process.exit(failed ? 1 : 0);
