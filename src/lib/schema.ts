import { SITE_NAME, SITE_URL } from "./site";
import { SITE_EMAIL, SITE_PHONE_HREF } from "./contact";

/**
 * One source for every JSON-LD node on the site.
 *
 * Before this, `Person`, `Offer`, `Service` and `PostalAddress` were emitted
 * from the root layout on every route, and six page templates inlined their
 * own copies of Person and Organization. Nothing carried an `@id`, so search
 * engines saw a couple of dozen unlinked duplicates of the same entity rather
 * than one entity described from several angles.
 *
 * Everything here is keyed to a stable `@id`. Pages reference nodes by `@id`
 * instead of restating them, which is what turns the separate blocks into a
 * single connected graph.
 *
 * Two rules this file exists to enforce:
 *
 *   Never emit `Review`, `AggregateRating` or `ratingValue`. There are no
 *   verified reviews, and fabricated review markup is a manual-action risk.
 *
 *   Never emit a figure, date, award or credential that is not visible on the
 *   page. `priceRange` is the live example — see `businessNode`.
 */

/**
 * `JSON.stringify` for a `<script type="application/ld+json">` body.
 *
 * The HTML parser ends a `<script>` at the first `</script`, whether or not it
 * sits inside a JSON string. Escaping `<` as its `\u003c` form is the same
 * character to a JSON parser and invisible to the HTML one, which closes that
 * off for good.
 *
 * Lives here rather than in `JsonLd.tsx` because `JsonLd` is not the only
 * caller: twelve page templates render their own `<script>` tag with their own
 * `JSON.stringify`, so hardening only the component would have left most of the
 * site's structured data unescaped while looking fixed.
 *
 * The risk is not theoretical in the way it first appears. The note this
 * replaced said the graph is built from typed objects and never from user
 * input — true of the code, not quite true of the data. The recovered posts in
 * `src/content/blog/*.json` are a scrape of a WordPress site, and two of them
 * carry the literal `</script>` in their body. Nothing puts an article body into the graph today,
 * so nothing was broken; but "safe because of which fields we happen to pass"
 * is a property one refactor removes, silently.
 *
 * Deliberately only `<`. The escape usually bundled with this one covers U+2028
 * and U+2029, which are valid in JSON and illegal in JavaScript source and so
 * break a consumer that evaluates rather than parses. JSON-LD consumers parse,
 * and there is not one of either character anywhere in the site's data —
 * checked, not assumed. A guard against nothing, written in escape sequences
 * that are easy to get wrong, is worse than no guard.
 */
export const jsonLdSafe = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

// Re-exported so the many `import { SITE_URL } from "@/lib/schema"` call sites
// keep working. The value itself lives in `site.ts`.
export { SITE_URL };

/** Stable node identities. Referenced with `ref()` rather than repeated. */
export const ID = {
  person: `${SITE_URL}/#person`,
  business: `${SITE_URL}/#business`,
  website: `${SITE_URL}/#website`,
} as const;

/** A pointer to a node defined elsewhere in the graph.
 *
 *  Carries `@type` as well as `@id`. A bare `{"@id": ...}` is valid and Google
 *  consolidates on it, but on a page where the target node is not also defined
 *  the reference has no type, and validators flag it as an untyped node. Naming
 *  the type costs one field and removes the warning without restating the
 *  entity — the point of the @id was never to avoid saying what it is. */
export const ref = (id: string, type: "Person" | "ProfessionalService" | "WebSite") => ({
  "@id": id,
  "@type": type,
  // Name and url as well (2026-11-11). Google reads structured data one page
  // at a time and does not follow an @id to a node defined on another URL, so
  // on an article the author was a Person with no name. Same @id, so this is
  // still one entity, not a second copy of it.
  name: id === ID.website ? SITE_NAME : "Bilal Shafqat",
  url: SITE_URL,
});

/** Real profiles, supplied by Bilal. Nothing here is inferred from a username
 *  pattern — an unverified `sameAs` pointing at someone else's account is worse
 *  than omitting it. */
