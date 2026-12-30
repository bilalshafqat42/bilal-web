"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Cookie, X } from "lucide-react";
import { getConsent, setConsent } from "@/lib/consent";
import { captureAttribution } from "@/lib/attribution";

export default function CookieConsent() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const answered = getConsent();
    if (answered === "granted") captureAttribution();
    // Only ask if they have not answered before.
    if (answered === null) {
      const t = setTimeout(() => setOpen(true), 900);
      return () => clearTimeout(t);
    }
  }, []);

  function choose(value: "granted" | "denied") {
    setConsent(value);
    if (value === "granted") captureAttribution();
    setOpen(false);
  }

  // Publish the banner's presence so the floating Quick Enquiry button can get
  // out of its way. On a phone the banner stacks to a column and fills the
  // lower third of the screen, hiding that button for the whole of a first
  // visit — the visit where it matters most (roadmap 213.35).
  //
  // A data attribute rather than shared state: neither component has to import
  // the other, and the rule lives with the button it moves.
  useEffect(() => {
    if (!open) return;
    document.documentElement.dataset.consentOpen = "true";
    return () => {
      delete document.documentElement.dataset.consentOpen;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="consent-title"
      className="consent-banner pointer-events-none fixed inset-x-0 bottom-0 z-[60] p-3 sm:p-5"
    >
      {/* `relative` so the mobile close button below positions against this
          card rather than against the fixed wrapper, where it landed a few
          pixels off (roadmap 213.35). */}
      <div className="glass-nav pointer-events-auto relative mx-auto flex max-w-4xl flex-col gap-3 r-card border border-border p-4 shadow-2xl shadow-black/40 sm:flex-row sm:items-center sm:gap-6 sm:p-6">
        {/* Hidden on phones (2026-12-30): the icon took a row of its own there,
            pushing the banner over the hero. */}
        <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/15 sm:flex">
          <Cookie size={19} className="text-gold" />
        </span>

        <div className="flex-1">
          <p id="consent-title" className="pr-8 text-sm font-semibold text-ink sm:pr-0">
            Cookies and campaign tracking
          </p>
          {/* Rewritten 2026-10-24 (audit batch 2). The old text said the data
              "stays on this site for this session only", but Accept also loads
              the Meta Pixel (`_fbp`, 90 days) and lets Google Analytics write
              `_ga` (two years by default; `cookie_expires` is not set in
              `Analytics.tsx`). Kept to four lines on a phone: a longer paragraph
              became the homepage's LCP element on a first visit. The campaign
              note (session storage, this tab only) is listed on /privacy.
              Wording to be checked by Bilal's adviser. */}
          <p className="mt-1.5 text-sm text-muted leading-relaxed">
            Accept, and Google Analytics and the Meta Pixel use cookies to measure
            which pages and ads work: Meta&apos;s lasts 90 days, Google&apos;s up to two
            years. Decline and nothing is stored.{" "}
            <Link href="/privacy" className="text-gold underline underline-offset-2 hover:opacity-80">
              What&apos;s stored
            </Link>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <button
            onClick={() => choose("denied")}
            className="rounded-control border border-border px-5 py-2.5 font-display text-sm text-ink transition-colors hover:bg-white/5"
          >
            Decline
          </button>
          <button
            onClick={() => choose("granted")}
            className="btn-primary rounded-control px-5 py-2.5 text-sm font-display"
          >
            Accept
          </button>
        </div>

        {/* 40x40 hit area around the 16px icon. Offset 4px from the corner so
            the glyph itself sits exactly where it did at `right-4 top-4`. */}
        <button
          type="button"
          onClick={() => choose("denied")}
          aria-label="Close and decline"
          className="absolute right-1 top-1 inline-flex h-10 w-10 items-center justify-center rounded-control text-muted transition-colors hover:text-ink sm:hidden"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
