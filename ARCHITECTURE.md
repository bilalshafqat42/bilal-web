# Architecture

How bilalshafqat.com is put together, and where to change things.

## Stack

Next.js 16 (App Router), React 19, Tailwind CSS 4, TypeScript. Built with
`next build --webpack`. Hosted on Hostinger, which deploys every push to
`main`. Cloudflare sits in front and caches HTML.

## Folders

| Folder | What lives there |
|---|---|
| `src/app/` | Routes. One folder per page (`about`, `services`, `portfolio`, `blog`...). `layout.tsx` wraps every page; `sitemap.ts`, `manifest.ts`, `llms.txt` and `rss.xml` are generated routes. `api/` holds the lead form endpoint. |
| `src/components/ui/` | Small shared building blocks: **Button**, **BookButton**, **Logo**, **SearchButton**, headings, tags, FAQ. |
| `src/components/layout/` | Parts on every page: **Navbar**, **ServicesPanel**, **MobileMenu**, **MobileBookBar**, **Footer**, breadcrumb, cookie banner, search. |
| `src/components/home/`, `portfolio/`, `article/`, `sections/`, `forms/` | Sections used by one kind of page. |
| `src/components/seo/` | Structured data, analytics, event tracking. |
| `src/data/` | Content as typed data: services, case studies, articles, FAQs. **`navigation.ts` holds every menu and footer link.** |
| `src/lib/` | Helpers: schema builders, search, lead handling, phone validation. |
| `scripts/` | Checks that read the built site (see below). |
| `public/` | Images, logos, icons. |

## Design system

Tokens live in `src/app/globals.css` under `@theme`:

- Colours: `brand-ink`, `brand-white`, `brand-yellow`, `brand-yellow-hover`,
  `brand-grey-text`, `brand-grey-text-on-light`, `brand-text-on-black`,
  `brand-light-grey`, `brand-line`, `brand-soft-black`.
- Corners: `rounded-control` (12px), `rounded-panel` (20px).
- Shadow: `shadow-float`. Breakpoint: `desk:` (1200px).
- Fonts: Geist 500 (headings, menu, buttons), Inter 400/500 (body).

Rules:

1. Pages use **Button** and **BookButton**; they never pass colours, corners
   or font sizes. `className` is for margin only (`npm run button-check`).
2. Links are added in `src/data/navigation.ts`, never inside a component.
3. Server components by default. `"use client"` only for state (menus,
   current-page dot, booking bar). Menu links render on the server, so they
   are in the HTML even when menus are closed.

## How the header works

```
layout.tsx
├── Navbar (server)
│   ├── Logo
│   ├── NavLink × 3          ← primaryLinks
│   │   └── ServicesPanel (client: open/close)
│   │       └── ServicesPanelLinks (server)   ← serviceGroups, panelFooterLinks
│   ├── BookButton           (768px and up)
│   └── MobileMenu (client: open/close)
│       └── MobileMenuLinks (server)          ← serviceGroups, primaryLinks
├── page content
├── Footer                   ← footer*Links, specialistLinks
└── MobileBookBar (client)   (below 768px, hidden on /appointment and /contact)
```

## Checks before going live

```
npm run lint && npm run build
npm run seo-record -- --base <url> --out <label>   # save every sitemap page
npm run seo-compare -- <before> <after>            # must say "No differences outside the header and footer"
zsh scripts/lighthouse-median.sh <url> <label> / /services/seo
npm run screens -- --base <url> --out <label>      # 1440 / 1280 / 1024 / 768 / 390
npm run nav-check -- --base <url>                  # keyboard, menus, booking bar
npm run button-check
```

Records are saved in `.seo-records/`, which Git ignores.