const SAME_AS = [
  "https://www.linkedin.com/in/bilalshafqat42",
  "https://www.behance.net/bilalshafqat",
  "https://dribbble.com/bilalshafqat",
  "https://www.instagram.com/imbilalshafqat/",
  "https://www.facebook.com/imBilalshafqat",
  "https://x.com/bilalshafqat42",
  // @bilalshafqat42, as of 2026-10-01 — and this line has now been wrong in both
  // directions, which is the reason the `/channel/UC…` URL below exists:
  //
  //   until 2026-10-01  @bilalshafqat42  a 404, inferred from the LinkedIn and X
  //                                      handles and never opened
  //   2026-10-01        @bilal-4d        the real channel at the time
  //   2026-10-01        @bilalshafqat42  Bilal renamed the channel, so the handle
  //                                      he wanted is now genuinely his
  //
  // Confirmed against the channel ID, not the handle: both forms resolve today
  // and both canonicalise to UCqvEvXi8KbZ4OLp-osVtOMw with its 64 subscribers,
  // which proves he renamed the 58-video channel rather than moving to the empty
  // one. `@bilal-4d` answers for 14 more days under YouTube's previous-handle
  // hold and then stops, so it is not a safe link to keep.
  //
  // The original note on this line, kept because the lesson still holds:
  // the Person node told Google "this is my channel" and pointed at a dead
  // page, on the entity signal the site most needs (roadmap 276). Confirmed by
  // Bilal from the channel's own About panel, which names him and links back
  // here — not guessed from the username pattern, which is exactly how the
  // wrong one got in.
  // Both YouTube URLs, deliberately.
  //
  // The `/channel/UC...` form is the permanent identifier: it is minted when
  // the channel is created and never changes, whatever the handle does. The
  // `@handle` form is the one a human recognises and the one that breaks.
  //
  // Bilal is planning to move the handle to `@bilalshafqat` (roadmap 296). When
  // he does, the line below goes stale and the line above still resolves, so
  // the Person entity keeps a working link to the channel through the rename
  // rather than pointing at a 404 again — which is exactly what happened in
  // roadmap 289. Verified live on 2026-10-01; channel ID read from his own
  // YouTube Studio screen, not derived from anything.
  "https://www.youtube.com/channel/UCqvEvXi8KbZ4OLp-osVtOMw",
  "https://www.youtube.com/@bilalshafqat42",
  "https://www.tiktok.com/@imbilalshafqat",
  "https://www.pinterest.com/bilalshafqat42/",
  // Directory profiles, added 2026-12-25 once each one was corrected to the
  // same facts as this site (freelance digital marketer, Dubai, seventeen
  // years, no employer named) and each links back to bilalshafqat.com.
  // Upwork, Fiverr and The Manifest are left out on purpose: none could be
  // read and checked, and an unverified sameAs is worse than none.
  "https://clutch.co/profile/bilal-shafqat",
  "https://www.sortlist.com/agency/bilal-shafqat",
  "https://contra.com/bilalshafqat",
];

/** What the Person and the business are described as knowing.
 *
 *  Expanded 2026-10-01. Bilal has no UAE trade licence, so a verified Google
 *  Business Profile with a confirmed address is not available to him. That
 *  removes the local pack, which is the usual route to ranking for anything
 *  with "Dubai" in it, and it means the entity signal has to come from this
 *  site instead: a well-described Person, consistently linked to real profiles,
 *  is the version of this that does not require a licence.
 *
 *  Every entry must correspond to work the site actually shows. This list is a
 *  claim about competence, and the same rule governs it as governs `priceRange`
 *  and `areaServed`: it describes what is delivered, not what is wanted. Each
 *  line below maps to a service page or to shipped work in the portfolio. */
