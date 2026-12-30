import Link from "next/link";
import type { Metadata } from "next";
import { pillars } from "@/data/pillars";
import PageOpener from "@/components/layout/PageOpener";
import NotFoundEvent from "@/components/seo/NotFoundEvent";
import Button from "@/components/ui/Button";
import BookButton from "@/components/ui/BookButton";

export const metadata: Metadata = {
  title: "Page not found | Bilal Shafqat",
  // No `robots` here. Next.js already writes <meta name="robots"
  // content="noindex"> on every 404 response (app-render `NonIndex`), and it
  // cannot be switched off, so declaring our own produced a second, different
  // robots tag. One "noindex" is enough: "follow" is the default when nofollow
  // is absent, so links on this page are still followed.
  // No canonical (2026-11-11). Without its own `alternates` this page inherited
  // the layout's canonical of "/", so a noindex page named the homepage as its
  // main copy. Setting `alternates` replaces the layout's whole, which drops it.
  alternates: { types: { "application/rss+xml": [{ url: "/rss.xml", title: "Bilal Shafqat: Writing" }] } },
};

export default function NotFound() {
  return (
    <>
      <main id="main" tabIndex={-1} className="flex-1 pb-16 sm:pb-20">
        <NotFoundEvent />
        <PageOpener
          eyebrow="404"
          title={<>That page isn&apos;t here any more</>}
          /* Most traffic here still arrives from search results for the old
             WordPress blog, so say what happened rather than pretend the link
             was simply mistyped. Rewritten 2026-09-30: this used to read "those
             articles have been retired", which was true for a month and is now
             false — all 52 are back at their original URLs (roadmap 282). */
          standfirst={
            <>
              <p>
                The articles that used to live here are back, but this particular
                address isn&apos;t one of them. If you arrived from a search result,
                the writing is all still on the site.
              </p>
              <p>If you&apos;re here about a project, everything you need is below.</p>
            </>
          }
          actions={
            <>
              <BookButton>Start a conversation</BookButton>
              {/* The likeliest thing a visitor landing on a dead blog URL
                  actually wants, so it sits beside the commercial CTA rather
                  than in the footer. */}
              <Button href="/blog" variant="light" data-cta="secondary">Read the articles</Button>
              <Button href="/portfolio" variant="light" data-cta="secondary">See recent work</Button>
            </>
          }
        />

        <section className="relative mt-16">
          <div className="site-container">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">
              Or jump to a service
            </p>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {pillars.map((pillar) => (
                <Link
                  key={pillar.slug}
                  // `ledgerHref` where the pillar has one, as /about does.
                  // `design-content-conversion` was retired and 308s to the
                  // services hub, so the raw slug sent a visitor who had
                  // already hit a 404 straight through a redirect (213.19).
                  href={pillar.ledgerHref ?? `/services/${pillar.slug}`}
                  className="card-hover r-card surface-1 px-5 py-4 text-sm font-medium text-ink"
                >
                  {pillar.label}
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
