"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X, ChevronDown, ArrowRight, Search } from "lucide-react";
import { openSearchPanel } from "@/lib/searchPanel";
import ServiceRail from "@/components/layout/ServiceRail";
import { accentClasses, type MenuColumn } from "@/data/menu";

/**
 * Site header.
 *
 * The design's bar — logo, four links, studio location, CTA — with the services
 * mega-menu restored on top of it.
 *
 * The panel is driven by CSS transitions rather than the GSAP timeline it used
 * to have. The timeline was doing a clip-path unroll with staggered columns,
 * which looked good but pulled GSAP, ScrollTrigger and useGSAP into the header
 * on every page for one dropdown. A fade and a short lift reads almost the
 * same and costs nothing. The bar itself does now respond to scroll — it
 * collapses into a floating pill — but in CSS, driven by one boolean, not by a
 * scroll-linked timeline.
 *
 * The interaction details below are the parts worth keeping and are easy to
 * lose in a rewrite — each one exists because of a specific failure.
 *
 * **The menu arrives as props.** `Nav.tsx` is the server half: it builds the
 * Services menu from the service pages' own data and passes only the fields
 * rendered here. This file used to import `megaMenuGroups` itself, which, being
 * a client component, shipped every service page's copy and FAQs to every
 * visitor. Import nothing from `pillars.ts` or `serviceCategories.ts` here.
 */
/** `mega` names which panel a link opens rather than being a boolean, so the
 *  header can drive any number of panels off one piece of state — two
 *  booleans would mean two timers, two triggers and the possibility of both
 *  being open at once.
 *
 *  Only "services" remains. The Portfolio panel was removed from `links` on
 *  2026-09-17 when /portfolio became a grid of case studies, but its component
 *  and its mobile `<details>` twin were left behind — ~160 lines behind a
 *  condition that could never be true, still compiled into the client bundle
 *  and rendering nowhere. Deleted 2026-09-24 (roadmap 213.13). */
type MegaId = "services";

/**
 * Trimmed on 2026-09-17 from seven items to four.
 *
 * "Portfolio" became "Work" and lost its mega menu: /portfolio is now a grid of
 * case studies (item 198), so the label names what is behind it and the link
 * goes straight there rather than opening a panel of disciplines first.
 *
 * Pricing, FAQ and "Book a call" all came out of the bar. None of the pages
 * changed and all three are still linked from the footer on every route, so they
 * lose a nav slot rather than internal link equity. "Book a call" was also a
 * duplicate: the gold button beside it points at the same /appointment page.
 */
const links: { label: string; href: string; mega?: MegaId }[] = [
  // Reordered 2026-10-24 at Bilal's request, with Home and Contact added: a
  // visitor reads the bar left to right as "who, what, proof, how, reading,
  // reach me", and the gold button stays the one call to action at the end.
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Services", href: "/services", mega: "services" },
  { label: "Work", href: "/portfolio" },
  { label: "Process", href: "/process" },
  // Added back on 2026-09-30, at Bilal's request. The trim above was made when
  // there was no blog to link to; there are now 52 articles carrying the
  // traffic the rest of the site does not (roadmap 281), and reaching them only
  // from the footer made the largest section of the site the least visible.
  { label: "Blog", href: "/blog" },
  { label: "Contact", href: "/contact" },
];

/**
 * Where the visitor is, against one bar link.
 *
 * `"page"` on the exact URL, as WAI-ARIA asks. `"true"` inside a section (a
 * service page under Services, a case study under Work), so the bar still
 * shows where you are without telling a screen reader that the hub link is
 * the page you are on. Home only ever matches exactly, or it would match
 * everything.
 */
function currentFor(href: string, pathname: string): "page" | "true" | undefined {
  if (pathname === href) return "page";
  if (href !== "/" && pathname.startsWith(href + "/")) return "true";
  return undefined;
}

/** One style for every bar link, so the current page reads the same whether it
 *  is a plain link or the Services hub. The current link takes the full ink
 *  colour and a gold rule underneath; colour alone would fail WCAG 1.4.1. */
