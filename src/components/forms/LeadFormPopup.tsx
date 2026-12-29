"use client";

import { useEffect, useRef, useState } from "react";
import { MessageSquarePlus, X, Loader2, CheckCircle2, AlertCircle, MessageCircle } from "lucide-react";
import { usePathname } from "next/navigation";
import { SITE_EMAIL } from "@/lib/contact";
import { track } from "@/lib/analytics";
import { useLeadSubmit, TURNSTILE_ENABLED } from "@/lib/useLeadSubmit";
import WhatsAppLink from "@/components/ui/WhatsAppLink";
import { useFocusTrap } from "@/lib/focusTrap";
import Honeypot from "@/components/forms/Honeypot";
import FieldError from "@/components/forms/FieldError";
import { EMAIL_PATTERN, PHONE_PATTERN, useFieldErrors } from "@/lib/useFieldErrors";

const POPUP_MESSAGE =
  "Hi Bilal, I found you through bilalshafqat.com and wanted to ask about a project.";

export default function LeadFormPopup() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { status, setStatus, submit, turnstileRef } = useLeadSubmit({
    source: "website-popup",
    thankYouPath: "/thank-you?source=enquiry",
    markSuccess: true,
    resetOnSuccess: true,
    // The popup shows one generic error with the email address, never the
    // server's text, so these are not displayed.
    defaultError: "Something went wrong.",
    networkError: "Something went wrong.",
  });
  const dialogRef = useRef<HTMLDivElement>(null);

  // This dialog never moved focus into itself, so opening the enquiry form left
  // a keyboard user on the trigger with no indication anything had happened,
  // and Tab then walked the page behind it (roadmap 213.9).
  useFocusTrap(dialogRef, open);
  const { errors, fieldProps } = useFieldErrors();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    // Restores what was there rather than "", same as the mobile drawer and
    // the lightbox: clearing it outright would unlock a page another overlay
    // still holds (audit batch 2).
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  // On phones the floating buttons (this one and WhatsApp) step aside while the
  // visitor scrolls down and return on any scroll up, at the top, or near the
  // end of the page. The rule itself is `html[data-float-hidden]` in
  // globals.css; this only publishes the direction. A data attribute for the
  // same reason as the consent handover: neither button imports the other.
  //
  // Passive, one rAF per frame at most, and only writes the DOM when the state
  // flips. Nothing here renders, so scrolling never re-renders React.
  useEffect(() => {
    const root = document.documentElement;
    const mobile = window.matchMedia("(max-width: 1023px)");
    let lastY = window.scrollY;
    let hidden = false;
    let frame = 0;
    const set = (next: boolean) => {
      if (next === hidden) return;
      hidden = next;
      if (next) root.dataset.floatHidden = "true";
      else delete root.dataset.floatHidden;
    };
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const delta = y - lastY;
      const nearEnd = y + window.innerHeight >= document.documentElement.scrollHeight - 600;
      if (!mobile.matches || y < 120 || nearEnd) set(false);
      else if (delta > 6) set(true);
      else if (delta < -6) set(false);
      // Small jitters (momentum scrolling, address bar resize) are ignored, and
      // lastY only moves once a direction has been decided.
      if (Math.abs(delta) > 6) lastY = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    mobile.addEventListener("change", update);
    return () => {
      window.removeEventListener("scroll", onScroll);
      mobile.removeEventListener("change", update);
      if (frame) cancelAnimationFrame(frame);
      delete root.dataset.floatHidden;
    };
  }, []);

  // Dismiss once the navigation the submit started has actually landed.
  //
  // This component lives in the root layout, so a client-side route change does
  // not unmount it and `open` survived a successful submission: the visitor
  // arrived on /thank-you with the "Query sent" modal still covering it and
  // `body.overflow` still `hidden`, needing a click to escape — at the moment
  // immediately after converting (roadmap 213.11).
  //
  // Closing on the path change rather than before `router.push` keeps the
  // success state visible while a slow navigation is in flight, which is the
  // only feedback the visitor gets in that window, and still leaves nothing
  // over the destination once it arrives.
  //
  // Adjusted during render rather than in an effect: derived state, and an
  // effect here trips `react-hooks/set-state-in-effect`.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    if (open) {
      setOpen(false);
      setStatus("idle");
    }
  }

  const closeAndReset = () => {
    setOpen(false);
    setTimeout(() => setStatus("idle"), 300);
  };

  // No `service` in the popup, so `generate_lead` reports it as unspecified.
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) =>
    submit(e, (data) => ({
      fields: {
        name: data.get("name"),
        email: data.get("email"),
        phone: data.get("phone"),
        message: data.get("message"),
      },
    }));

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          track("quick_enquiry_open", { page_path: window.location.pathname });
        }}
        // Stands down while the consent banner is up. Two competing calls to
        // action at once is the wrong ask, and on a phone the banner covered
        // this button outright (roadmap 213.35). It returns as soon as the
        // visitor answers, either way.
        className="btn-primary fixed bottom-6 right-6 z-40 inline-flex max-md:hidden items-center gap-2 rounded-full px-5 py-3.5 text-sm font-semibold shadow-lg shadow-black/30 transition-shadow hover:shadow-xl floating-enquiry"
        aria-haspopup="dialog"
        // The visible label is hidden below 640px, which left the button with
        // no accessible name on phones (audit 2026-10-14).
        aria-label="Quick Enquiry"
      >
        <MessageSquarePlus size={18} aria-hidden />
        <span className="hidden sm:inline">Quick Enquiry</span>
      </button>

      {open ? (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="lead-form-heading"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={closeAndReset}
          />

          <div className="glass-strong relative w-full max-w-md r-card border border-border p-7 sm:p-8">
            <button
              type="button"
              onClick={closeAndReset}
              aria-label="Close"
              className="absolute right-2.5 top-2.5 flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-white/5 hover:text-ink transition-colors"
            >
              <X size={18} />
            </button>

            {status === "success" ? (
              <div className="py-6 text-center">
                <CheckCircle2 size={40} className="mx-auto text-gold" />
                <h3 id="lead-form-heading" className="t-h5 mt-4 text-ink">Query sent</h3>
                <p className="mt-2 text-sm text-muted leading-relaxed">
                  Thanks for reaching out. I&apos;ll get back to you shortly.
                </p>
                <button
                  type="button"
                  onClick={closeAndReset}
                  className="mt-6 btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold"
                >
                  Close
                </button>
              </div>
            ) : (
              <>
                <h3 id="lead-form-heading" className="t-h5 text-ink">
                  Send a quick query
                </h3>
                <p className="mt-1.5 text-sm text-muted leading-relaxed">
                  Tell me a bit about what you need and I&apos;ll follow up directly.
                </p>

                <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
                  {/* Spam trap: bots fill it, people never see it. */}
                  <Honeypot />

                  <div>
                    <label htmlFor="lead-name" className="text-xs font-medium text-muted">
                      Name
                    </label>
                    <input
                      id="lead-name"
                      {...fieldProps("lead-name")}
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      className="mt-1.5 w-full rounded-xl surface-2 px-4 py-2.5 text-sm text-ink placeholder:text-faint outline-none transition focus:border-gold/50 focus:ring-2 focus:ring-gold/20"
                      placeholder="Your name"
                    />
                    <FieldError id="lead-name" message={errors["lead-name"]} />
                  </div>

                  <div>
                    <label htmlFor="lead-email" className="text-xs font-medium text-muted">
                      Email
                    </label>
                    <input
                      id="lead-email"
                      {...fieldProps("lead-email")}
                      name="email"
                      type="email"
          pattern={EMAIL_PATTERN}
                      autoComplete="email"
                      required
                      className="mt-1.5 w-full rounded-xl surface-2 px-4 py-2.5 text-sm text-ink placeholder:text-faint outline-none transition focus:border-gold/50 focus:ring-2 focus:ring-gold/20"
                      placeholder="you@company.com"
                    />
                    <FieldError id="lead-email" message={errors["lead-email"]} />
                  </div>

                  <div>
                    <label htmlFor="lead-phone" className="text-xs font-medium text-muted">
                      Phone or WhatsApp
                    </label>
                    <input
                      id="lead-phone"
                      {...fieldProps("lead-phone")}
                      aria-describedby={errors["lead-phone"] ? "lead-phone-error" : "lead-phone-hint"}
                      name="phone"
                      type="tel"
                      pattern={PHONE_PATTERN}
                      maxLength={40}
                      autoComplete="tel"
                      required
                      className="mt-1.5 w-full rounded-xl surface-2 px-4 py-2.5 text-sm text-ink placeholder:text-faint outline-none transition focus:border-gold/50 focus:ring-2 focus:ring-gold/20"
                      placeholder="+971 5X XXX XXXX"
                    />
                    <FieldError id="lead-phone" message={errors["lead-phone"]} />
                    <p id="lead-phone-hint" className="mt-1 text-xs text-faint">With country code, e.g. +971 for the UAE.</p>
                  </div>

                  <div>
                    <label htmlFor="lead-message" className="text-xs font-medium text-muted">
                      What do you need help with?
                    </label>
                    <textarea
                      id="lead-message"
                      {...fieldProps("lead-message")}
                      name="message"
                      required
                      rows={3}
                      className="mt-1.5 w-full resize-none rounded-xl surface-2 px-4 py-2.5 text-sm text-ink placeholder:text-faint outline-none transition focus:border-gold/50 focus:ring-2 focus:ring-gold/20"
                      placeholder="Briefly describe your project or query"
                    />
                    <FieldError id="lead-message" message={errors["lead-message"]} />
                  </div>

                  {TURNSTILE_ENABLED ? <div ref={turnstileRef} /> : null}

                  {status === "error" ? (
                    <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-xs text-red-300">
                      <AlertCircle size={14} className="mt-0.5 shrink-0" />
                      <span>
                        Something went wrong. Please email{" "}
                        <a href={`mailto:${SITE_EMAIL}`} className="underline">{SITE_EMAIL}</a>{" "}
                        directly instead.
                      </span>
                    </div>
                  ) : null}

                  <button
                    type="submit"
                    disabled={status === "submitting"}
                    className="btn-primary mt-1 inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold disabled:opacity-60"
                  >
                    {status === "submitting" ? (
                      <>
                        <Loader2 size={16} className="animate-spin" /> Sending...
                      </>
                    ) : (
                      "Send query"
                    )}
                  </button>
                </form>

                {/* WhatsApp folded in here, replacing the separate floating
                    bubble. That bubble was a third widget in the same corner
                    and the only off-brand colour on the page — #25D366 against
                    a gold-on-near-black palette. Same destination, brand
                    tokens, one widget instead of three. */}
                <div className="mt-5 border-t border-border pt-5">
                  <p className="text-xs text-muted">Prefer to message?</p>
                  <WhatsAppLink
                    context="quick-enquiry-popup"
                    message={POPUP_MESSAGE}
                    className="mt-2.5 inline-flex items-center gap-2 rounded-full surface-2 px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-gold/40 hover:text-gold"
                  >
                    <MessageCircle size={15} className="text-gold" />
                    Continue on WhatsApp
                  </WhatsAppLink>
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
