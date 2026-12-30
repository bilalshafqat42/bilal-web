"use client";

import { useState } from "react";
import { ArrowRight, Loader2, MessageCircle } from "lucide-react";
import { useLeadSubmit, TURNSTILE_ENABLED } from "@/lib/useLeadSubmit";
import { SITE_EMAIL } from "@/lib/contact";
import WhatsAppLink from "@/components/ui/WhatsAppLink";
import Honeypot from "@/components/forms/Honeypot";
import FieldError from "@/components/forms/FieldError";
import { EMAIL_PATTERN, PHONE_PATTERN, useFieldErrors } from "@/lib/useFieldErrors";

// Never displayed. Any failed send shows the panel below instead of the
// server's text: on 2026-10-16 this form printed "Could not reach the lead
// system right now." and "Forbidden." to a visitor, which tells them nothing
// they can act on. Same rule as the popup and the contact form.
const NOT_SENT = "That didn't send.";

/**
 * Short enquiry form placed directly on a service page.
 *
 * The page previously offered only links out to /contact and /appointment.
 * Every click between reading and enquiring loses people, and someone who has
 * just read a page about UI/UX design has already told you what they want, so
 * asking them to restate it on another page is friction for no gain.
 *
 * Four fields only: name, email, phone (required since 2026-12-21, see
 * src/lib/phone.ts) and an optional message. The service is carried in a
 * hidden value from the page it sits on, so the enquiry arrives already
 * labelled.
 */
export default function InlineLeadForm({ service }: { service: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  // No success state here: the button stays disabled while the push to
  // /thank-you lands, and a failed send (fallback or not) shows one message.
  const { status, submit, turnstileRef } = useLeadSubmit({
    source: "service-page-form",
    thankYouPath: "/thank-you?source=enquiry",
    fallbackState: true,
    defaultError: NOT_SENT,
    networkError: NOT_SENT,
  });

  const { errors, fieldProps } = useFieldErrors();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) =>
    submit(e, () => ({
      fields: {
        name,
        email,
        phone,
        service,
        message: message || `Enquiry from the ${service} page.`,
      },
      service,
    }));

  return (
    <form onSubmit={onSubmit} className="mt-6 grid gap-3 sm:grid-cols-2">
      {/* Each field in its own cell, so its message sits under it rather
          than becoming a grid item of its own. */}
      <div>
        <input
          id="inline-name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          {...fieldProps("inline-name")}
          placeholder="Your name"
          aria-label="Your name"
          className="w-full rounded-xl surface-2 px-4 py-3 text-sm text-ink outline-none transition placeholder:text-faint focus:border-gold/50 focus:ring-2 focus:ring-gold/20"
        />
        <FieldError id="inline-name" message={errors["inline-name"]} />
      </div>
      <div>
        <input
          id="inline-email"
          required
          type="email"
          pattern={EMAIL_PATTERN}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          {...fieldProps("inline-email")}
          placeholder="Your email address"
          aria-label="Your email address"
          className="w-full rounded-xl surface-2 px-4 py-3 text-sm text-ink outline-none transition placeholder:text-faint focus:border-gold/50 focus:ring-2 focus:ring-gold/20"
        />
        <FieldError id="inline-email" message={errors["inline-email"]} />
      </div>
      <div className="sm:col-span-2">
        <input
          id="inline-phone"
          required
          type="tel"
          pattern={PHONE_PATTERN}
          maxLength={40}
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          {...fieldProps("inline-phone")}
          placeholder="Phone or WhatsApp, with country code (+971 50 123 4567)"
          aria-label="Your phone or WhatsApp number, with country code"
          className="w-full rounded-xl surface-2 px-4 py-3 text-sm text-ink outline-none transition placeholder:text-faint focus:border-gold/50 focus:ring-2 focus:ring-gold/20"
        />
        <FieldError id="inline-phone" message={errors["inline-phone"]} />
      </div>
      <textarea
        rows={3}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        // The page title as written, not lowercased: `toLowerCase()` gave
        // "zoho crm integration" and "ios app development".
        placeholder={`What do you need? (Optional. Blank is fine: I'll know it came from the ${service} page.)`}
        aria-label="What do you need"
        className="w-full resize-none rounded-xl surface-2 px-4 py-3 text-sm text-ink outline-none transition placeholder:text-faint focus:border-gold/50 focus:ring-2 focus:ring-gold/20 sm:col-span-2"
      />

      {/* Spam trap: bots fill it, people never see it. */}
      <Honeypot />

      {TURNSTILE_ENABLED ? <div ref={turnstileRef} className="sm:col-span-2" /> : null}

      {status === "fallback" || status === "error" ? (
        <div role="alert" className="rounded-xl border border-gold/30 bg-gold/5 p-4 sm:col-span-2">
          <p className="text-sm font-medium text-ink">That didn&apos;t send.</p>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Rather than lose your message, send it to me directly on WhatsApp, or
            email{" "}
            <a href={`mailto:${SITE_EMAIL}`} className="text-ink underline underline-offset-4">
              {SITE_EMAIL}
            </a>
            . Everything you typed is still in the form above.
          </p>
          <WhatsAppLink
            context="inline-form-fallback"
            message={`Hi Bilal, I tried the enquiry form on your ${service} page.\n\n${message || "I'd like to talk about this."}${name ? `\n\n${name}` : ""}`}
            className="btn-primary mt-4 inline-flex items-center gap-2 rounded-control px-5 py-2.5 text-sm font-display"
          >
            <MessageCircle size={15} /> Send on WhatsApp
          </WhatsAppLink>
        </div>
      ) : null}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="btn-primary inline-flex items-center justify-center gap-2 rounded-control px-6 py-3.5 text-sm font-display disabled:opacity-60 sm:col-span-2"
      >
        {status === "submitting" ? (
          <>
            <Loader2 size={15} className="animate-spin" /> Sending
          </>
        ) : (
          <>
            Send this enquiry <ArrowRight size={15} />
          </>
        )}
      </button>
      <p className="text-center text-sm sm:text-xs text-muted sm:col-span-2">
        Goes straight to me. I reply personally, usually within one working day.
      </p>
    </form>
  );
}
