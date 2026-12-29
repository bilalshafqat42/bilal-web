"use client";

import { openSearchPanel } from "@/lib/searchPanel";

/**
 * Opens the site search panel (`SpotlightSearch`) from anywhere.
 *
 *   <SearchButton className="..." />
 *
 * A plain text button, styled by the caller like the links around it. The
 * panel listens for the event `openSearchPanel` sends, so this needs no
 * shared state.
 */
export default function SearchButton({ className = "" }: { className?: string }) {
  return (
    <button type="button" onClick={openSearchPanel} className={className}>
      Search
    </button>
  );
}