function barLinkClass(light: boolean, current: boolean): string {
  const tone = current
    ? light
      ? "text-[#14140f]"
      : "text-ink"
    : light
      ? "text-[#54545c] hover:text-[#14140f]"
      : "text-muted hover:text-ink";
  return `whitespace-nowrap text-[0.75rem] uppercase tracking-[0.06em] transition-colors ${tone} ${
    current ? "underline decoration-gold decoration-2 underline-offset-[7px]" : ""
  }`;
}

/** The panel shell both mega menus render inside. Extracted when the second
 *  menu was added: the visibility rules below are the parts that took real
 *  debugging, and having two copies of them would guarantee they drift. */
function MegaPanel({
  id,
  label,
  megaOpen,
  onEnter,
  onLeave,
  children,
}: {
  id: MegaId;
  label: string;
  megaOpen: MegaId | null;
  onEnter: () => void;
  onLeave: () => void;
  children: React.ReactNode;
}) {
  const isOpen = megaOpen === id;
  return (
    <div
      id={`mega-${id}`}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      className={`mega-panel absolute inset-x-0 top-full hidden transition-[opacity,transform] duration-200 lg:block ${
        isOpen
          ? "visible translate-y-0 opacity-100"
          : "invisible -translate-y-2 opacity-0 pointer-events-none"
      }`}
    >
      {/* `mega-panel-inner` spans the viewport in both states. It used to take
          the floating pill's width and radius, which crushed four columns into
          1180px and turned the menu into a card hanging over the page rather
          than a surface coming out of the bar. `glass-nav` is dropped here:
          the pill stays translucent because it is six words over a background,
          but the panel is a surface you read and is opaque. */}
      <div
        role="group"
        aria-label={label}
        className="mega-panel-inner border-t border-border shadow-2xl shadow-black/40"
      >
        <div className="px-10 py-10">{children}</div>
      </div>
    </div>
  );
}

