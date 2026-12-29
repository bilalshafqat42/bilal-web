import Link from "next/link";
import Image from "next/image";
import type { CSSProperties } from "react";

/**
 * The logo, linked to the homepage.
 *
 *   <Logo height={36} deskHeight={40} />        dark logo, for white areas
 *   <Logo tone="light" height={40} />           white logo, for dark areas
 *
 * `height` is the logo's height in pixels; `deskHeight` (optional) takes over
 * from the `desk` breakpoint (1200px). The width follows the file's 550x112
 * proportions. The link is at least 56px tall whatever the logo's height, so
 * it is as easy to press as every other control in the bar.
 *
 * Eager rather than preloaded: a preload for the logo on every page competed
 * with each page's real LCP image for the first bytes (audit batch 2).
 */
type Props = {
  tone?: "dark" | "light";
  height: number;
  deskHeight?: number;
};

const SRC = {
  dark: "/logo/bilal-shafqat-logo-dark.svg",
  light: "/logo/bilal-shafqat-logo-light.svg",
} as const;

export default function Logo({ tone = "dark", height, deskHeight = height }: Props) {
  const size = { "--logo-h": `${height}px`, "--logo-h-desk": `${deskHeight}px` } as CSSProperties;
  return (
    <Link href="/" aria-label="Bilal Shafqat, home" className="inline-flex min-h-14 shrink-0 items-center rounded-control">
      <Image
        src={SRC[tone]}
        alt="Bilal Shafqat"
        width={550}
        height={112}
        loading="eager"
        style={size}
        className="h-[var(--logo-h)] w-auto desk:h-[var(--logo-h-desk)]"
      />
    </Link>
  );
}
