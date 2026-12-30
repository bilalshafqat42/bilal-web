import Button, { type ButtonProps } from "@/components/ui/Button";

/**
 * The booking button: `Button`, primary, pointed at /appointment.
 *
 * "Book a free consultation" and `/appointment` are written only here, so the
 * wording or the booking page can change in one place. Both, and the tracking
 * value, can still be overridden for a page that needs something else.
 *
 *   <BookButton />
 *   <BookButton size="lg" fullWidth />
 *   <BookButton href="/contact">Talk to me first</BookButton>
 *
 * `data-cta` defaults to "primary", the value the old `CtaButton` always sent, so
 * swapping one for the other leaves the GA4 reports unchanged.
 */
type Props = {
  children?: string;
  href?: string;
  size?: ButtonProps["size"];
  fullWidth?: boolean;
  /** Outside spacing only. */
  className?: string;
  "data-cta"?: string;
};

const BOOK_LABEL = "Book a free consultation";
export const BOOK_HREF = "/appointment";

export default function BookButton({
  children = BOOK_LABEL,
  href = BOOK_HREF,
  "data-cta": cta = "primary",
  ...rest
}: Props) {
  return (
    <Button href={href} variant="primary" data-cta={cta} {...rest}>
      {children}
    </Button>
  );
}
