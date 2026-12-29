"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";

/**
 * The desktop Services menu: the arrow button beside "Services" and the panel
 * it opens.
 *
 *   <ServicesPanel><ServicesPanelLinks /></ServicesPanel>
 *
 * Only the opening and closing live here. The links arrive as `children`,
 * rendered on the server, so they are real `<a href>` links in the HTML even
 * while the panel is closed. Closed, the panel is `invisible`, which keeps its
 * links out of the Tab order and away from screen readers without taking
 * them out of the page.
 *
 * Closes on Escape (focus goes back to the arrow), on a click outside, on a
 * click on any link inside it, and on a route change (back and forward never
 * click anything).
 *
 * The panel positions against the floating bar, its nearest positioned
 * ancestor; `-inset-x-px` reaches over the bar's 1px border, so the two cards
 * are exactly the same width. Nothing between the two may be
 * `relative`.
 */
export default function ServicesPanel({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Closed on navigation, adjusted during render: derived state, as in the
  // rest of this codebase (an effect would render one frame still open).
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !buttonRef.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="Services menu"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-14 items-center rounded-control pl-1 pr-3 text-brand-ink"
      >
        <ChevronDown
          size={18}
          aria-hidden="true"
          className={`transition-transform duration-150 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
        />
      </button>
      <div
        ref={panelRef}
        id={panelId}
        onClick={(e) => {
          if ((e.target as Element).closest("a")) setOpen(false);
        }}
        className={`absolute -inset-x-px top-full mt-2 max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-panel border border-brand-line bg-brand-white text-brand-ink shadow-float transition-[opacity,translate] duration-150 motion-reduce:transition-none ${
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0"
        }`}
      >
        {children}
      </div>
    </>
  );
}