/** Contents of the Services panel. */
function ServicesMenu({ menu, onNavigate }: { menu: MenuColumn[]; onNavigate: () => void }) {
  /** Which service the preview rail is showing. `null` is the default panel.
   *
   *  Set on hover **and** on focus, so the rail works for somebody tabbing
   *  through the menu rather than only for a mouse. */
  const [preview, setPreview] = useState<string | null>(null);
  const previewService = preview
    ? menu.flatMap((column) => column.services).find((svc) => svc.slug === preview)
    : undefined;

  return (
    <>
      {/* Numbered columns of real pages, replacing fifteen flat groups of
          repeated tags.
          -------------------------------------------------------------------
          The old menu rendered 49 sub-items carrying 31 unique labels: "Lead
          Generation" four times, "Demand Generation" three, ten more twice
          each. None led anywhere of their own, they were anchors into a
          section of the parent, so two columns side by side showed the same
          phrases and the repetition taught a reader nothing.

          All fifteen service pages are live and each has its own keyword and
          its own content. Those are what belongs here. Grouping and order come
          from `serviceMenuColumns`, which is organised around what somebody is
          looking for rather than around how the work is delivered.

          The numbering is not decoration. It says "this is a finite set you can
          read all of", which is the thing a long menu most needs to say. */}
      {/* The rail is an extra column, and only above `xl`. Below that the
          service columns already use the full width, and squeezing a preview
          panel in would cost the menu more than it adds. There is no hover on a
          phone at all, so the mobile menu does not render it. */}
      {/* Three columns since 2026-10-24 (Marketing, Design, Development, the
          order the homepage uses); see `serviceMenuColumns`. */}
      <div className="grid grid-cols-3 gap-x-10 xl:grid-cols-[repeat(3,minmax(0,1fr))_1.08fr]">
        {menu.map((column, i) => (
          <div
            key={column.title}
            className={i > 0 ? "border-l border-border pl-10" : ""}
          >
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-[0.7rem] text-gold">
                {String(i + 1).padStart(2, "0")}
              </span>
              {/* `t-h6`, not a Tailwind text size. The bare `h3` rule in
                  globals.css sits outside any cascade layer, and unlayered CSS
                  beats anything in `@layer utilities` regardless of
                  specificity, so `text-[0.95rem]` on an `<h3>` renders at
                  `--t-h3` and the column titles came out at display size and
                  wrapped to two lines. That is why every heading on this site
                  carries a `t-*` class rather than a Tailwind size. */}
              <h3 className="t-h6 text-ink">{column.title}</h3>
            </div>
            {/* One list per column, no `grid-flow-col`. The previous version
                gave Marketing `span: 2` and flowed eight items down two tracks
                to keep paid and earned apart. The grouping was right and
                invisible: a reader cannot tell a deliberate split from an
                arbitrary wrap. The two halves are now two named columns, which
                says the same thing out loud. */}
            <ul className="mt-5 space-y-3">
              {column.services.map((svc) => {
                const { slug } = svc;
                const accent = accentClasses[svc.accent];
                return (
                  <li key={slug} className={svc.subLabel ? "pt-2" : undefined}>
                    {svc.subLabel ? (
                      <span className="mb-2.5 block font-mono text-[0.72rem] uppercase tracking-[0.16em] text-muted">
                        {svc.subLabel}
                      </span>
                    ) : null}
                    <Link
                      href={`/services/${slug}`}
                      onClick={() => onNavigate()}
                      onMouseEnter={() => setPreview(slug)}
                      onFocus={() => setPreview(slug)}
                      className="group/item flex items-start gap-2.5 text-sm text-muted transition-colors hover:text-ink"
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-[0.45rem] h-1.5 w-1.5 shrink-0 rounded-full ${accent.dot} opacity-70 transition-opacity group-hover/item:opacity-100`}
                      />
                      {svc.title}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        {/* `aria-hidden`, and every link inside it is `tabIndex={-1}`. The rail
            shows what the service page already says and its one link goes where
            the service link beside it goes, so to a screen reader it is fifteen
            duplicate destinations and a paragraph read twice. `aria-live` would
            be worse: announcing the panel on every hover turns a menu into a
            stream of interruptions. Nothing here is unreachable — it is the
            visual half of a link that is already in the tab order. */}
        <div
          aria-hidden="true"
          className="hidden xl:block border-l border-border pl-10"
        >
          {/* `min-h` is load-bearing, not spacing. Without it the panel was 544px
              closed and 640px on the tallest service, so the whole menu grew
              under the cursor as you moved down a column — a jolt on every
              hover. 32rem clears the tallest of the fifteen (Website & App
              Development) with the card reserving the room
              up front, so nothing reflows. */}
          <div className="flex min-h-[32rem] r-card surface-2 p-6">
            <ServiceRail service={previewService} />
          </div>
        </div>
      </div>

      <div className="mt-8 border-t border-border pt-6">
        <Link
          href="/services"
          onClick={() => onNavigate()}
          className="tap-target inline-flex items-center gap-1.5 text-sm font-semibold text-gold transition-opacity hover:opacity-80"
        >
          View all services <ArrowRight size={15} />
        </Link>
      </div>
    </>
  );
}

export default function NavBar({ menu }: { menu: MenuColumn[] }) {
  // One instance now lives in the root layout for the whole visit, so anything
  // that used to be re-derived by remounting has to watch the path instead.
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  /** True once the page has scrolled far enough for the bar to collapse into a
   *  floating pill. */
  const [scrolled, setScrolled] = useState(false);
  const [megaOpen, setMegaOpen] = useState<MegaId | null>(null);

  /** The bar is light while it sits over a light band, and dark the moment it
   *  lifts into its floating pill.
   *
   *  Every page opens on white as of 2026-10-01, so this is simply "not
   *  scrolled". It used to be `pathname === "/"`, because the homepage was the
   *  only white opener, and the comment here said to replace it with something
   *  better rather than add a second pathname if that ever changed. It changed
   *  for fifteen templates at once, so the pathname check is gone entirely.
   *
   *  `pathname` is still read below for the active-link state, so nothing else
   *  moves. */
  const light = !scrolled;

  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** The mobile drawer is a modal dialog: focus moves into it on open, Tab
   *  stays inside it, and closing it by Escape or the close button hands focus
   *  back to the menu button. A link inside it navigates instead, and the
   *  route change moves focus, so that path does not restore. */
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const closeDrawer = () => {
    setOpen(false);
    menuButtonRef.current?.focus();
  };
  /** The disclosure buttons, so Escape can hand focus back to the one that
   *  owns the open panel. */
  const triggerRefs = useRef<Partial<Record<MegaId, HTMLButtonElement | null>>>({});
  // The panel state as it was before the current pointer press. Hover opens
  // the panel before `click` lands, so a plain toggle in the click handler
  // would undo it and a mouse user could never open the panel by pressing.
  // Keyboard presses (Enter, Space) have no pointerdown and toggle directly.
  const openBeforePress = useRef(false);

  // Hover intent. Closing on a 250ms delay rather than immediately, so moving
  // the pointer from the trigger down into the panel does not dismiss it in the
  // gap between the two.
  const openMega = (id: MegaId) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setMegaOpen(id);
  };
  const closeMega = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMegaOpen(null), 250);
  };

  // Collapse the bar into a floating pill on scroll, expand it back at the top.
  //
  // The trigger is 70% of the way down the page's first section, not a fixed
  // pixel value, so the change happens as the hero leaves rather than a few
  // pixels into the scroll. Measured rather than assumed, because the hero is a
  // different height on every template and different again on a phone.
  //
  // Clamped at both ends: a page whose first section is very short would
  // otherwise trigger almost immediately, and a full-height hero would keep the
  // bar expanded for most of a screen.
  //
  // Two thresholds, not one. Collapsing at the trigger and expanding again at
  // 60% of it leaves a gap; with a single threshold, a trackpad resting exactly
  // on it flips the header back and forth on every stray pixel.
  //
  // `passive: true` tells the browser the handler will never call
  // preventDefault, so scrolling is not blocked waiting on it. State is only set
  // when the boolean actually changes, so this does not re-render on every
  // scroll event.
  useEffect(() => {
    const trigger = { current: 200 };

    const measure = () => {
      const first = document.querySelector("main section");
      const h = first instanceof HTMLElement ? first.offsetHeight : 0;
      trigger.current = Math.min(Math.max(h * 0.7, 120), 620);
    };

    const onScroll = () => {
      const y = window.scrollY;
      setScrolled((prev) => (prev ? y > trigger.current * 0.6 : y > trigger.current));
    };

    measure();
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
    };
    // Re-measured on every route change, which this did not have to do while
    // the header was imported into each page and therefore remounted with it
    // (roadmap 213.17). Now that one instance lives in the root layout for the
    // whole visit, a mount-only measurement would keep the first page's hero
    // height forever and collapse the pill at the wrong point on every page
    // after it. The hero is a different height on every template.
  }, [pathname]);

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  // Close both menus on navigation.
  //
  // Every link inside them already calls this on click, so in normal use it
  // changes nothing. It matters for the routes that do not go through a link —
  // browser back and forward — which used to be covered for free by the header
  // remounting per page (roadmap 213.17). With one instance for the whole
  // visit, an open drawer would otherwise survive a back button press and sit
  // over the previous page.
  //
  // Adjusted during render rather than in an effect. This is derived state, and
  // React documents this pattern for it; an effect would trip
  // `react-hooks/set-state-in-effect` and render one frame with the menu still
  // open before correcting itself. Same shape as the query/highlight reset in
  // `SpotlightSearch`.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
    setMegaOpen(null);
  }

  useEffect(() => {
    if (!megaOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const trigger = triggerRefs.current[megaOpen];
      setMegaOpen(null);
      trigger?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [megaOpen]);

  // Mobile drawer: Escape closes it, and the scroll lock stops the page moving
  // underneath on iOS. Both are undone on unmount, so a route change with the
  // drawer open cannot leave the page unscrollable.
  useEffect(() => {
    if (!open) return;
    closeButtonRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (e.key !== "Tab" || !drawerRef.current) return;
      const focusable = [
        ...drawerRef.current.querySelectorAll<HTMLElement>("a[href], button, summary, input, [tabindex]:not([tabindex='-1'])"),
      ].filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      } else if (!drawerRef.current.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    // The drawer is `lg:hidden`. Widening past lg (a tablet turned sideways)
    // hid it while `open` stayed true, and the page could not scroll. Close it.
    const wide = window.matchMedia("(min-width: 1024px)");
    const onWide = (e: MediaQueryListEvent) => {
      if (e.matches) setOpen(false);
    };
    wide.addEventListener("change", onWide);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  return (
    // The header keeps a constant height in both states. The pill is inset
    // *within* that height rather than adding margin to it, so nothing below
    // ever moves — a sticky header that changes height shifts the whole page.
    <header
      className={`header-enter nav-header sticky top-0 z-50 h-[68px] lg:h-[84px] ${
        scrolled ? "is-floating" : ""
      } ${light ? "is-light" : ""}`}
    >
      <div className="nav-shell mx-auto flex w-full items-center justify-between px-6 lg:px-10">
        <Link href="/" className="shrink-0" aria-label="Bilal Shafqat, home">
          {/* Logo (updated 2026-12-29): the "B." tile plus "Bilal Shafqat.".
              bilal-shafqat-logo-dark.svg (dark tile, dark name) sits on the
              white bar; bilal-shafqat-logo-light.svg (white tile, white name)
              on the dark floating pill. */}
          <Image
            key={light ? "dark" : "light"}
            src={light ? "/logo/bilal-shafqat-logo-dark.svg" : "/logo/bilal-shafqat-logo-light.svg"}
            alt="Bilal Shafqat"
            width={550}
            height={112}
            // Eager, not preloaded (was the deprecated `priority`). A preload
            // link for the logo on every page competed with each page's real
            // LCP image for the first bytes (audit batch 2, 2026-10-24).
            loading="eager"
            className="h-8 w-auto lg:h-9"
          />
        </Link>

        {/* Tighter gaps between 1024 and 1280, full spacing above it. Adding
            Portfolio as a seventh item overfilled the bar at exactly `lg`: the
            logo and the nav met with zero gap and the CTA wrapped to two lines.
            Measured, not eyeballed — the button was 64px tall instead of 44. */}
        <nav aria-label="Primary" className="hidden lg:flex lg:items-center lg:gap-4 xl:gap-8">
          {links.map((link) =>
            link.mega ? (
              <div
                key={link.href}
                onMouseEnter={() => openMega(link.mega!)}
                onMouseLeave={closeMega}
                // Tabbing out of the panel (or back above the trigger) closes
                // it, as a disclosure should. `relatedTarget` is null when
                // focus leaves the window, which is not a reason to close.
                onBlur={(e) => {
                  const next = e.relatedTarget as Node | null;
                  if (next && !e.currentTarget.contains(next)) setMegaOpen(null);
                }}
              >
                <div className="flex items-center gap-1">
                  {/* A plain link to the hub. It no longer opens the panel on
                      focus: that put all fifteen service links in the path of
                      anyone tabbing along the bar (audit 2026-10-19). The
                      button beside it is the disclosure. */}
                  <Link
                    href={link.href}
                    aria-current={currentFor(link.href, pathname)}
                    className={barLinkClass(light, Boolean(currentFor(link.href, pathname)))}
                  >
                    {link.label}
                  </Link>
                  {/* The disclosure button (WAI-ARIA disclosure pattern): Enter
                      or Space toggles the panel, `aria-expanded` reports it,
                      Tab walks into the open panel or straight past a closed
                      one, Escape closes it and returns focus here. A separate
                      control, so the label still navigates to the hub. */}
                  <button
                    type="button"
                    ref={(el) => {
                      triggerRefs.current[link.mega!] = el;
                    }}
                    onPointerDown={() => {
                      openBeforePress.current = megaOpen === link.mega;
                    }}
                    onClick={(e) => {
                      // `detail` is 0 for a click made by the keyboard: no
                      // pointer press came first, so read the live state.
                      const wasOpen = e.detail === 0 ? megaOpen === link.mega : openBeforePress.current;
                      if (closeTimer.current) clearTimeout(closeTimer.current);
                      setMegaOpen(wasOpen ? null : link.mega!);
                    }}
                    aria-expanded={megaOpen === link.mega}
                    aria-controls={`mega-${link.mega}`}
                    aria-label={`${link.label} menu`}
                    className={`-m-0.5 p-1.5 transition-colors ${
                      light ? "text-[#54545c] hover:text-[#14140f]" : "text-muted hover:text-ink"
                    }`}
                  >
                    <ChevronDown
                      size={14}
                      className={`transition-transform duration-200 ${megaOpen === link.mega ? "rotate-180" : ""}`}
                    />
                  </button>
                </div>

                {/* The panel lives inside its own trigger, which is what keeps
                    the tab order sane. Rendered as siblings after the whole bar
                    — where they were when there was only one — a keyboard user
                    tabbing off the Portfolio trigger reached the Services link
                    next, whose focus handler closed the Portfolio panel before
                    its links were ever reachable. Verified by counting Tab
                    stops, not by reading the markup.

                    The wrapper is deliberately not `relative`: the panel is
                    full-bleed and positions against the sticky header, so a
                    positioned ancestor here would shrink it to the width of the
                    trigger. */}
                <MegaPanel
                  id={link.mega}
                  label={`${link.label} menu`}
                  megaOpen={megaOpen}
                  onEnter={() => openMega(link.mega!)}
                  onLeave={closeMega}
                >
                  <ServicesMenu menu={menu} onNavigate={() => setMegaOpen(null)} />
                </MegaPanel>
              </div>
            ) : (
              <Link
                key={link.href}
                href={link.href}
                aria-current={currentFor(link.href, pathname)}
                className={barLinkClass(light, Boolean(currentFor(link.href, pathname)))}
              >
                {link.label}
              </Link>
            )
          )}
        </nav>

        <div className="flex items-center gap-5">
          {/* No search control in the bar.
           *
           * Taken out in item 202 for an overfull row, put back in 213.24
           * because Cmd+K was the only desktop route in, and taken out again
           * here at Bilal's instruction after seeing it on the light bar. His
           * call, recorded rather than re-argued.
           *
           * The consequence stands: on desktop the panel is reachable only by
           * Cmd+K, which is undiscoverable to a non-developer. The mobile
           * drawer keeps its visible "Search this site" entry, so phones are
           * unaffected. */}

          <Link
            href="/appointment"
            // `whitespace-nowrap` so the label can never wrap: a two-line
            // primary button is how an overfull bar shows itself first.
            className="btn-primary hidden whitespace-nowrap rounded-full px-5 py-3 text-sm font-semibold lg:inline-flex xl:px-6"
          >
            Book a free consultation
          </Link>

          <button
            type="button"
            ref={menuButtonRef}
            onClick={() => setOpen(true)}
            // "Menu", not "Open menu": `aria-expanded` already announces the
            // state, and a label that names the action read "Open menu,
            // expanded" while the drawer was open (design audit, 2026-10-27).
            aria-label="Menu"
            aria-expanded={open}
            // 44px square, the minimum comfortable tap target; it was 32px. The
            // -mr-2.5 keeps the icon's right edge where it was.
            className={`-mr-2.5 inline-flex h-11 w-11 items-center justify-center lg:hidden ${light ? "text-[#14140f]" : "text-ink"}`}
          >
            <Menu size={24} />
          </button>
        </div>
      </div>

      {/* Mega-menu panels. Always in the DOM so they can animate both ways, but
          `invisible` while closed — that keeps their links out of the tab order,
          which `opacity-0` alone would not do. Verified by pressing Tab rather
          than by inspecting styles: 0 stops land inside them while closed.

          Only `opacity` and `transform` are transitioned, deliberately.
          `transition-all` also animates `visibility`, and that left the panel
          mid-transition on the Tab press immediately after focusing the
          trigger — so a keyboard user opened the panel and then tabbed straight
          past it into the page, reaching its links about ten stops later. */}
      {open ? (
        <div
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          className="fixed inset-0 z-50 overflow-y-auto bg-bg lg:hidden"
        >
          <div className="sticky top-0 flex h-[68px] items-center justify-between border-b border-border bg-bg px-6">
            <Image
              src="/logo/bilal-shafqat-logo-light.svg"
              alt="Bilal Shafqat"
              width={550}
              height={112}
              className="h-8 w-auto"
            />
            <button
              type="button"
              ref={closeButtonRef}
              onClick={closeDrawer}
              aria-label="Close menu"
              className="-mr-2.5 inline-flex h-11 w-11 items-center justify-center text-ink"
            >
              <X size={24} />
            </button>
          </div>

          <nav aria-label="Primary" className="flex flex-col px-6 py-4">
            {links.map((link) =>
              link.mega === "services" ? (
                <details key={link.href} className="group border-b border-border">
                  <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-lg font-semibold text-ink marker:hidden">
                    <span
                      className={
                        currentFor(link.href, pathname)
                          ? "underline decoration-gold decoration-2 underline-offset-[6px]"
                          : undefined
                      }
                    >
                      {link.label}
                    </span>
                    <ChevronDown size={18} className="transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="pb-3">
                    <Link
                      href="/services"
                      onClick={() => setOpen(false)}
                      aria-current={pathname === "/services" ? "page" : undefined}
                      className="block py-2 text-sm font-semibold text-gold"
                    >
                      All services
                    </Link>
                    {/* Same three columns as the desktop panel, stacked. It was
                        fifteen collapsible groups, each hiding three to five
                        repeated labels behind a tap: forty-nine taps to see a
                        menu of fifteen pages. Now four headings and fifteen
                        links, all visible. */}
                    {menu.map((column, i) => (
                      <div key={column.title} className={i > 0 ? "mt-5" : "mt-2"}>
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-[0.72rem] text-gold">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                            {column.title}
                          </span>
                        </div>
                        {column.services.map((svc) => {
                          return (
                            <div key={svc.slug}>
                              {svc.subLabel ? (
                                <span className="mt-2 block pl-1 font-mono text-[0.72rem] uppercase tracking-[0.16em] text-muted">
                                  {svc.subLabel}
                                </span>
                              ) : null}
                              <Link
                                href={`/services/${svc.slug}`}
                                onClick={() => setOpen(false)}
                                aria-current={pathname === `/services/${svc.slug}` ? "page" : undefined}
                                className="flex items-center gap-2 py-1.5 pl-1 text-sm text-ink"
                              >
                                <span
                                  aria-hidden="true"
                                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${accentClasses[svc.accent].dot}`}
                                />
                                {svc.title}
                              </Link>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </details>
              ) : (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  aria-current={currentFor(link.href, pathname)}
                  className={`border-b border-border py-4 text-lg font-semibold ${
                    currentFor(link.href, pathname)
                      ? "text-ink underline decoration-gold decoration-2 underline-offset-[6px]"
                      : "text-ink"
                  }`}
                >
                  {link.label}
                </Link>
              )
            )}

            <Link
              href="/appointment"
              onClick={() => setOpen(false)}
              className="btn-primary mt-6 inline-flex justify-center rounded-full px-6 py-4 text-sm font-semibold"
            >
              Book a free consultation
            </Link>
            {/* The only visible route to search on a phone, now that the bar
                does not carry the icon. */}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                openSearchPanel();
              }}
              className="mt-5 inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-ink"
            >
              <Search size={16} />
              Search this site
            </button>
            <span className="mt-5 pb-10 text-sm text-muted">Dubai, UTC+4</span>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
