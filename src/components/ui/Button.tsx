import Link from "next/link";
import type { MouseEventHandler, ReactNode } from "react";

/**
 * The one button for the whole site (2026-12-29).
 *
 * The look lives only here. A page passes the words, where it goes, a variant
 * and a size, never a colour, corner or font size: if a new look is needed,
 * it becomes a variant in this file, so changing it here changes it
 * everywhere. `npm run button-check` fails on a call site that passes one.
 *
 *   <Button href="/portfolio" variant="light">See the work</Button>
 *   <Button href="/contact" variant="dark">Talk to me</Button>
 *   <Button type="submit" disabled={sending}>Send</Button>
 *
 * With `href` it is a link: `next/link` for a route on this site, a plain
 * `<a>` for anything else (`tel:`, `mailto:`, another site). Without `href`
 * it is a real `<button>`.
 *
 * Variants: `primary` yellow with ink text (booking and enquiries), `dark` ink with
 * white text, `light` light grey with ink text. Sizes: `md` 56px tall, `lg`
 * 64px. Flat colours, no gradients, 12px corners.
 */

type Variant = "primary" | "dark" | "light";
type Size = "md" | "lg";

type Common = {
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  /** Fill the width of the parent, e.g. the phone booking bar. */
  fullWidth?: boolean;
  /** Outside spacing only (margin classes such as `mt-9`). */
  className?: string;
  /** Read by `SiteEvents` and sent with `cta_click` as `cta_style`. */
  "data-cta"?: string;
  "aria-label"?: string;
};

type AsLink = Common & {
  href: string;
  target?: string;
  rel?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  type?: never;
  disabled?: never;
};

type AsButton = Common & {
  href?: undefined;
  type?: "button" | "submit" | "reset";
  onClick?: MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  target?: never;
  rel?: never;
};

export type ButtonProps = AsLink | AsButton;

const BASE =
  "inline-flex items-center justify-center gap-2 text-balance rounded-control px-8 py-3 text-center font-display text-lg " +
  "transition-colors duration-150 motion-reduce:transition-none " +
  "disabled:cursor-not-allowed disabled:opacity-60";

const VARIANT: Record<Variant, string> = {
  primary: "bg-brand-yellow text-brand-ink hover:bg-brand-yellow-hover",
  dark: "bg-brand-ink text-brand-white hover:bg-brand-soft-black",
  light: "bg-brand-light-grey text-brand-ink hover:bg-brand-line",
};

// Minimum heights, not fixed ones (2026-12-30): a long label such as "Book a
// free mobile app development consultation" wraps to two lines on a phone
// instead of running off the screen. One line is still exactly 56 or 64px.
const SIZE: Record<Size, string> = { md: "min-h-14", lg: "min-h-16" };

/** A route on this site goes through the client router; nothing else does. */
const isRoute = (href: string) => href.startsWith("/") && !href.startsWith("//");

export default function Button(props: ButtonProps) {
  const { children, variant = "primary", size = "md", fullWidth, className = "" } = props;
  const cls = `${BASE} ${VARIANT[variant]} ${SIZE[size]} ${fullWidth ? "w-full" : ""} ${className}`.trim();
  const data = { "data-cta": props["data-cta"], "aria-label": props["aria-label"] };

  // The `{" "}` after each button is deliberate (2026-12-30). Two buttons side
  // by side are adjacent inline elements, so without it their words run
  // together in the page text ("Book a free consultationSee the work") that
  // search engines read. The old CtaButton's arrow icon happened to separate
  // them. A trailing space after a button takes no room on screen: a flex
  // parent ignores it and a line end collapses it.
  if (props.href !== undefined) {
    const { href, target, rel, onClick } = props;
    return isRoute(href) ? (
      <>
        <Link href={href} className={cls} onClick={onClick} {...data}>
          {children}
        </Link>{" "}
      </>
    ) : (
      <>
        <a href={href} className={cls} target={target} rel={rel} onClick={onClick} {...data}>
          {children}
        </a>{" "}
      </>
    );
  }

  const { type = "button", onClick, disabled } = props;
  return (
    <>
      <button type={type} className={cls} onClick={onClick} disabled={disabled} {...data}>
        {children}
      </button>{" "}
    </>
  );
}
