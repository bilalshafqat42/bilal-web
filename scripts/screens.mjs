// Screenshots of key pages at real device widths, for before/after checks.
//
//   npm run screens -- --base http://localhost:3100 --out before
//   npm run screens -- --base ... --out after --pages "/ /contact" --widths "1440 390"
//
// Added 2026-12-29 for the navbar redesign. Uses `lib/browser.mjs`, which lays
// the page out at the exact width (a phone below 768px): headless Chrome's
// `--window-size` stops at about 500px, so a "390px" shot taken that way is a
// 500px page cropped, and hides the very overflow it is meant to catch.
//
// Reduced motion is emulated, so the homepage logo intro and scroll reveals
// are not caught mid-animation. Each shot also records whether the page
// scrolls sideways. Out: .seo-records/screens/<out>/ plus overflow.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { launch } from "./lib/browser.mjs";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};
const BASE = arg("base", "http://localhost:3100").replace(/\/$/, "");
const OUT = arg("out", "shots");
const PAGES = arg("pages", "/ /services/seo /portfolio /blog /contact /appointment").split(/\s+/);
const WIDTHS = arg("widths", "1440 1280 1024 768 390").split(/\s+/).map(Number);
const dir = new URL(`../.seo-records/screens/${OUT}/`, import.meta.url);
mkdirSync(dir, { recursive: true });

const page = await launch();
const overflow = {};
for (const path of PAGES) {
  const name = path === "/" ? "home" : path.slice(1).replace(/\//g, "-");
  for (const width of WIDTHS) {
    await page.open(BASE + path, width);
    overflow[`${name}-${width}`] = await page.eval("document.documentElement.scrollWidth - window.innerWidth");
    const shot = await page.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(new URL(`${name}-${width}.png`, dir), Buffer.from(shot.data, "base64"));
  }
}
writeFileSync(new URL("overflow.json", dir), JSON.stringify(overflow, null, 1));
await page.close();

const wide = Object.entries(overflow).filter(([, v]) => v > 0);
console.log(`${PAGES.length * WIDTHS.length} screenshots in .seo-records/screens/${OUT}`);
console.log(wide.length ? `Sideways scrolling: ${wide.map(([k, v]) => `${k} (+${v}px)`).join(", ")}` : "No sideways scrolling at any width.");
