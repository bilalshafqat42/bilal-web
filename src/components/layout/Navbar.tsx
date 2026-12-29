import Logo from "@/components/ui/Logo";
import BookButton from "@/components/ui/BookButton";
import NavLink from "@/components/layout/NavLink";
import ServicesPanel from "@/components/layout/ServicesPanel";
import ServicesPanelLinks from "@/components/layout/ServicesPanelLinks";
import MobileMenu from "@/components/layout/MobileMenu";
import MobileMenuLinks from "@/components/layout/MobileMenuLinks";
import { primaryLinks } from "@/data/navigation";

/**
 * The site header, rebuilt 2026-12-29 as a floating white bar. Added once, in
 * the root layout, so every page has the same one.
 *
 * A server component. Only the parts that open, close or read the current
 * path are client components: `NavLink`, `ServicesPanel`, `MobileMenu`.
 *
 * **Layout.** The `<header>` is an ordinary white block in the page flow, as
 * tall as the bar plus its gap (88px on desktop, 80px below it). It reserves
 * the space, so nothing on the page moves while it loads, and scrolls away
 * with the page. The bar inside it is `fixed`, so it stays floating at the
 * top. Every page opens on white except /appointment, where the old header
 * was a white bar too.
 *
 * Desktop (1200px and up): logo left, Services / Work / About in the exact
 * centre (a three-column grid with equal outer columns), booking button
 * right. Below 1200px: logo and the Menu button, plus the booking button from
 * 768px. Below 768px the booking button moves to `MobileBookBar`.
 */
export default function Navbar() {
  return (
    <header className="on-light site-header bg-brand-white">
      <div className="navbar-bar fixed z-50 grid h-18 grid-cols-[1fr_auto_1fr] items-center rounded-panel border border-brand-line bg-brand-white pl-4 pr-2 text-brand-ink shadow-float">
        <div className="justify-self-start">
          <Logo height={36} deskHeight={40} />
        </div>

        <nav aria-label="Main" className="hidden items-center gap-2 desk:flex">
          {primaryLinks.map((link) => {
            // Services and its arrow read as one item: one hover and one grey
            // "open" background across both, and the arrow keeps the same
            // 12px trailing space as Work and About, so all three sit evenly.
            const services = link.href === "/services";
            return (
              <div
                key={link.href}
                className={
                  services
                    ? "flex items-center rounded-control transition-colors hover:bg-brand-light-grey has-[[aria-expanded=true]]:bg-brand-light-grey"
                    : "flex items-center"
                }
              >
                <NavLink
                  href={link.href}
                  match={link.match}
                  dot
                  className={`inline-flex h-14 items-center rounded-control font-display text-lg transition-colors ${
                    services ? "pl-3 pr-1" : "px-3 hover:bg-brand-light-grey"
                  }`}
                >
                  {link.label}
                </NavLink>
                {services ? (
                  <ServicesPanel>
                    <ServicesPanelLinks />
                  </ServicesPanel>
                ) : null}
              </div>
            );
          })}
        </nav>

        <div className="col-start-3 flex items-center justify-self-end gap-2">
          <div className="hidden md:block">
            {/* "link" is the cta_style the old header button sent (it had no
                data-cta), so the header's GA4 numbers carry on unbroken. */}
            <BookButton data-cta="link" />
          </div>
          <MobileMenu>
            <MobileMenuLinks />
          </MobileMenu>
        </div>
      </div>
    </header>
  );
}
