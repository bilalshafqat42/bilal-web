"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MatchMode } from "@/data/navigation";

/**
 * A menu link that knows whether it is the current page.
 *
 *   <NavLink href="/portfolio" match="section">Work</NavLink>
 *
 * `exact` is current on its own URL only; `section` also on every URL under it
 * (Services on /services/seo, Work on a case study).
 *
 * `aria-current="page"` on the URL itself, as WAI-ARIA defines it, and
 * `aria-current="true"` inside the section, so a screen reader is not told
 * the /services link is the page when the page is /services/seo. Both show
 * the same 6px dot when `dot` is set.
 *
 * A client component only because it reads the current path.
 */
type Props = {
  href: string;
  children: React.ReactNode;
  match?: MatchMode;
  /** Show the current-page dot under the link (the desktop bar). */
  dot?: boolean;
  className?: string;
};

export function currentState(href: string, pathname: string, match: MatchMode) {
  if (pathname === href) return "page" as const;
  if (match === "section" && pathname.startsWith(`${href}/`)) return "true" as const;
  return undefined;
}

export default function NavLink({ href, children, match = "exact", dot = false, className = "" }: Props) {
  const current = currentState(href, usePathname() || "/", match);
  const marker =
    dot && current
      ? "after:absolute after:bottom-1.5 after:left-1/2 after:size-1.5 after:-translate-x-1/2 after:rounded-full after:bg-brand-ink"
      : "";
  return (
    <Link href={href} aria-current={current} className={`relative ${marker} ${className}`}>
      {children}
    </Link>
  );
}
