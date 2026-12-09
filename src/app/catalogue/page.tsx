import type { Metadata } from "next";
import Link from "next/link";

import { CatalogueBar } from "@/components/catalogue-bar";
import { formatSpecimen, specimenCount } from "@/lib/poems/format";
import { loadPoems } from "@/lib/poems/load";

export const metadata: Metadata = { title: "Catalogue · psuedocod" };

/** The register: one accession row per published poem, lowest specimen first. */
export default function CataloguePage() {
  const poems = loadPoems();

  return (
    <main className="cod-ground relative flex min-h-screen flex-col font-mono">
      <CatalogueBar>
        <span>{`Catalogue · ${specimenCount(poems.length)}`}</span>
        <Link href="/" className="hover:text-cod-bone">
          ← psuedocod
        </Link>
      </CatalogueBar>

      <ol className="mx-auto w-full max-w-3xl flex-1 px-6 py-10 sm:px-10 sm:py-16">
        {poems.map((poem) => (
          <li key={poem.slug}>
            <Link
              href={`/catalogue/${poem.slug}`}
              aria-label={`${formatSpecimen(poem.specimen)} ${poem.title}, ${poem.habitat}`}
              className="group grid grid-cols-[2.75rem_0.875rem_1fr] items-baseline gap-x-3 border-b border-cod-bone/8 py-3.5 sm:grid-cols-[3.25rem_0.875rem_1fr_auto]"
            >
              <span className="text-xs text-cod-bone/45">
                {formatSpecimen(poem.specimen)}
              </span>
              <span
                aria-hidden
                data-theme={poem.theme}
                className="size-1.5 self-center rounded-full bg-(--accent)"
              />
              <span className="font-display text-lg text-cod-bone transition-colors group-hover:text-(--accent)">
                {poem.title}
              </span>
              <span className="col-start-3 text-[0.625rem] uppercase tracking-[0.18em] text-cod-bone/40 sm:col-start-auto">
                {poem.habitat}
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <CatalogueBar as="footer">
        <span>© Pete Lyons · All rights reserved</span>
        <Link href="/about" className="hover:text-cod-bone">
          About
        </Link>
      </CatalogueBar>
    </main>
  );
}
