import Link from "next/link";
import Image from "next/image";
import { captureCrops } from "@/lib/captureCrops";
import Eyebrow from "@/components/ui/Eyebrow";
import Reveal from "@/components/ui/Reveal";
import type { WorkCard, WorkImage } from "@/data/workCards";
import Button from "@/components/ui/Button";

/**
 * The portfolio section, reusable on any page: a heading, project cards in an
 * editorial rhythm, and one link onward.
 *
 * Added 2026-11-12, replacing the homepage PortfolioGrid, from the wireframe
 * Bilal approved on the "Portfolio Redesign Wireframes" canvas. The grid it
 * replaces mixed three, two and four across, cropped every card differently
 * and hung tag pills under each one, so it read as a list of screenshots. This
 * follows the pattern of the studio portfolio he pointed to (brande.ae): tall
 * vertical cards in pairs, one shape every time, a name and a quiet link
 * under each, and nothing else. A wide card is still available through
 * `pattern`, but off by default since 2026-11-13.
 *
 * Desktop (lg and up): a 1200px column. Portrait cards are 5:6 at about
 * 576 x 691, wide cards 15:8 at 1200 x 640, 48px apart across and 96px between
 * rows. Below lg every card is the same 5:6 portrait, one per row, because a
 * 15:8 image on a phone is a thin strip.
 *
 * Corners are square on purpose. The rest of the site rounds its cards; the
 * work is the one place that should look like a printed page.
 */

type Row = { kind: "pair" | "wide"; cards: WorkCard[] };

/** Splits the cards into rows following `pattern`, cycling it. A pair with
 *  one card left keeps that card tall, alone in the left column, the way the
 *  reference portfolio ends its list, rather than stretching it wide. */
function rowsOf(cards: WorkCard[], pattern: Row["kind"][]): Row[] {
  const rows: Row[] = [];
  let i = 0;
  let p = 0;
  while (i < cards.length) {
    const kind = pattern[p % pattern.length];
    const take = kind === "pair" ? 2 : 1;
    const slice = cards.slice(i, i + take);
    // A lone card at the end of a pair row goes full width (Bilal, 2026-11-17:
    // "full width or 2 columns"), rather than sitting alone in one column.
    rows.push({ kind: slice.length === 1 ? "wide" : kind, cards: slice });
    i += take;
    p += 1;
  }
  return rows;
}

const PORTRAIT = 5 / 6;
const WIDE = 15 / 8;
/** The /portfolio grid's frame since 2026-11-17. Most covers there are 16:10
 *  website heroes, and a 5:6 frame cut their sides off (Bilal: "they look cut
 *  off"). The homepage keeps the tall frame it was designed with. */
const LANDSCAPE = 16 / 10;

/** `sizes` for an image painted with `object-cover` in a frame. When the image
 *  is wider than the frame it is painted wider than the frame, so the browser
 *  is asked for a source that wide, or the crop comes out soft. */
function sizesFor(img: WorkImage, kind: Row["kind"], frame: "tall" | "landscape"): string {
  const ratio = img.width / img.height;
  const scale = (f: number) => Math.max(1, ratio / f);
  const card = frame === "landscape" ? LANDSCAPE : PORTRAIT;
  const mobile = Math.ceil(100 * scale(card));
  const desktop =
    kind === "wide" ? Math.ceil(1200 * scale(frame === "tall" ? WIDE : LANDSCAPE)) : Math.ceil(576 * scale(card));
  return `(max-width: 1023px) ${mobile}vw, ${desktop}px`;
}

const POSITION: Record<NonNullable<WorkImage["focus"]>, string> = {
  left: "object-left",
  center: "object-center",
  top: "object-top",
};

