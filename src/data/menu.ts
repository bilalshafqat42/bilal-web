import type { Accent } from "./types";

/**
 * Accent colour classes for service cards and dots, by accent name.
 *
 * This file held the Services menu until 2026-12-29 (`serviceMenuColumns` and
 * the types the old header read). The menu now lives in `navigation.ts`, the
 * one file the header and footer read; this is what was left that pages use.
 * Client components import it, so it must never import page copy.
 */
export const accentClasses: Record<Accent, { icon: string; bg: string; dot: string; glow: string }> = {
  gold: { icon: "text-gold", bg: "from-gold/25 to-gold-2/10", dot: "bg-gold", glow: "bg-gold/25" },
  violet: { icon: "text-violet", bg: "from-violet/25 to-violet/10", dot: "bg-violet", glow: "bg-violet/25" },
  cyan: { icon: "text-cyan", bg: "from-cyan/25 to-cyan/10", dot: "bg-cyan", glow: "bg-cyan/25" },
};
