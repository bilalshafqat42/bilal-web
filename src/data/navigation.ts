/**
 * Every menu and footer link on the site, in one place (2026-12-29).
 *
 * The header (`Navbar`, `ServicesPanel`, `MobileMenu`) and the footer read
 * from here, and nothing else types a link list. Before this, the header and
 * the footer each built their own from `serviceMenuColumns`, and the footer
 * typed its Work and Company lists inline.
 *
 * **Plain data only.** Client components import this file, so it must never
 * import page copy (`pillars`, `serviceCategories`, `serviceDepth`).
 *
 * **The 19 service slugs are also the definition of "in the Services menu"**
 * (`isInServiceMenu`), which decides the cards on /services, the "Other
 * services" list on each service page and the options in the booking form.
 * That reading is a set, not an order, so regrouping here moves nothing on
 * those pages. Adding or removing a service here does.
 */

export type NavItem = { label: string; href: string };
export type NavGroup = { title: string; links: NavItem[] };

/** How a top link decides it is the current page: `exact` on its own URL
 *  only, `section` on its URL and everything under it. */
export type MatchMode = "exact" | "section";

/** The three links in the middle of the bar. */
export const primaryLinks: (NavItem & { match: MatchMode })[] = [
  { label: "Services", href: "/services", match: "section" },
  { label: "Work", href: "/portfolio", match: "section" },
  { label: "About", href: "/about", match: "exact" },
];

/** The Services menu: five groups, the same on desktop and phone. */
export const serviceGroups: NavGroup[] = [
  {
    title: "Paid ads",
    links: [
      { label: "Paid Marketing", href: "/services/paid-marketing" },
      { label: "Google Ads", href: "/services/google-ads" },
      { label: "Facebook & Meta Ads", href: "/services/facebook-ads" },
      { label: "LinkedIn Marketing", href: "/services/linkedin-marketing" },
    ],
  },
  {
    title: "Marketing",
    links: [
      { label: "Digital Marketing & Outreach", href: "/services/digital-marketing" },
      { label: "SEO & AI Search", href: "/services/seo" },
      { label: "Social Media Marketing", href: "/services/social-media-marketing" },
      { label: "Email Marketing", href: "/services/email-marketing" },
      { label: "WhatsApp Marketing", href: "/services/whatsapp-marketing" },
    ],
  },
  {
    title: "Design",
    links: [
      { label: "UI/UX Design", href: "/services/ui-ux-design" },
      { label: "Web Design", href: "/services/web-design" },
      { label: "Graphic Design & Branding", href: "/services/graphic-design-branding" },
      { label: "Video & Conversion", href: "/services/video-conversion" },
    ],
  },
  {
    title: "Development",
    links: [
      { label: "Website & App Development", href: "/services/website-app-development" },
      { label: "Custom Web Development", href: "/services/custom-web-development" },
      { label: "CMS Development", href: "/services/cms-development" },
      { label: "Mobile App Development", href: "/services/mobile-app-development" },
    ],
  },
  {
    title: "CRM & automation",
    links: [
      { label: "CRM & MarTech Integration", href: "/services/crm-marketing-automation" },
      { label: "Marketing Automation & AI", href: "/services/marketing-automation" },
    ],
  },
];

/** The row under the five groups in the desktop panel. "See all services"
 *  also opens the plain rows of the phone menu. */
export const allServicesLink: NavItem = { label: "See all services", href: "/services" };
export const panelFooterLinks: NavItem[] = [
  allServicesLink,
  { label: "Real estate marketing", href: "/real-estate-marketing" },
  { label: "Free website health check", href: "/free-website-health-check" },
];

/** The 19 service slugs in the menu. See the note at the top. */
export const serviceMenuSlugs: ReadonlySet<string> = new Set(
  serviceGroups.flatMap((g) => g.links.map((l) => l.href.replace("/services/", ""))),
);

/**
 * The 14 specialist pages. Not in the menu (one entry per buying decision,
 * not per tool), so the footer is their sitewide link; each is also linked
 * from the service page above it.
 */
export const specialistLinks: NavItem[] = [
  { label: "Figma", href: "/services/figma-design" },
  { label: "WordPress", href: "/services/wordpress-development" },
  { label: "Wix", href: "/services/wix-development" },
  { label: "Squarespace", href: "/services/squarespace-development" },
  { label: "Strapi", href: "/services/strapi-development" },
  { label: "React Native", href: "/services/react-native-development" },
  { label: "iOS", href: "/services/ios-app-development" },
  { label: "Android", href: "/services/android-app-development" },
  { label: "Back end", href: "/services/app-backend-development" },
  { label: "CRM Integration", href: "/services/crm-integration" },
  { label: "Zoho", href: "/services/zoho-crm-integration" },
  { label: "HubSpot", href: "/services/hubspot-integration" },
  { label: "Salesforce", href: "/services/salesforce-integration" },
  { label: "Custom CRM", href: "/services/custom-crm-development" },
];

/** Footer columns that are not services. */
export const footerWorkLinks: NavItem[] = [
  { label: "Homemaid", href: "/portfolio/homemaid" },
  { label: "AKS Chemicals", href: "/portfolio/aks-chemicals" },
  { label: "Texdale", href: "/portfolio/texdale" },
  { label: "NextGen HR", href: "/portfolio/nextgen-hr" },
  { label: "Real estate marketing", href: "/real-estate-marketing" },
  { label: "All work", href: "/portfolio" },
];

export const footerCompanyLinks: NavItem[] = [
  { label: "About", href: "/about" },
  { label: "Process", href: "/process" },
  { label: "Pricing", href: "/pricing" },
  { label: "Writing", href: "/blog" },
  { label: "FAQ", href: "/faq" },
  { label: "Free website health check", href: "/free-website-health-check" },
  { label: "Contact", href: "/contact" },
];

export const privacyLink: NavItem = { label: "Privacy Policy", href: "/privacy" };

/** The footer's two service columns, from the five groups, in menu order. */
const groupLinks = (...titles: string[]) =>
  titles.flatMap((t) => serviceGroups.find((g) => g.title === t)?.links ?? []);
export const footerMarketingLinks = groupLinks("Paid ads", "Marketing");
export const footerBuildLinks = groupLinks("Design", "Development", "CRM & automation");
