import Link from "next/link";
import { panelFooterLinks, serviceGroups } from "@/data/navigation";

/**
 * What the desktop Services panel shows: five equal columns, then one row of
 * useful pages under a line. Server-rendered and handed to `ServicesPanel`,
 * so every link is in the HTML whether the panel is open or not.
 *
 * Column titles are `<p>`, not headings: the menu repeats on every page and
 * must not add to any page's heading outline.
 */
export default function ServicesPanelLinks() {
  return (
    <div className="p-6">
      <div className="grid grid-cols-5 gap-6">
        {serviceGroups.map((group) => (
          <div key={group.title}>
            <p className="font-display text-2xl tracking-[-0.03em]">{group.title}</p>
            <ul className="mt-3">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="-mx-3 flex min-h-14 items-center rounded-control px-3 text-base transition-colors hover:bg-brand-light-grey"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-6 border-t border-brand-line pt-2">
        {panelFooterLinks.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="-mx-3 flex min-h-14 items-center rounded-control px-3 font-display text-lg transition-colors hover:bg-brand-light-grey"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
