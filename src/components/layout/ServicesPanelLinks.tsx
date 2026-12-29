import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { panelFooterLinks, serviceGroups } from "@/data/navigation";

/**
 * What the desktop Services panel shows: five equal columns, then one row of
 * shortcuts under a line. Server-rendered and handed to `ServicesPanel`, so
 * every link is in the HTML whether the panel is open or not.
 *
 * Column titles are `<p>`, not headings: the menu repeats on every page and
 * must not add to any page's heading outline.
 *
 * Spacing: 16px side padding, so the text lines up with the logo in the bar
 * above. Rows are 44px (a mouse target; the phone menu keeps 56px), and each
 * title sits closer to its own links than the links sit to each other.
 * Shortcuts use the link style plus an arrow, so they don't read as a sixth
 * column title.
 */
const ROW =
  "-mx-2 flex min-h-11 items-center gap-1.5 rounded-control px-2 text-base transition-colors hover:bg-brand-light-grey";

export default function ServicesPanelLinks() {
  return (
    <div className="px-4 pb-3 pt-6">
      <div className="grid grid-cols-5 gap-6">
        {serviceGroups.map((group) => (
          <div key={group.title}>
            <p className="font-display text-2xl tracking-[-0.03em]">{group.title}</p>
            <ul className="mt-1">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={ROW}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-6 border-t border-brand-line pt-3">
        {panelFooterLinks.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className={ROW}>
              {link.label}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
