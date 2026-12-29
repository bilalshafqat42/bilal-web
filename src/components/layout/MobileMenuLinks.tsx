import { ChevronDown } from "lucide-react";
import NavLink from "@/components/layout/NavLink";
import WhatsAppLink from "@/components/ui/WhatsAppLink";
import { allServicesLink, primaryLinks, serviceGroups } from "@/data/navigation";

/**
 * The rows of the phone and tablet menu, rendered on the server and handed to
 * `MobileMenu`.
 *
 * The five groups are `<details>` sharing one `name`, which makes them an
 * exclusive accordion in the browser itself: opening one closes the other,
 * with no script, and every service link is in the HTML. Then See all
 * services, Work, About and WhatsApp as plain rows.
 *
 * WhatsApp goes through `WhatsAppLink`, like every WhatsApp link on the site,
 * so it carries the page it was pressed on and fires `whatsapp_click`.
 */
const ROW = "flex min-h-14 items-center font-display text-2xl tracking-[-0.03em]";

export default function MobileMenuLinks() {
  // Services is a section link, so it is not repeated as a row: "See all
  // services" is the hub, and the groups are what sits under it.
  const rows = primaryLinks.filter((l) => l.href !== allServicesLink.href);
  return (
    <nav aria-label="Main" className="px-5 py-2">
      <ul className="divide-y divide-brand-line">
        {serviceGroups.map((group) => (
          <li key={group.title}>
            <details name="mobile-services" className="group">
              <summary className={`${ROW} cursor-pointer list-none justify-between marker:hidden [&::-webkit-details-marker]:hidden`}>
                {group.title}
                <ChevronDown
                  size={20}
                  aria-hidden="true"
                  className="transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
                />
              </summary>
              <ul className="pb-2">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <NavLink href={link.href} className="flex min-h-14 items-center text-base">
                      {link.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
        <li>
          <NavLink href={allServicesLink.href} className={ROW}>
            {allServicesLink.label}
          </NavLink>
        </li>
        {rows.map((link) => (
          <li key={link.href}>
            <NavLink href={link.href} match={link.match} className={ROW}>
              {link.label}
            </NavLink>
          </li>
        ))}
        <li>
          <WhatsAppLink context="mobile-menu" className={ROW}>
            WhatsApp
          </WhatsAppLink>
        </li>
      </ul>
    </nav>
  );
}