const KNOWS_ABOUT = [
  // The four pillars, as the services pages name them.
  "Paid Marketing & Lead Generation",
  "Website & App Development",
  "Design, Content & Conversion Optimisation",
  "CRM & Marketing Automation",
  // Platforms, named specifically. "Digital marketing" as a bare term says
  // nothing a search engine can use; the platform names are what a brief
  // actually contains.
  "Google Ads & Performance Max",
  "Meta, LinkedIn & TikTok Advertising",
  "Snapchat Advertising",
  "HubSpot, Zoho & Salesforce CRM Setup",
  "Conversion Rate Optimisation (CRO)",
  // Disciplines with their own service pages.
  "Search Engine Optimisation",
  "Email Marketing & Automation",
  "Social Media Marketing",
  "UI/UX & Product Design",
  "Graphic Design & Branding",
  "Server-Side Tracking & Conversions API",
  // Build stack, from the /about page's stated stack.
  "React & Next.js Development",
  "React Native Mobile App Development",
  "WordPress Development",
  // Sectors with delivered work behind them, which is what makes them
  // legitimate here rather than aspirational.
  "Real Estate & Property Marketing",
  "E-commerce Marketing",
];

const ADDRESS = {
  "@type": "PostalAddress",
  addressLocality: "Dubai",
  addressRegion: "Dubai",
  addressCountry: "AE",
} as const;
// No streetAddress or postalCode: there is no office to publish, and Dubai has
// no postcodes. The Rich Results Test lists both as non-critical; inventing
// either would put an address in the markup that appears nowhere on the site.

export function personNode() {
  return {
    "@type": "Person",
    "@id": ID.person,
    name: "Bilal Shafqat",
    // "Freelance Digital Marketer" since 2026-10-02, matching the titles and the
    // positioning in roadmap 320. The previous value listed three disciplines
    // with equal weight, which tells a search engine the site is about nothing
    // in particular. Design and development are still described in full by
    // `knowsAbout` and by their own service pages; what changed is which one
    // leads.
    //
    // Description rewritten 2026-10-13 to the one positioning used everywhere
    // (roadmap 397): a digital marketer who also builds what the campaign lands
    // on. The previous text called him a "marketing, design and development
    // specialist", three identities of equal weight, which is the drift this
    // was meant to end.
    jobTitle: "Freelance Digital Marketer",
    description:
      "Freelance digital marketer in Dubai. Runs paid campaigns, SEO, social and email, and builds the landing pages, websites and CRM automation those campaigns land on.",
    url: SITE_URL,
    image: `${SITE_URL}/images/bilal-shafqat-portrait.jpg`,
    email: SITE_EMAIL,
    address: ADDRESS,
    sameAs: SAME_AS,
    knowsAbout: KNOWS_ABOUT,
    // `hasOccupation` states the role and where it is performed, which
    // `jobTitle` alone does not. Without a verified Business Profile this is
    // the only structured statement on the site that ties the person to Dubai
    // as a place of work rather than merely as a postal address.
    //
    // No `estimatedSalary`, no `experienceRequirements` and no date range: all
    // three would be figures not visible on any page, which this file forbids.
    hasOccupation: {
      "@type": "Occupation",
      name: "Freelance Digital Marketer",
      occupationLocation: { "@type": "City", name: "Dubai" },
      skills: KNOWS_ABOUT.join(", "),
    },
    worksFor: ref(ID.business, "ProfessionalService"),
  };
}

export function businessNode() {
  return {
    "@type": "ProfessionalService",
    "@id": ID.business,
    name: "Bilal Shafqat",
    description:
      "Freelance digital marketer in Dubai: paid ads, SEO, social media, websites, apps and CRM automation.",
    url: SITE_URL,
    // Added 2026-11-05 after the Rich Results Test flagged both as missing.
    // The phone is the WhatsApp line shown in the footer and on /contact.
    logo: `${SITE_URL}/icons/icon-512.png`,
    image: `${SITE_URL}/images/bilal-shafqat-portrait.jpg`,
    email: SITE_EMAIL,
    telephone: SITE_PHONE_HREF,
    address: ADDRESS,
    // AE and GB only. These are the two markets with delivered work behind
    // them; the roadmap's US and Canada ambition has no shipped project yet,
    // and areaServed is a claim, not a wish.
    areaServed: [
      { "@type": "Country", name: "AE" },
      { "@type": "Country", name: "GB" },
    ],
    founder: ref(ID.person, "Person"),
    knowsAbout: KNOWS_ABOUT,
    // No priceRange. It was added when /pricing published figures and removed
    // with them on 2026-11-11: the property must describe numbers the site
    // actually shows, and it no longer shows any.
  };
}

