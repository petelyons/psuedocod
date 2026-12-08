# psuedocod

A Next.js (App Router) web app in TypeScript, deployed on Railway.

## Requirements

- Node 24 (see `.nvmrc`)
- pnpm 10

## Development

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000.

## Checks

```bash
pnpm lint       # eslint
pnpm typecheck  # next typegen && tsc --noEmit
pnpm test       # vitest, single run
pnpm test:watch # vitest, watch mode
```

## Layout

```
src/app/
  layout.tsx                 root layout, fonts
  page.tsx                   /  (the cod, and the door to the catalogue)
  catalogue/page.tsx         /catalogue  (the register)
  catalogue/[slug]/page.tsx  /catalogue/<slug>  (one poem, prebuilt)
  globals.css                Tailwind entry point, design tokens, poem themes
src/components/              catalogue bar, poem body
src/lib/poems/               poem loading, cleanup, import and check
src/assets/                  images imported by components
content/poems/               the poems (see Poems below)
scripts/poems.ts             local poem tooling
```

Imports resolve `@/*` to `src/*`.

Images live in `src/assets/` and are imported rather than referenced by URL, so
`next/image` reads their dimensions at build time and serves resized AVIF/WebP.
Under Vitest a small plugin in `vitest.config.mts` reproduces that import shape,
which Vite otherwise resolves to a bare URL string.

## Poems

Each poem is one Markdown file in `content/poems/<slug>.md`: a short label in
frontmatter, then the poem. The slug is the filename. `content/poems/.source/`
holds a verbatim snapshot of the Obsidian note each poem was imported from,
taken at import and refreshed on accept.

```
---
title: "Slack Tide"
published: true
specimen: 22
theme: "water"
habitat: "Tidal"
source: "Slack Tide.md"
inscription: "Merry Christmas 2020"
---
first line of the poem
second line

next stanza
```

| Field | Meaning |
|---|---|
| `title` | shown on the page and in the register |
| `published` | only `true` poems appear anywhere on the site |
| `specimen` | catalogue number, 2 or higher (the fish is 001); unique |
| `theme` | `work`, `water` or `love`; sets the page treatment, never shown as a word |
| `habitat` | short catalogue phrase |
| `source` | the note's filename in Obsidian |
| `inscription` | optional dedication line shown under the poem |

Drafts (`published: false`) may leave fields empty. For published poems the
build fails on a missing field, an unknown theme or a duplicate specimen.

The poem body is rendered line for line: blank lines separate stanzas, leading
spaces are kept, and `*italic*` / `**bold**` are the only markup.

### Keeping up with Obsidian

The tooling reads the notes folder named by `POEMS_SOURCE` in `.env.local`
(git-ignored), and never writes to it:

```bash
POEMS_SOURCE=/path/to/Poems
```

```bash
pnpm poems:check                  # report edited, new and missing notes
pnpm poems:import "<Note.md>"     # import one note as an unpublished draft
pnpm poems:import --all           # import every note not already in the repo
pnpm poems:accept <slug>          # refresh a poem's snapshot after an edit
```

When `poems:check` reports an edited note, apply the change by hand to the
cleaned file in `content/poems/`, then run `pnpm poems:accept <slug>`. A note
renamed in Obsidian shows as one missing and one new. Import writes a draft
with formatting-only cleanup and prints flags (emphasis markers, Markdown
escapes, a possible inscription) for a person to decide.

The poems in `content/poems/` are © Pete Lyons, all rights reserved, and are
not covered by any license that applies to the code.

## Deploy

Railway builds this with Nixpacks — it detects Next.js, runs `pnpm build`, then
`pnpm start`. `next start` reads `PORT` from the environment, so no extra
configuration is needed.

`engines.node` and `.nvmrc` pin the build to Node 24 so Railway matches local.
