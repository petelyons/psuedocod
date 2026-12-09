import Image from "next/image";
import Link from "next/link";

import cod from "@/assets/psuedocod.png";
import { specimenCount } from "@/lib/poems/format";
import { loadPoems } from "@/lib/poems/load";

export default function Home() {
  const count = loadPoems().length;

  return (
    <main className="cod-ground relative flex min-h-screen flex-col overflow-hidden font-mono">
      <header className="flex items-center justify-between gap-4 border-b border-cod-bone/15 px-6 py-4 text-[0.6875rem] uppercase tracking-[0.22em] text-cod-bone/60 sm:px-10">
        <span>Specimen 001 &middot; North Atlantic</span>
        <span className="flex items-center gap-3">
          {/* On a phone the two links stack, so the header never clips. */}
          <span className="flex flex-wrap justify-end gap-x-5 gap-y-2">
            <Link
              href="/about"
              className="whitespace-nowrap text-cod-bone underline decoration-cod-bone/40 underline-offset-4 hover:decoration-cod-bone"
            >
              About
            </Link>
            {count > 0 && (
              <Link
                href="/catalogue"
                className="whitespace-nowrap text-cod-bone underline decoration-cod-bone/40 underline-offset-4 hover:decoration-cod-bone"
              >
                {`Catalogue · ${specimenCount(count)}`}
              </Link>
            )}
          </span>
          <span
            aria-hidden
            className="size-1.5 rounded-full bg-cod-magenta"
          />
        </span>
      </header>

      <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-10">
        <div className="@container w-full max-w-6xl">
          <h1 className="cod-wordmark relative z-10 text-center text-cod-bone">
            psuedocod
          </h1>

          {/* The fish is pulled up over the wordmark's baseline, and down into
              its own transparent lower margin, to sit optically centred. */}
          <div className="relative -mt-[6%] -mb-[5%]">
            <div aria-hidden className="cod-glow" />

            <div className="cod-fish-enter relative z-20">
              <Image
                src={cod}
                alt="An Atlantic cod illustrated in saturated neon colouration."
                priority
                sizes="(max-width: 768px) 100vw, 1152px"
                className="cod-fish h-auto w-full"
              />
            </div>
          </div>
        </div>
      </div>

      <footer className="flex flex-col gap-4 border-t border-cod-bone/15 px-6 py-5 text-[0.6875rem] uppercase tracking-[0.22em] text-cod-bone/60 sm:flex-row sm:items-center sm:justify-between sm:px-10">
        <span className="flex items-center gap-3">
          <span aria-hidden className="cod-scale" />
          <span>40 cm</span>
        </span>
        <span className="font-display text-sm italic normal-case tracking-normal text-cod-bone/85">
          Gadus psuedodelicus
        </span>
        <span>Colouration unexplained</span>
      </footer>
    </main>
  );
}
