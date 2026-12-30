"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

/**
 * The phone and tablet menu: the "Menu" / "Close" button and the panel under
 * the bar. Hidden from the `desk` breakpoint (1200px) up.
 *
 *   <MobileMenu><MobileMenuLinks /></MobileMenu>
 *
 * Only the opening and closing live here; the rows arrive as server-rendered
 * `children`, so every link is in the HTML while the menu is closed. Closed,
 * the panel carries the `hidden` attribute: out of sight, out of the Tab
 * order, still in the page.
 *
 * While open: the page behind does not scroll (the panel scrolls inside
 * itself), and `html[data-menu-open]` is set so the phone booking bar stands
 * down. Closes on Escape (focus back to the button), on any link inside it, on
 * a route change, and if the window widens past `desk`, where the panel is not
 * shown and an open state would leave the page locked.
 */
export default function MobileMenu({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    root.dataset.menuOpen = "true";

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const wide = window.matchMedia("(min-width: 75rem)");
    const onWide = (e: MediaQueryListEvent) => {
      if (e.matches) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      document.body.style.overflow = prevOverflow;
      delete root.dataset.menuOpen;
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-14 items-center gap-2 rounded-control px-4 font-display text-lg text-brand-ink transition-colors hover:bg-brand-light-grey desk:hidden"
      >
        {/* The three-line icon is what most people look for (2026-12-30). The
            word stays as the button's name; the icon is decoration. */}
        {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        {open ? "Close" : "Menu"}
      </button>
      <div
        id={panelId}
        hidden={!open}
        onClick={(e) => {
          if ((e.target as Element).closest("a")) setOpen(false);
        }}
        className="absolute inset-x-0 top-full mt-2 max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain rounded-panel border border-brand-line bg-brand-white text-brand-ink shadow-float desk:hidden"
      >
        {children}
      </div>
    </>
  );
}
