import type { ReactNode } from "react";

const BASE =
  "relative z-10 flex items-center justify-between gap-4 border-cod-bone/15 px-6 py-4 text-[0.6875rem] uppercase tracking-[0.22em] text-cod-bone/60 sm:px-10";

/** The uppercase, tracked catalogue bar that frames every plate on the site. */
export function CatalogueBar({
  as = "header",
  children,
}: {
  as?: "header" | "footer";
  children: ReactNode;
}) {
  const Tag = as;
  return (
    <Tag className={`${BASE} ${as === "header" ? "border-b" : "border-t"}`}>
      {children}
    </Tag>
  );
}
