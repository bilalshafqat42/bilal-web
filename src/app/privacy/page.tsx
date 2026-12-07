import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import PageOpener from "@/components/layout/PageOpener";
import ConsentReset from "@/components/forms/ConsentReset";
import { SITE_URL, breadcrumbNode, graph, ref, ID, jsonLdSafe } from "@/lib/schema";
import { SITE_EMAIL } from "@/lib/contact";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Privacy & What This Site Stores | Bilal Shafqat, Dubai",
    // Was 104 characters and left a third of the space Google gives you unused.
    description:
      "What this site stores: Google Analytics, the Meta Pixel, campaign tracking and enquiry details, what each is for, and how to decline or delete.",
    path: "/privacy",
  }),
  robots: { index: true, follow: true },
};

/** Shown on the page so a visitor can tell whether what they are reading is
 *  current. Update it whenever the rows below change. */
// 13 October 2026: the lead-backup row was added (0ed36bc, roadmap 399).
// 24 October 2026: cookie names and lifetimes added to the Google Analytics and
// Meta rows, to match the rewritten cookie banner (audit batch 2).
const LAST_UPDATED = "7 December 2026";

const rows = [
  {
    what: "Your consent choice",
    where: "Browser local storage",
    why: "So the cookie banner doesn't ask again on every visit.",
    optional: "No. Without it the banner cannot remember your answer.",
  },
  {
    what: "Campaign source (utm_source, utm_medium, utm_campaign, and ad click IDs such as gclid or fbclid)",
    where: "Browser session storage, cleared when you close the tab",
    why: "So that if you send an enquiry, I can tell which campaign or search brought you here.",
    optional: "Yes. Decline on the banner and nothing is stored.",
  },
  {
    what: "Google Analytics (GA4): pages you visit, roughly where you are, and what kind of device you use. If you accept, it sets _ga cookies identifying your browser, which last up to two years",
    where: "Sent to Google, which may transfer it outside the UAE. Accepting also lets Google use it to measure and personalise advertising",
    why: "So I can see which pages people actually read and which ones are not working.",
    optional:
      "Partly. The script loads on every page, but it is set to store nothing until you accept. Decline and it keeps storing nothing.",
  },
  {
    // 7 December 2026: the anonymous contact-click counter
    // (src/app/api/action/route.ts) and the page name added to WhatsApp messages.
    what: "A count when you press WhatsApp, a phone number or an email address: which of the three, on which page, and the date. No cookie, no name, no IP address and nothing that identifies you or your device. A WhatsApp message also starts with the page you were on, which you can delete before sending",
    where: "This site's own server",
    why: "So I know how many people get in touch from each page, including people who decline cookies.",
    optional: "It is anonymous, so there is nothing to decline or delete. You can also remove the page name from the WhatsApp message before you send it.",
  },
  {
    what: "Booking details when you open the calendar (name, email, and the answers you picked)",
    where: "Sent to Cal.com, which handles the scheduling",
    why: "So the call lands in both our calendars and you get a confirmation you can reschedule from.",
    optional: "Yes. The calendar only loads if you press \u201cShow available times\u201d, and nothing is sent unless you book.",
  },
  {
    what: "Meta (Facebook) Pixel: page views, and an _fbp cookie identifying your browser, which lasts 90 days",
    where: "Sent to Meta Platforms Ireland, which may transfer it outside the UAE",
    why: "So I can measure and retarget advertising. It loads only after you accept.",
    optional: "Yes. Decline on the banner and the pixel never loads at all.",
  },
  {
    what: "Enquiry details you type (name, email, phone, service, message)",
    where: "Sent to my lead system when you press send. If that system is briefly unavailable, a copy is kept on this site's server and emailed to me so your enquiry is not lost, then deleted once it reaches the lead system",
    why: "So I can reply to you.",
    optional: "Yes. Don't submit the form. Email or WhatsApp me instead.",
  },
];


/**
 * Structured data. This page had none until 2026-09-16, which meant Google had
 * no typed description of it at all.
 */
const pageUrl = `${SITE_URL}/privacy`;

const schema = graph([
  {
    "@type": "WebPage",
    "@id": `${pageUrl}#page`,
    url: pageUrl,
    name: "Privacy and what is stored",
    description: "What this site stores, why, and how to have it removed.",
    inLanguage: "en",
    isPartOf: ref(ID.website, "WebSite"),
    about: ref(ID.business, "ProfessionalService"),
  },
  breadcrumbNode(pageUrl, [
    { name: "Home", item: SITE_URL },
    { name: "Privacy", item: pageUrl },
  ]),
]);

export default function PrivacyPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdSafe(schema) }} />
      <main id="main" tabIndex={-1} className="flex-1 pb-16 sm:pb-20">
        <PageOpener
          eyebrow="Privacy"
          title="What this site stores"
          standfirst="Short version: no advertising cookie is written and the Meta Pixel never loads until you accept on the cookie banner. Google Analytics does load on every page, but it is set to store nothing about you unless you accept, and declining keeps it that way. Everything this site can store is listed below, in plain language."
        />

        <section className="relative mt-14">
          <div className="site-container">
            <div className="space-y-5">
              {rows.map((r) => (
                <div key={r.what} className="r-card surface-1 p-6">
                  <h2 className="t-h3 text-ink">{r.what}</h2>
                  <dl className="mt-4 space-y-2.5 text-sm">
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
                      <dt className="w-28 shrink-0 text-xs uppercase tracking-wide text-gold">Stored</dt>
                      <dd className="text-muted">{r.where}</dd>
                    </div>
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
                      <dt className="w-28 shrink-0 text-xs uppercase tracking-wide text-gold">Why</dt>
                      <dd className="text-muted">{r.why}</dd>
                    </div>
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
                      <dt className="w-28 shrink-0 text-xs uppercase tracking-wide text-gold">Optional</dt>
                      <dd className="text-muted">{r.optional}</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>

            <div className="mt-10 r-card surface-1 p-6">
              <h2 className="t-h3 text-ink">Changing your mind</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Use the button below and the banner will ask again, whichever way
                you answered the first time. It also clears the campaign source
                held for this tab. Clearing this site&apos;s data in your browser
                does the same thing.
              </p>
              <ConsentReset className="mt-4" />
              <h2 className="t-h3 mt-6 text-ink">What you can ask me for</h2>
              <p className="mt-3 text-sm text-muted leading-relaxed">
                You can ask what I hold about you, ask me to correct it, or ask me
                to delete it. Email{" "}
                {/* Plain text rather than a mailto link on purpose: a legal
                    contact route should not depend on the visitor having a mail
                    client configured. Unchanged since item 179. */}
                <span className="text-gold">{SITE_EMAIL}</span> and say
                which.
              </p>

              <h2 className="t-h3 mt-6 text-ink">Who is responsible for this</h2>
              <p className="mt-3 text-sm text-muted leading-relaxed">
                Bilal Shafqat, working as an independent freelancer in Dubai,
                United Arab Emirates. Questions about anything on this page go to
                the same address above.
              </p>
            </div>

            <p className="mt-8 text-center text-xs text-muted">
              Last updated {LAST_UPDATED}.
            </p>
          </div>
        </section>
      </main>
    </>
  );
}
