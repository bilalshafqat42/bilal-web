import Link from "next/link";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { ArrowRight } from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import PageOpener from "@/components/layout/PageOpener";
import {
  disciplineGroups,
  disciplineHref,
  disciplineCount,
  hasPortfolioPage,
} from "@/data/disciplines";
import CaseStudyGrid from "@/components/portfolio/CaseStudyGrid";
import Contact from "@/components/sections/Contact";
import { SITE_URL, breadcrumbNode, graph, ref, ID, jsonLdSafe } from "@/lib/schema";
import { disciplinesWithPages, caseStudiesForService } from "@/data/disciplines";
import { publishedClients } from "@/data/caseStudies";
import Eyebrow from "@/components/ui/Eyebrow";

/** Small whole numbers as words, the way the copy reads ("Two clients"). */
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const word = (n: number) => WORDS[n] ?? String(n);

/** Counts for the copy below, derived from the published data so publishing a
 *  client cannot leave the opener describing the old portfolio. Until
 *  2026-10-24 the description, H1 and standfirst all described LEOS alone,
 *  although the Texdale case study was published that day. */
const published = publishedClients();
const clientCount = published.length;
const sectorCount = new Set(published.map((c) => c.industry)).size;
// Launch pages: the projects under a client other than its featured one (the
// LEOS sales application is featured, and is a tool rather than a launch).
// Real estate only since 2026-11-17: Texdale's sub-pages are projects too,
// and a website or an app design is not an off-plan launch.
const launchCount = published
  .filter((c) => c.industry === "Real Estate & Property")
  .flatMap((c) => c.projects.filter((p) => p.slug !== c.featured?.projectSlug))
  .length;

export const metadata: Metadata = pageMetadata({
  title: "Portfolio: Off-Plan Launches & App Work | Bilal Shafqat",
  // The old description said "browse by discipline", which described the page
  // this one replaced — the discipline browser is now a footnote below the work,
  // not the page's purpose. 868px against the 920px limit (serpWidth.mjs), 2026-10-26.
  description: `${word(clientCount)} clients, ${word(sectorCount).toLowerCase()} sectors: launches, a website and apps for a developer, digital marketing for a UK manufacturer and a Dubai HR website.`,
  path: "/portfolio",
});


/**
 * `LogoWall` was removed from this page on 2026-09-17. Its headline reads
 * "Trusted Across UK & UAE Real Estate" and there is one client behind it, so a
 * plural claim sat above a single logo — which draws attention to the gap rather
 * than covering it. None of the seven portfolio pages reviewed that day shows a
 * logo wall with one logo. The component is untouched and goes back the moment
 * there is a third client.
 *
 * Structured data. This page had none until 2026-09-16, which meant Google had
 * no typed description of it at all.
 */
const pageUrl = `${SITE_URL}/portfolio`;

const schema = graph([
  {
    "@type": "CollectionPage",
    "@id": `${pageUrl}#page`,
    url: pageUrl,
    name: "Portfolio",
    description:
      "Work browsable by discipline and by client: websites, launch pages, React Native apps and social campaign creative.",
    inLanguage: "en",
    isPartOf: ref(ID.website, "WebSite"),
    about: ref(ID.business, "ProfessionalService"),
    author: ref(ID.person, "Person"),
    // Only the disciplines that actually have a page. A discipline routed to a
    // service page has no portfolio URL to list, and listing one that 404s is
    // worse than listing nothing.
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: disciplinesWithPages().length,
      itemListElement: disciplinesWithPages().map((d, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: d.title,
        url: `${SITE_URL}/portfolio/${d.slug}`,
      })),
    },
  },
  breadcrumbNode(pageUrl, [
    { name: "Home", item: SITE_URL },
    { name: "Portfolio", item: pageUrl },
  ]),
]);