export function websiteNode() {
  return {
    "@type": "WebSite",
    "@id": ID.website,
    url: SITE_URL,
    name: "Bilal Shafqat",
    publisher: ref(ID.business, "ProfessionalService"),
    inLanguage: "en",
  };
}

/** The homepage as a page about the person (added 2026-10-24, roadmap 420).
 *  Google was showing /appointment for the bare name; this states in the
 *  markup that the homepage is the page about Bilal Shafqat, alongside the
 *  name now in its description and opening line. /about stays the
 *  `ProfilePage`; this is the site's front door, not a second profile. */
export function homePageNode() {
  return {
    "@type": "WebPage",
    "@id": `${SITE_URL}/#webpage`,
    url: SITE_URL,
    name: "Bilal Shafqat, freelance digital marketer in Dubai",
    inLanguage: "en",
    isPartOf: ref(ID.website, "WebSite"),
    about: ref(ID.person, "Person"),
  };
}

/** A single service category. Every field comes from the page's own copy —
 *  nothing is generated. */
export function serviceNode(opts: {
  name: string;
  description: string;
  serviceType: string;
  url: string;
}) {
  return {
    "@type": "Service",
    "@id": `${opts.url}#service`,
    name: opts.name,
    description: opts.description,
    serviceType: opts.serviceType,
    provider: ref(ID.business, "ProfessionalService"),
    areaServed: [
      { "@type": "Country", name: "AE" },
      { "@type": "Country", name: "GB" },
    ],
  };
}

/** Only ever called with the questions and answers the page actually renders.
 *  A `FAQPage` describing text a visitor cannot see is exactly the kind of
 *  mismatch that earns a manual action. */
export function faqNode(url: string, qa: { question: string; answer: string }[]) {
  return {
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    mainEntity: qa.map((x) => ({
      "@type": "Question",
      name: x.question,
      acceptedAnswer: { "@type": "Answer", text: x.answer },
    })),
  };
}

/** A recovered WordPress article (roadmap 275).
 *
 *  `datePublished` is the original byline date and `dateModified` the post's
 *  own `updatedAt` (the last day its content changed: the recovery date for a
 *  post untouched since, a later date for one edited or written after). They
 *  are genuinely different events — claiming the piece was written this year
 *  would misdate a year-old article to both readers and crawlers.
 *
 *  No `image`: the article artwork did not survive the migration, and pointing
 *  `image` at the site-wide OG card would describe a picture the article does
 *  not contain. Google treats it as optional for `Article`; a wrong value is
 *  worse than a missing one.
 */
export function articleNode(opts: {
  url: string;
  headline: string;
  description: string;
  datePublished: string;
  dateModified: string;
  keywords: string[];
  wordCount: number;
  /** Absolute URL of the post's card image, when it has one. */
  image?: { url: string; width: number; height: number };
}) {
  return {
    "@type": "Article",
    "@id": `${opts.url}#article`,
    headline: opts.headline,
    description: opts.description,
    ...(opts.image
      ? { image: { "@type": "ImageObject", url: opts.image.url, width: opts.image.width, height: opts.image.height } }
      : {}),
    datePublished: opts.datePublished,
    dateModified: opts.dateModified,
    keywords: opts.keywords,
    wordCount: opts.wordCount,
    inLanguage: "en",
    author: ref(ID.person, "Person"),
    publisher: ref(ID.business, "ProfessionalService"),
    isPartOf: ref(ID.website, "WebSite"),
    mainEntityOfPage: { "@type": "WebPage", "@id": opts.url },
  };
}

export function breadcrumbNode(url: string, trail: { name: string; item: string }[]) {
  return {
    "@type": "BreadcrumbList",
    "@id": `${url}#breadcrumb`,
    itemListElement: trail.map((t, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: t.name,
      item: t.item,
    })),
  };
}

/** Wraps nodes in a single `@graph`, which is what lets one block describe
 *  several linked entities instead of several blocks each describing one. */
export function graph(nodes: object[]) {
  return { "@context": "https://schema.org", "@graph": nodes };
}
