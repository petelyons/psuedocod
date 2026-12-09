import type { Metadata } from "next";
import Link from "next/link";

import { CatalogueBar } from "@/components/catalogue-bar";
import { loadAbout } from "@/lib/poems/about";
import { loadPoems } from "@/lib/poems/load";

export const metadata: Metadata = { title: "About · psuedocod" };

/** The collector's note: Pete's "About the site" note, set as a field record. */
export default function AboutPage() {
  const paragraphs = loadAbout();
  const count = loadPoems().length;
  const label: [string, string][] = [
    ["Collector", "Pete Lyons"],
    ["Range", "Massachusetts"],
    ["Specimens", `${count}, written across many years`],
  ];

  return (
    <main className="cod-ground relative flex min-h-screen flex-col font-mono">
      <CatalogueBar>
        <span>Collector&rsquo;s note</span>
        <Link href="/" className="hover:text-cod-bone">
          ← psuedocod
        </Link>
      </CatalogueBar>

      <article className="mx-auto w-full max-w-3xl flex-1 px-6 py-10 sm:px-10 sm:py-16">
        <h1 className="mb-6 font-display text-4xl font-medium text-cod-bone">About</h1>

        <dl className="mb-10 grid grid-cols-[6.5rem_1fr] gap-y-1.5 text-xs text-cod-bone/85 sm:grid-cols-[7.5rem_1fr]">
          {label.map(([term, value]) => (
            <div key={term} className="contents">
              <dt className="pt-px text-[0.625rem] uppercase tracking-[0.18em] text-cod-bone/45">
                {term}
              </dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <div className="max-w-xl space-y-5 text-[0.8125rem] leading-[1.9] text-cod-bone/85">
          {paragraphs.map((paragraph, i) => (
            <p key={i} className="whitespace-pre-wrap">
              {paragraph}
            </p>
          ))}
        </div>
      </article>

      <CatalogueBar as="footer">
        <span>© Pete Lyons · All rights reserved</span>
        <span aria-hidden className="size-1.5 rounded-full bg-cod-magenta" />
      </CatalogueBar>
    </main>
  );
}
