"use client";

import { usePathname } from "next/navigation";
import { trackWhatsApp } from "@/lib/analytics";
import { SITE_PHONE_HREF } from "@/lib/contact";
import Button from "@/components/ui/Button";

/**
 * Every outbound WhatsApp link on the site.
 *
 * Added 2026-09-24 (roadmap 213.20). There were six WhatsApp links across the
 * site and **one** of them fired `whatsapp_click` — the one on the contact
 * form's success panel. The other five sent nothing to GA4 and no `Contact` to
 * Meta, including the highest-intent click on the site: the fallback offered
 * when a form submission fails, taken by someone who has already typed out an
 * enquiry and watched it not send.
 *
 * Phase 1 of the roadmap lists `whatsapp_click` among the events that "fire
 * automatically, nothing to create in either UI". That was true of one link.
 *
 * The point of a component rather than five added `onClick` handlers is that a
 * new WhatsApp link cannot be added untracked: there is no raw `wa.me` href
 * left to copy. It also carries `target`/`rel`, which two of the six omitted,
 * and owns the phone number so it is not repeated as a literal in five files.
 */

/** Digits only, because `wa.me` takes no `+`. Derived from `SITE_PHONE_HREF`,
 *  the one place the number lives, so a change there reaches WhatsApp too. */
export const WHATSAPP_NUMBER = SITE_PHONE_HREF.replace(/\D/g, "");

type Props = {
  /**
   * Where on the site this link was pressed, sent as `whatsapp_context` to GA4
   * and as `content_name` to Meta. Use a stable, readable token — these become
   * the values in a custom dimension report, so "contact-page-card" is worth
   * having and "link3" is not.
   */
  context: string;
  /** Prefilled message. Omit for the default greeting. The page path is
   *  always appended. */
  message?: string;
  className?: string;
  /** Show it as the shared light grey `Button` (2026-12-30). `className` is
   *  then outside spacing only, as for any Button. No `data-cta`, so a press
   *  still sends `whatsapp_click` alone, as the old outlined copy did. */
  button?: boolean;
  children: React.ReactNode;
  "aria-label"?: string;
};

export default function WhatsAppLink({
  context,
  message,
  className,
  button,
  children,
  "aria-label": ariaLabel,
}: Props) {
  // The page the chat started from, added to the prefilled message
  // (2026-12-07), so the source is visible in the WhatsApp chat itself even
  // for visitors who declined cookies and are invisible to GA4. The visitor
  // sees it and can delete it before sending.
  const pathname = usePathname() || "/";
  const text = `${message || "Hi Bilal, I found you on bilalshafqat.com."} (Page: ${pathname})`;
  const href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

  if (button) {
    return (
      <Button
        href={href}
        variant="light"
        target="_blank"
        rel="noopener noreferrer"
        aria-label={ariaLabel}
        onClick={() => trackWhatsApp(context)}
        className={className}
      >
        {children}
      </Button>
    );
  }

  return (
    <a
      href={href}
      // A WhatsApp link leaves the site, so it opens alongside rather than
      // replacing a page someone may still be reading. `noopener` is the part
      // that matters — without it the opened tab can reach back through
      // `window.opener`.
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel}
      // Fired on press rather than on navigation, deliberately: the click hands
      // the visitor to another application and there is no later moment this
      // page is still running to report from.
      onClick={() => trackWhatsApp(context)}
      className={className}
    >
      {children}
    </a>
  );
}