export default function PortfolioPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdSafe(schema) }} />
      <main id="main" tabIndex={-1} className="flex-1">
        {/* A real hero with the page's h1 in it. Until 2026-09-16 this page had
            no hero at all: it opened on a featured-work link card, and its only
            h1 sat halfway down inside the old `CaseStudies` section. Removing
            that section took the h1 with it, which is exactly the failure
            `SectionHeading`'s own comment warns about. */}
        {/* Argument-first, per the journey comparison. The old H1 was "Case
            studies across marketing, design & development" — a category label
            any agency could write. Six of the seven reference sites read on
            2026-09-17 open with exactly that kind of label; the two that do not
            are the two worth copying.

            The keyword is still here. A claim and a search term are not in
            conflict: "off-plan launches", "Dubai" and "campaign" all survive. */}
        <PageOpener
          crumbs={[{ label: "Home", href: "/" }, { label: "Portfolio" }]}
          eyebrow="Selected work"
          title={
            <>
              Property launches and B2B marketing where{" "}
              <span className="text-gradient">one person owned the page and the spend</span>
            </>
          }
          standfirst={
            <>
              {word(launchCount)} off-plan launches, a corporate website, a sales
              application and a cross-platform app for a Dubai and UK property
              developer, complete digital marketing for two textile chemicals
              manufacturers, a website for a Dubai recruitment agency and a
              bilingual booking platform for a Dubai home services company. Every
              project below opens into the brief, the decisions behind it and what
              shipped.
            </>
          }
        />

        {/* The GEO block. AI answers quote specific, checkable reasoning — this
            is the most quotable paragraph on the page, and it is lifted from the
            Hadley Heights case study rather than written for the index. */}
        {/* `section-pad-tight`, not `pb-14`. This is the first block in the
            black area under the white opener, and with bottom padding only it
            sat flush against the boundary — the page looked like the section
            had been cut off rather than started. Padding rather than margin
            because the background is painted here. */}
        <section className="site-container section-pad-tight">
          <Reveal>
            <div className="max-w-[68ch] border-l-2 border-gold/60 pl-6">
              <Eyebrow as="p">
                One decision, as an example
              </Eyebrow>
              <p className="mt-3 text-lg leading-relaxed text-ink">
                The entry price sits in the hero (from AED 1 million on Hadley
                Heights), so someone outside the bracket leaves before filling in a
                form.
              </p>
              <p className="mt-3 text-base leading-relaxed text-muted">
                It costs clicks, and it looks worse on a traffic report. It produces a
                better cost per qualified lead, which is the number that matters. That
                is only a trade worth making when the same person owns the page and the
                spend pointed at it.
              </p>
            </div>
          </Reveal>
        </section>

        {/* How the work was run, added 2026-11-16 (site audit: /portfolio was
            the thinnest real page at 495 words, and it was one of the few
            pages with no link home in its own words). */}
        <section className="site-container pb-6">
          <Reveal>
            <div className="max-w-[68ch]">
              <Eyebrow as="p">How these projects were run</Eyebrow>
              <p className="mt-3 text-base leading-relaxed text-muted">
                Every project here was planned, designed, built and marketed by one
                person. I work as a{" "}
                <Link
                  href="/freelance-digital-marketer-vs-agency-dubai"
                  className="font-semibold text-ink underline decoration-gold/50 decoration-2 underline-offset-4 transition-colors hover:text-gold"
                >
                  freelance digital marketer in Dubai
                </Link>
                , so the client deals with the person doing the work: the same person
                writes the ad, builds the page it lands on and connects the enquiry to
                the CRM behind it.
              </p>
              <p className="mt-3 text-base leading-relaxed text-muted">
                That is why the case studies talk about decisions rather than
                deliverables. Each one sets out the brief, what was decided and why,
                and what went live. Results are published only where the client has
                agreed, so most pages describe the work rather than claim numbers.
              </p>
            </div>
          </Reveal>
        </section>

        {/* One grid of real case studies, replacing two sections that both
            claimed to be the portfolio: `WorkByType`, 26 loose captures sliced
            by artefact type, and `CaseStudies`, five hard-coded entries with no
            images and no links to any of the six case studies that exist. */}
        <CaseStudyGrid />

        {/* Browse by discipline, moved below the work on 2026-09-17.
            Above it, it competed with the grid's own filters and asked a visitor
            to choose a route before anything had given them a reason to care.

            It used to be described as the hub the Portfolio mega menu pointed
            into; that menu was removed with the nav trim, so this and the footer
            are now the routes to the discipline pages. It still holds all nine
            disciplines with the same honest routing — the four without a case
            study link to their service page rather than to a URL that does not
            exist. Counts are derived, never written. */}
        <section className="site-container pt-16 sm:pt-20">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6 border-b border-border pb-6">
              <div>
                <Eyebrow>
                  Browse by discipline
                </Eyebrow>
                <h2 className="t-h2 mt-4 max-w-2xl text-ink">
                  Start with what you need built
                </h2>
              </div>
              <p className="max-w-xs text-sm leading-relaxed text-faint sm:text-right">
                Counts are the pieces actually shown on each page.{" "}
                <span className="text-muted">Case study</span> means the work is
                written up in one rather than shown as a gallery. A discipline
                marked <span className="text-muted">Service</span> has no case
                study published yet.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-3 lg:gap-8">
              {disciplineGroups.map((group) => (
                <div key={group.name}>
                  <Eyebrow size="sm" tone="muted">
                    {group.name}
                  </Eyebrow>
                  <ul className="mt-4 space-y-3">
                    {group.disciplines.map((d) => {
                      const count = disciplineCount(d);
                      const live = hasPortfolioPage(d) || Boolean(d.aliasHref);
                      // Paid marketing leaves no capture to build a gallery
                      // from, but the Texdale engagement covered it, so it is
                      // not "no case study yet" (audit batch 2, 2026-10-24).
                      const cases = caseStudiesForService(
                        d.serviceHref.split("#")[0].replace("/services/", ""),
                      ).length;
                      return (
                        <li key={d.slug}>
                          <Link
                            href={disciplineHref(d)}
                            className="card-hover group flex items-start justify-between gap-4 r-card surface-1 px-5 py-4"
                          >
                            <span>
                              <span className="block text-sm font-semibold text-ink transition-colors group-hover:text-gold">
                                {d.title}
                              </span>
                              <span className="mt-1 block text-sm sm:text-xs leading-relaxed text-muted">
                                {d.blurb}
                              </span>
                            </span>
                            <span className="mt-0.5 flex shrink-0 items-center gap-2">
                              {live && count > 0 ? (
                                <span className="rounded-full border border-gold/25 bg-gold/[0.07] px-2 py-0.5 font-mono text-[0.72rem] text-gold/90">
                                  {count}
                                </span>
                              ) : cases > 0 ? (
                                <Eyebrow size="sm" tone="muted">
                                  Case study
                                </Eyebrow>
                              ) : (
                                <Eyebrow size="sm" tone="muted">
                                  Service
                                </Eyebrow>
                              )}
                              <ArrowRight
                                size={15}
                                className="text-muted transition-colors group-hover:text-gold"
                              />
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </Reveal>
        </section>

        {/* Moved here from the homepage: this is the page the trust claim
            belongs on, and it now introduces the case studies rather than
            repeating the homepage. */}

        <Contact />
      </main>
    </>
  );
}
