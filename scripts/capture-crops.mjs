/**
 * Smaller files for full-page captures shown cropped (audit 31 December 2026).
 *
 * Many portfolio captures are whole web pages, up to 16384px tall, and two
 * places on the site only ever show part of one:
 *
 * - a service page's proof card shows the centre square (`aspect-square
 *   object-cover`), about 113px on a phone;
 * - a portfolio card with `focus: "top"` shows the top (`object-top`) in a
 *   frame no taller than 5:6.
 *
 * The browser picks a srcset file by width, so it fetched the whole page at
 * that width: 205 KB for a 113px square of Homemaid's mobile capture, 228 KB
 * for the Weybridge Gardens card on /portfolio.
 *
 * This cuts exactly the part already on screen into its own file, so the
 * picture is unchanged and only the download shrinks:
 *
 * - `name-square.avif`: the centre square, at most 800px (the largest square
 *   asked for is 576px: 15vw at 1920px on a 2x screen);
 * - `name-top.avif`: the top, 6:5 tall, full width (wide cards ask for
 *   1200px).
 *
 * The map is src/data/captureCrops.json, read by ProofLoop and WorkShowcase.
 * Run after adding or replacing a tall capture, then cut the smaller widths:
 *
 *   npm run capture-crops && npm run image-variants
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { PUBLIC, ENCODE, sources } from "./lib/imageVariants.mjs";

/** Taller than this many widths counts as a full-page capture. */
const TALL = 2;
const SQUARE_MAX = 800;
/** The tallest card frame is 5:6 (WorkShowcase PORTRAIT). */
const TOP_RATIO = 6 / 5;
const OUT = path.join(process.cwd(), "src/data/captureCrops.json");
const CROP = /-(square|top)\.avif$/;

const fresh = (target, file) => fs.existsSync(target) && fs.statSync(target).mtimeMs >= fs.statSync(file).mtimeMs;

async function cut(file, target, region, width) {
  const buf = await sharp(file).extract(region).resize(width).avif(ENCODE).toBuffer();
  fs.writeFileSync(target, buf);
  console.log(`${path.relative(PUBLIC, target)}  ${width}px wide  ${Math.round(buf.length / 1024)} KB`);
}

const next = {};
for (const src of sources()) {
  if (!src.startsWith("/portfolio/") || CROP.test(src)) continue;
  const file = path.join(PUBLIC, src);
  const { width, height } = await sharp(file).metadata();
  if (!width || !height || height <= width * TALL) continue;

  const square = { src: src.replace(/\.[^./]+$/, "-square.avif"), size: Math.min(width, SQUARE_MAX) };
  const topHeight = Math.round(width * TOP_RATIO);
  const top = { src: src.replace(/\.[^./]+$/, "-top.avif"), width, height: topHeight };

  if (!fresh(path.join(PUBLIC, square.src), file)) {
    const y = Math.floor((height - width) / 2); // object-cover centres
    await cut(file, path.join(PUBLIC, square.src), { left: 0, top: y, width, height: width }, square.size);
  }
  if (!fresh(path.join(PUBLIC, top.src), file)) {
    await cut(file, path.join(PUBLIC, top.src), { left: 0, top: 0, width, height: topHeight }, width);
  }
  next[src] = { square, top };
}

const sorted = Object.fromEntries(Object.keys(next).sort().map((k) => [k, next[k]]));
fs.writeFileSync(OUT, JSON.stringify(sorted, null, 2) + "\n");
console.log(`${Object.keys(sorted).length} tall captures have square and top crops.`);