export function WorkCardView({
  card,
  kind,
  frame = "landscape",
}: {
  card: WorkCard;
  kind: Row["kind"];
  /** `landscape` (the default since 2026-11-17) draws a 16:10 frame, the
   *  shape of the case study covers, so a cover is never cut off at the sides.
   *  `tall` is the 5:6 frame from the 2026-11-12 redesign. */
  frame?: "tall" | "landscape";
}) {
  const chosen = (kind === "wide" ? card.wide : frame === "tall" ? card.portrait : undefined) ?? card.image;
  // A full-page capture shown from the top: use the cut of its top
  // (scripts/capture-crops.mjs), not a strip of the whole page.
  const top = chosen.focus === "top" ? captureCrops[chosen.src]?.top : undefined;
  const img = top ? { ...chosen, ...top } : chosen;
  return (
    <Link href={card.href} className="group block">
      <div
        className={`relative overflow-hidden bg-surface/40 ${
          frame === "landscape" ? "aspect-[16/10]" : "aspect-[5/6]"
        } ${kind === "wide" && frame === "tall" ? "lg:aspect-[15/8]" : ""}`}
      >
        <Image
          src={img.src}
          alt={img.alt}
          fill
          sizes={sizesFor(img, kind, frame)}
          className={`object-cover ${POSITION[img.focus ?? "center"]} transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100`}
        />
      </div>
      {kind === "wide" ? (
        <div className="mt-5 grid grid-cols-1 gap-2 lg:grid-cols-2 lg:gap-12">
          <h3 className="text-lg font-semibold text-ink transition-colors group-hover:text-gold">{card.title}</h3>
          <div>
            <p className="text-sm text-muted leading-relaxed">{card.summary}</p>
            <p className="mt-2.5 font-mono text-[0.7rem] tracking-[0.16em] text-muted transition-colors group-hover:text-gold">
              VIEW CASE STUDY <span aria-hidden="true">→</span>
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-5 flex items-baseline justify-between gap-4">
          <h3 className="text-lg font-semibold text-ink transition-colors group-hover:text-gold">{card.title}</h3>
          <p className="shrink-0 font-mono text-[0.7rem] tracking-[0.16em] text-muted transition-colors group-hover:text-gold">
            VIEW CASE STUDY <span aria-hidden="true">→</span>
          </p>
        </div>
      )}
    </Link>
  );
}

export default function WorkShowcase({
  cards,
  eyebrow,
  heading,
  id,
  cta,
  // Every card tall, in pairs (Bilal, 2026-11-13: "all tall, no wide card").
  // Pass ["pair", "wide"] to bring the wide feature card back on a page.
  pattern = ["pair"],
}: {
  cards: WorkCard[];
  eyebrow: string;
  heading: string;
  /** The section's anchor. */
  id?: string;
  /** The link under the cards, and repeated beside the heading on desktop. */
  cta?: { href: string; label: string };
  /** The row rhythm, cycled. Defaults to tall pairs only. */
  pattern?: Row["kind"][];
}) {
  const rows = rowsOf(cards, pattern);
  return (
    <section id={id} className="relative section-pad scroll-mt-28">
      <div className="site-container">
        <div className="mx-auto max-w-[1200px]">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-3xl">
                <Eyebrow>{eyebrow}</Eyebrow>
                <h2 className="t-h2 mt-4 text-ink">{heading}</h2>
              </div>
              {cta ? (
                // The site's own outline button (2026-11-13), not a one-off.
                <div className="hidden lg:block"><Button href={cta.href} variant="light" data-cta="secondary">All work</Button></div>
              ) : null}
            </div>
          </Reveal>

          <div className="mt-12 flex flex-col gap-14 lg:mt-16 lg:gap-24">
            {rows.map((row) =>
              row.kind === "pair" ? (
                <div key={row.cards[0].slug} className="grid grid-cols-1 gap-14 lg:grid-cols-2 lg:gap-12">
                  {row.cards.map((card) => (
                    <Reveal key={card.slug}>
                      <WorkCardView card={card} kind="pair" />
                    </Reveal>
                  ))}
                </div>
              ) : (
                <Reveal key={row.cards[0].slug}>
                  <WorkCardView card={row.cards[0]} kind="wide" />
                </Reveal>
              )
            )}
          </div>

          {cta ? (
            // The site's yellow Button (2026-12-30; CtaButton before), the same button every
            // other section closes with.
            <div className="mt-16 flex justify-center lg:mt-20">
              <Button href={cta.href} data-cta="primary">{cta.label}</Button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
