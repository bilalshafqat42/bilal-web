/**
 * Social quote cards for the daily post series (roadmap 394).
 *
 * One card design, rendered at every size the platforms want, from one piece of
 * text. The alternative is redrawing the same sentence four times per post and
 * seven posts a week, which is where consistency goes to die.
 *
 * Writes HTML to `.post-cards/` and leaves rendering to Chrome, so there is no
 * image library to install and the output is exactly what a browser paints.
 *
 *     node scripts/post-cards.mjs
 *     npm run cards            # same, plus the PNG render
 *
 * **On the reference.** Bilal supplied a Musemind card as the look he wants:
 * cream ground, dark green type, phrases in coloured highlight blocks. The
 * structure is borrowed and the palette is not. Their cream-and-green is their
 * brand; copying it would make his feed read as theirs, and someone who clicks
 * through from a cream card to a black site has been handed two companies.
 * These use `--color-bg` and `--color-gold` straight from `globals.css`.
 *
 * Two things from the reference are deliberately dropped:
 *
 *   - **The verified badge.** He is not verified. Drawing a platform's
 *     verification mark on your own graphic is a lie about the platform.
 *   - **The connector line between the two highlights.** It is the most
 *     recognisable thing on their card. Reusing it is how an account ends up
 *     looking like a copy of the account it learned from.
 */

import fs from "node:fs";
import path from "node:path";

import { SIZES } from "./lib/cardSizes.mjs";

/**
 * Post 1. To make the next card, copy this block and change the four fields.
 *
 * `lines` is the quote, split where it should break. A `*` wraps the phrase
 * that gets the gold block — one per line at most, because two highlights in
 * one line highlights nothing.
 */
export const CARDS = {
  "cost-per-lead": {
    slug: "cost-per-lead-is-fine-sales-team-unhappy",
    lines: ["Your *cost per lead* is fine.", "Your sales team is *still unhappy*."],
    kicker: "Paid marketing",
  },
  "landing-page-ad-spend": {
    slug: "your-landing-page-is-part-of-your-ad-spend",
    lines: ["Your landing page", "*is* your ad spend."],
    kicker: "Paid ads tip",
  },
  "app-developer": {
    slug: "how-to-choose-a-mobile-app-developer-in-dubai",
    lines: ["Choose the developer", "*before the features.*"],
    kicker: "Mobile apps",
  },
  "gtm-update": {
    slug: "google-tag-manager-update-october-2026",
    lines: ["Google Tag Manager changed.", "*Check your tracking.*"],
    kicker: "Tracking update",
  },
  "ga-mcp": {
    slug: "google-analytics-mcp-server",
    lines: ["Google Analytics now", "*talks to AI.* Read-only first."],
    kicker: "AI update",
  },
  "ga4-data-manager": {
    slug: "ga4-data-manager",
    lines: ["GA4 now shows every", "*data connection* in one place."],
    kicker: "Analytics update",
  },
  "what-to-track": {
    slug: "what-to-track-in-marketing-uae",
    lines: ["Your CRM is the", "*only honest* lead count."],
    kicker: "Marketing tip",
  },
  "ai-automation": {
    slug: "ai-marketing-automation-workflows",
    lines: ["Let AI *draft* the work.", "Keep a person *on send.*"],
    kicker: "AI marketing automation",
  },
  "chatgpt-recommend": {
    slug: "how-to-get-recommended-by-chatgpt",
    lines: ["ChatGPT names *a few* businesses.", "Make sure *yours* is one."],
    kicker: "How to get recommended by ChatGPT",
  },
  "ai-overviews": {
    slug: "how-to-appear-in-google-ai-overviews",
    lines: ["The clicks go to *the links*", "*beside* the AI answer."],
    kicker: "How to appear in Google AI Overviews",
  },
  "chatgpt-see": {
    slug: "can-chatgpt-see-your-website",
    lines: ["If ChatGPT cannot *read* your site,", "it cannot *recommend* you."],
    kicker: "Four checks to run today",
  },
  "what-is-browserstack": {
    slug: "what-is-browserstack",
    lines: ["Real phones and browsers,", "*in a browser tab.*"],
    kicker: "What is BrowserStack",
  },
  "how-to-use-browserstack": {
    slug: "how-to-use-browserstack",
    lines: ["Test on an iPhone", "*without owning one.*"],
    kicker: "How to use BrowserStack",
  },
  "browserstack-pros-and-cons": {
    slug: "browserstack-pros-and-cons",
    lines: ["Worth it if you *test weekly.*", "Overkill for *one site a year.*"],
    kicker: "BrowserStack pros and cons",
  },
  "free-browserstack-alternatives": {
    slug: "free-browserstack-alternatives",
    lines: ["Free tools cover *most of it.*", "Real devices cover *the rest.*"],
    kicker: "Free BrowserStack alternatives",
  },
  "browserstack-vs-lambdatest": {
    slug: "browserstack-vs-lambdatest",
    lines: ["Same job, different prices.", "*Trial both first.*"],
    kicker: "BrowserStack vs LambdaTest",
  },
};

