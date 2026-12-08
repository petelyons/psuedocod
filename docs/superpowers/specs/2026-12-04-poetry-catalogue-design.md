# psuedocod poetry catalogue: design

Date: 2026-12-04

## Intent

psuedocod becomes a quiet place to share Pete's poetry. The landing page, a
neon cod laid out like a natural-history specimen plate, stays the front door
and stays almost exactly as it is. Behind it sits a catalogue of poems, each
presented as another "specimen" in the same collection.

The poems fall into three themes. Each poem page uses one shared template,
with a few deliberate differences that work as a *clue* to its theme. A reader
should feel the theme before noticing any system behind it. Nothing on the site
names a theme.

"Static" means there is no in-site authoring. Poems are files in the repo,
edited and published through git. Next.js renders them through ordinary page
templates; the pages are not hand-written HTML.

## Goals

- A poem page for every published poem, using one template with three theme
  variants.
- A catalogue page (the "register") listing every published poem, which makes
  poems easy to find again and to link to.
- A single, low-key entry point from the landing page.
- Poems cleaned up for consistent formatting, without changing a word.
- A local command that reports when a published poem's source note in Obsidian
  has changed, is new, or has disappeared.

## Non-goals

- Adding or editing poems through the website: no CMS, no admin, no forms.
- Search, tag or theme filters, comments, RSS. They could come later; they are
  not part of this work.
- Automatic syncing from Obsidian. The tooling detects and reports changes; it
  never applies them.
- Writing anything back to the Obsidian notes folder.

## Anti-goals (failure even if it works)

- The site reads as a blog or a portfolio, with a nav bar, sections, and
  "Poems" in big letters.
- Themes appear as labelled or colour-coded sections ("Work poems"). The theme
  is a clue, never a heading.
- Any poem's wording, punctuation, spelling or line breaks are changed by
  cleanup or rendering.
- The landing page loses its fish-first, specimen-plate character.

## Constraints

- Existing stack: Next.js 16.3 (App Router), React 19, Tailwind 4, TypeScript,
  Vitest with Testing Library, pnpm, deployed on Railway via Nixpacks. Per
  `AGENTS.md`, check `node_modules/next/dist/docs/` for current APIs (dynamic
  route params, static params, metadata) before writing route code.
- Existing visual language, in `src/app/globals.css` and `src/app/page.tsx`:
  Bodoni Moda (display) and IBM Plex Mono (apparatus text); colours
  `cod-abyss`, `cod-deep`, `cod-magenta`, `cod-cyan`, `cod-amber`, `cod-bone`;
  uppercase tracked catalogue bars at top and bottom; the scale-bar motif;
  respect for `prefers-reduced-motion`.
- The poems' source is `~/Notes/Local/Poems (organized)/` on Pete's Mac: 37
  plain `.md` files, one poem each, with no frontmatter, themes, dates or
  order. Railway cannot see this folder, so published poems live in the repo.
