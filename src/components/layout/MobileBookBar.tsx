"use client";

import { usePathname } from "next/navigation";
import BookButton, { BOOK_HREF } from "@/components/ui/BookButton";

/**
 * The booking button fixed to the bottom of a phone screen, below 768px.
 *
 * Not rendered on the booking and contact pages, which are already the place
 * it leads. Everything else about when it stands down is CSS, in globals.css
 * under "Phone booking bar": while the cookie banner, a popup, the search
 * panel or the menu is open, or while a form field has focus (the phone
 * keyboard is up). The same file adds the space at the end of the page so it
 * never covers the footer, and lifts the WhatsApp button above it.
 *
 * A client component only because it reads the current path.
 */
const HIDDEN_ON = [BOOK_HREF, "/contact"];

export default function MobileBookBar() {
  const pathname = usePathname() || "/";
  if (HIDDEN_ON.includes(pathname)) return null;
  return (
    <div className="mobile-book-bar fixed inset-x-4 z-40 md:hidden">
      <BookButton size="lg" fullWidth data-cta="mobile-bar" />
    </div>
  );
}