const BRAND = {
  bg: "#08080b",
  ink: "#f5f5f7",
  muted: "#9a9aa6",
  gold: "#f2c94c",
  goldInk: "#14140f",
  border: "rgba(255,255,255,0.08)",
};

/** Scaled off the card's short edge, so one set of rules holds at 630px tall
 *  and at 1920px tall without a per-size stylesheet. */
const scale = (w, h) => Math.min(w, h) / 1000;

function markup({ lines, kicker }, { w, h }) {
  const s = scale(w, h);
  const quote = lines
    .map(
      (line) =>
        `<span class="line">${line.replace(
          /\*([^*]+)\*/g,
          '<mark>$1</mark>',
        )}</span>`,
    )
    .join("");

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>${kicker} card</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  html,body{width:${w}px;height:${h}px}
  body{
    background:${BRAND.bg};
    color:${BRAND.ink};
    font-family:"Segoe UI",system-ui,-apple-system,sans-serif;
    display:flex;flex-direction:column;justify-content:space-between;
    padding:${Math.round(86 * s)}px ${Math.round(80 * s)}px;
    overflow:hidden;position:relative;
  }
  /* A single soft gold wash, bottom right. One light source, far from the
     type, so nothing competes with the sentence. */
  body::after{
    content:"";position:absolute;right:${-18 * s}%;bottom:${-24 * s}%;
    width:${72 * s}%;aspect-ratio:1;border-radius:50%;
    background:radial-gradient(circle,rgba(242,201,76,.13),transparent 68%);
  }
  .top,.bottom,.quote{position:relative;z-index:1}
  .kicker{
    font-size:${Math.round(26 * s)}px;letter-spacing:.18em;text-transform:uppercase;
    color:${BRAND.gold};font-weight:600;
  }
  .quote{
    display:flex;flex-direction:column;gap:${Math.round(22 * s)}px;
    font-size:${Math.round(86 * s)}px;line-height:1.16;font-weight:700;
    letter-spacing:-0.02em;text-wrap:balance;
    /* Centres the quote in whatever space the kicker and footer leave, instead
       of letting space-between park it high with a hole underneath. */
    margin-block:auto;
  }
  .line{display:block}
  /* The highlight is a block behind the words, not a text colour: at feed size
     a coloured word disappears and a coloured block does not. */
  mark{
    background:${BRAND.gold};color:${BRAND.goldInk};
    padding:0 ${Math.round(14 * s)}px ${Math.round(6 * s)}px;
    border-radius:${Math.round(10 * s)}px;
    box-decoration-break:clone;-webkit-box-decoration-break:clone;
    /* The highlighted phrase never breaks across lines. Without this the block
       split the phrase in two and the card read as a rendering fault
       rather than as emphasis. The line wraps before the phrase instead. */
    white-space:nowrap;
  }
  .bottom{
    display:flex;align-items:center;justify-content:space-between;gap:${Math.round(30 * s)}px;
    border-top:1px solid ${BRAND.border};padding-top:${Math.round(34 * s)}px;
    font-size:${Math.round(27 * s)}px;color:${BRAND.muted};
  }
  .who{font-weight:600;color:${BRAND.ink}}
  .read{color:${BRAND.gold};font-weight:600;white-space:nowrap}
</style></head>
<body>
  <div class="top"><div class="kicker">${kicker}</div></div>
  <div class="quote">${quote}</div>
  <div class="bottom">
    <div><span class="who">Bilal Shafqat</span> &nbsp;·&nbsp; Dubai, UAE</div>
    <div class="read">bilalshafqat.com</div>
  </div>
</body></html>`;
}

const outDir = path.join(process.cwd(), ".post-cards");
fs.mkdirSync(outDir, { recursive: true });

let n = 0;
for (const [name, card] of Object.entries(CARDS)) {
  for (const size of SIZES) {
    const file = path.join(outDir, `${name}-${size.key}.html`);
    fs.writeFileSync(file, markup(card, size));
    n++;
  }
}
console.log(`wrote ${n} card(s) to .post-cards/`);
for (const s of SIZES) console.log(`  ${s.key.padEnd(6)} ${s.w}x${s.h}  ${s.for}`);