- The Obsidian folder is read-only to all tooling.
- The GitHub repo is private (Pete's decision, 2026-12-04), so drafts,
  unpublished poems and verbatim snapshots can all be committed. Only the
  website is public. Railway's GitHub access must cover the private repo.

## Decisions made with Pete

### Themes and how each one looks

Three themes, each taking one accent colour from the fish. The approved
mockup is at `.superpowers/brainstorm/39743-1796407290/content/theme-plates.html`
(not committed, local reference only). Pete approved it again on 2026-12-08 with
six real poems set in it, unchanged: `real-poems.html` in the same folder. That
version also shows the previous / catalogue / next bar under the footer, the
inscription line, and the swell indent restarting at each stanza. The habitat
appearing in both the top bar and the field line is fine as is.

| Theme key | Theme | Accent | Ground | Poem setting |
|---|---|---|---|---|
| `work` | work / stress | amber | flat, darker navy with faint amber ruled lines like a ledger; a small amber timestamp in a corner | IBM Plex Mono, tight, left-aligned, lines sitting on the rules |
| `water` | water / life / nature | cyan | deep blue gradient that falls darker toward the bottom; soft cyan glow low on the page | Bodoni Moda, generous leading, lines gently indenting in a swell pattern |
| `love` | wife / love | magenta | warm radial bloom behind the poem | Bodoni Moda italic, centred |

Shared by all three: the catalogue bar at the top (`Specimen NNN · <habitat
phrase>`, with an accent-coloured dot), the Bodoni title, the field line
(`Habitat: <habitat>`) in the accent colour, and the footer bar with a scale
bar in the accent colour, a scale unit, and a Latin binomial in Bodoni italic.

The catalogue text carries the clue too: habitat, scale unit and Latin name all
vary with theme. Pete approved this at the volume shown in the mockup.

### Getting in and getting around

- **Landing page:** the only change is a link in the right side of the top
  header bar, `Catalogue · N specimens`, next to the existing magenta dot. N is
  the count of published poems. Nothing else on the landing page changes.
- **Register (`/catalogue`):** one row per poem, like a museum accession book,
  showing specimen number, a small accent-coloured dot, title in Bodoni, and
  habitat in small caps. Sorted by specimen number, lowest first (changed from highest first at Pete's
  request, 2026-12-08). The page
  uses the same catalogue bars as the rest of the site, with a link back to the
  fish. Mockup: `.superpowers/brainstorm/39743-1796407290/content/exploring.html`,
  option A.
- **Poem pages:** previous and next by specimen number, and a link back to the
  register, sitting in the catalogue-bar style.
- The theme only appears as the dot colour and the page treatment, never as a
  word.

### Where poems live, and cleanup

The repo is the published version. Each published poem is one cleaned file
carrying its catalogue label (frontmatter) at the top. The Obsidian notes stay
untouched.

Cleanup is formatting only:

- Remove a title repeated as the poem's first line, plain or bold.
- Trim leading and trailing blank lines; collapse stanza breaks to exactly one
  blank line.
- Strip leftover Markdown bold and italic markers unless a poem clearly uses
  them on purpose.
- Move closing inscriptions (for example "Merry Christmas 2018" at the end of
  `LIKE A BEAR.md` and `The Beach.md`) out of the poem body into an
  `inscription` field, shown as a small dedication line under the poem.
- Show all-caps titles (`LIKE A BEAR`, `OWNER OF THE NOW`, `THE SEA OF
  POSITIVE VIBES`) in title case, unless the capitals look deliberate.
- Never change wording, punctuation, spelling or line breaks. Possible typos
  are listed for Pete, not fixed.

The judgement calls (whether bold is deliberate, whether caps are deliberate,
what counts as an inscription) are made once, at import, by a person. They are
not encoded as rules.

### Detecting changes in Obsidian: detect and report

When a poem is imported, the repo stores a verbatim snapshot of the source
note as it was at that moment. A local command compares the Obsidian folder
against those snapshots and reports:

- **Edited:** a published poem's note differs from its snapshot, with a diff of
  snapshot against the current note, so Pete sees exactly what he changed.
- **New:** a note in the folder with no file in the repo, published or not.
- **Missing:** a published poem whose source note no longer exists (deleted or
  renamed).

It never overwrites anything. Pete, or Claude at his request, applies an edit
to the cleaned file by hand, then marks it accepted, which refreshes the
snapshot. The command only runs on Pete's Mac.

## Approaches considered

**Storing poems**

- *A. Verbatim copies plus one catalogue file:* keeps the notes as master and
  makes re-copying safe. Dropped once Pete asked for cleanup: cleaned copies
  diverge from the notes anyway, which removes A's main advantage.
- *B. One cleaned file per poem with its label in frontmatter (chosen):*
  everything about a published poem lives in one file, and the repo is the
  version of record.
- Ruled out: building directly from the Obsidian folder (Railway can't see it);
  a hand-written code page per poem (makes adding a poem a coding job).

**Detecting updates**

- *1. Detect and report from stored snapshots (chosen):* does exactly what was
  asked; cleanup judgement never has to be written down as rules; never
  overwrites.
- *2. Automatic re-import:* one step to detect and apply, but every cleanup
  judgement must be encoded as a rule or per-poem exception, or the next sync
  quietly undoes it.
- Ruled out: comparing file dates. Obsidian and iCloud touch dates without
  edits, and dates can't show what changed.

**Navigation**

- *A. Register (chosen):* findable and linkable; the dots quietly reveal three
  families.
- *B. Drift (previous / next / random only):* quieter, but poems are hard to
  find again or link to, and it degrades past a few dozen poems.

## Builder's calls

These were settled during design as Claude's proposals, not things Pete chose.
Each is open to change.

- **Layout on disk:** `content/poems/<slug>.md` for cleaned poems, published
  or not; `content/poems/.source/<slug>.md` for verbatim snapshots.
- **Frontmatter fields:** `title`, `published` (boolean), `specimen`
  (integer), `theme` (`work` | `water` | `love`), `habitat` (short word or
  phrase), `source` (the note's filename in Obsidian), and optional
  `inscription`. Only `published: true` poems appear anywhere on the site:
  register, poem routes, prev/next, and the landing page's count. Drafts and
  poems Pete has held back stay in the repo with `published: false` and may
  have incomplete fields. For published poems the build fails loudly on a
  duplicate specimen number, a missing field or an unknown theme.
- **URLs:** `/catalogue` for the register, `/catalogue/<slug>` for poems. The
  slug comes from the title (lowercase, hyphenated) and is stored implicitly as
  the filename.
- **Numbering:** the fish is Specimen 001, so poems start at 002. Since the
  notes carry no dates, Claude proposes an initial order for Pete to approve,
  and new poems take the next number.
- **Per-theme constants:** the Latin binomial and scale-bar unit are fixed per
  theme, defined in one place in code. Starting values, from the mockup, are
  *Gadus deadlinus* / "8 hrs" for work, *Gadus fluvialis* / "40 fathoms" for
  water, and *Gadus amatus* / "2 cups" for love (approved 2026-12-08). Habitat varies
  per poem; Claude drafts one for each and Pete corrects.
- **Header phrase on poem pages:** the top bar reads `Specimen NNN ·
  <habitat>`. A separate per-poem phrase is not needed.
- **Commands:** `pnpm poems:check` (report edited, new and missing),
  `pnpm poems:import "<Note name.md>"` (copy the snapshot and write a draft
  cleaned file, `published: false`, with mechanical cleanup applied and a
  frontmatter skeleton, for a person to finish), and `pnpm poems:accept <slug>` (refresh a poem's
  snapshot after its edit has been applied). The source folder comes from
  `POEMS_SOURCE` in `.env.local` (already gitignored), so Pete's home path is
  not committed. The commands run as plain Node scripts (TypeScript run through
  Node 24's built-in type stripping, or whatever the repo already uses).
- **Initial content:** Claude imports all 37 notes as drafts, proposes theme,
  habitat and order for each in one table, and lists cleanup decisions and
  possible typos. Pete marks which poems go public; the rest stay in the repo
  with `published: false`.
- **Rendering poems:** split the body into stanzas on blank lines and keep each
  line as its own line. No general Markdown-to-HTML conversion of the body.
  The one exception is inline emphasis: where cleanup kept `*italic*` or
  `**bold**` because a poem uses it on purpose, it renders as `<em>` /
  `<strong>` within the line. All other characters render exactly as written.
  Leading whitespace on a line is preserved; the water theme's swell indent
  does not apply to poems that already use their own indentation.
- **Metadata:** page title `<Poem title> · psuedocod`; register title
  `Catalogue · psuedocod`.
- **Motion:** at most a gentle entry fade on poem pages, in keeping with the
  landing page, and none under `prefers-reduced-motion`.
- **Tests:** Vitest for frontmatter loading and validation, cleanup helpers,
  the check command's comparison logic, and render tests for the register, one
  poem page per theme, and the landing link.
- **Copyright notice:** one quiet line in the register's footer bar, in the
  catalogue style: `© Pete Lyons · All rights reserved` (Pete's choice: real
  name, all rights reserved). The README states that the poems in
  `content/poems/` are all rights reserved and are not covered by any code
  license.
- **Housekeeping:** add `.superpowers/` to `.gitignore`.

## Left to the builder

- Frontmatter parsing (a small dependency, or a minimal parser).
- Exact component structure, and how theme variants are expressed (data
  attribute plus CSS, or per-theme classes).
- Exact spacing, sizes and responsive behaviour within the approved look.
- Whether poem routes are prebuilt at build time or rendered on request.
  Prebuilding is the natural fit.
