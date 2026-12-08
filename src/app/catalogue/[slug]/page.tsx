import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CatalogueBar } from "@/components/catalogue-bar";
import { PoemBody } from "@/components/poem-body";
import { formatSpecimen } from "@/lib/poems/format";
import { getNeighbours, getPoem, loadPoems } from "@/lib/poems/load";
import { THEMES } from "@/lib/poems/themes";

export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return loadPoems().map((poem) => ({ slug: poem.slug }));
}

export async function generateMetadata(
  props: PageProps<"/catalogue/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  const poem = getPoem(slug);
  if (!poem) notFound();
  return { title: `${poem.title} · psuedocod` };
}

export default async function PoemPage(props: PageProps<"/catalogue/[slug]">) {
  const { slug } = await props.params;
  const poem = getPoem(slug);
  if (!poem) notFound();

  const { previous, next } = getNeighbours(slug);
  const { binomial, scaleUnit } = THEMES[poem.theme];

  return (
    <main
      data-theme={poem.theme}
      className="poem-ground relative flex min-h-screen flex-col overflow-hidden font-mono"
    >
      <div aria-hidden className="poem-glow" />

      <CatalogueBar>
        <span>
          Specimen {formatSpecimen(poem.specimen)} &middot; {poem.habitat}
        </span>
        <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-(--accent)" />
      </CatalogueBar>

      <article className="poem-entry relative z-10 mx-auto w-full max-w-2xl flex-1 px-6 py-14 sm:px-10 sm:py-20">
        {poem.theme === "work" && <span className="poem-clock">09:14</span>}
        <h1 className="poem-title">{poem.title}</h1>
        <p className="poem-field">Habitat: {poem.habitat}</p>
        <PoemBody body={poem.body} />
        {poem.inscription && <p className="poem-inscription">{poem.inscription}</p>}
      </article>

      <CatalogueBar as="footer">
        <span className="flex items-center gap-3">
          <span aria-hidden className="cod-scale" />
          <span>{scaleUnit}</span>
        </span>
        <span className="font-display text-sm italic normal-case tracking-normal text-cod-bone/85">
          {binomial}
        </span>
      </CatalogueBar>

      <nav
        aria-label="Specimens"
        className="relative z-10 grid grid-cols-3 items-center border-t border-cod-bone/10 px-6 py-3 text-[0.625rem] uppercase tracking-[0.22em] text-cod-bone/45 sm:px-10"
      >
        <span>
          {previous && (
            <Link href={`/catalogue/${previous.slug}`} className="hover:text-cod-bone">
              ← {formatSpecimen(previous.specimen)}
            </Link>
          )}
        </span>
        <Link href="/catalogue" className="justify-self-center hover:text-cod-bone">
          Catalogue
        </Link>
        <span className="justify-self-end">
          {next && (
            <Link href={`/catalogue/${next.slug}`} className="hover:text-cod-bone">
              {formatSpecimen(next.specimen)} →
            </Link>
          )}
        </span>
      </nav>
    </main>
  );
}
