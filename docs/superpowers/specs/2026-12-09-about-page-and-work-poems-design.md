# About page and the work poems — design

Date: 2026-12-09 · Status: approved by Pete · Size: small change

## Intent

Two things ship in one update:

- **The work poems go up next to the water poems.**
- **An about page.** It says who is behind the poems and why the site exists.

Pete wrote the about text himself, in a note called "About the site" in the
Obsidian poems folder. That note stays the source. The site copy is kept in step
with it using the same snapshot-and-check routine the poems use.

## Goals

- Publish 12 work poems:
  - A Better Poem (006)
  - Brain Pudding (009)
  - Anger Window (012)
  - Modern life (014)
  - Chopped Philosophy (016)
  - Flaming Piglett (023)
  - Owner of the Now (025)
  - Fox News (028)
  - Sanity Salinated (030)
  - Wonderful Person (032)
  - Coronavirus (034)
  - Virus Meat (036)

  The register then holds 22 specimens.
- Add a `/about` page that carries Pete's note in the "field record" treatment
  (mockup B).
- Link to the about page from the landing header and from the register footer.
- Make the poem tools understand the about note:
  - `poems:import` no longer offers it as a poem.
  - `poems:check` reports when it has been edited in Obsidian, or deleted.
  - `poems:accept` refreshes its snapshot.

## Non-goals and anti-goals

- **Unpublished work poems.** Desk, Craving Drink and Quirky stay unpublished.
- **No renumbering.** The work poems mix into the register by their current
  specimen numbers.
- **Titles stay as written.** "Modern life" keeps its lowercase l.
- **Nothing on the page that the note doesn't say:**
  - No Jayne: not her name and not a photo. The note's "his wife" stays as
    Pete wrote it.
  - No employer.
  - No origin story for the name beyond Pete's sentence.
- **No writes to the Obsidian folder, ever.**

## Constraints

- **Wording.** The page text is Pete's note word for word, double spaces
  after full stops included. The one approved exception is the copy fix below.
  - **Copy fix:** the site copy reads "Psuedocod, like the poems it contains,
    unites his love of the ocean with his work life." This adds a comma after
    "contains" and a full stop at the end. It goes into the repo copy only.
    The snapshot stays byte-identical to the note.
- **Styling.** Use the site's existing pieces: `CatalogueBar`, the
  `cod-ground` background, the mono and display fonts, and the magenta accent
  for the about page's dot.
- **Build.** The page is static. The about text is read from the repo at
  build time, as the poems are.

## Approaches considered

1. **The note stays the source (picked).**
   - The note is copied to the repo with a snapshot beside it.
   - check, accept and import learn about it.
   - This costs a small special case in the tooling. It means Pete edits the
     about text where he already edits the poems, and the site copy can't
     drift without `poems:check` saying so.
2. **Copy it once and have the importer skip the note.**
   - This is less code.
   - Later edits in Obsidian would go unnoticed, and Pete added a sentence
     the same day he wrote the note, so edits are likely.
3. **Hard-code the text in the page.**
   - Every edit becomes a code change.
   - The importer would still have to skip the note.

## The design as decided

### Content

- **Site copy.** `content/about.md` holds the text, with the copy fix
  applied. It has minimal frontmatter in the poems' style:
  `source: "About the site.md"`.
- **Snapshot.** `content/.source/about.md` is a byte copy of the note at the
  time it was accepted.

### Page: `/about`

- **Header.** A `CatalogueBar` with "Collector's note" on the left and
  "← psuedocod" on the right, linking to `/`.
- **Title.** "About", in the display font.
- **Label block.** A definition list:

  | Label | Value |
  |---|---|
  | Collector | Pete Lyons |
  | Range | Massachusetts |
  | Specimens | `N`, written across many years |

  `N` is the count of published poems, so it updates itself.
- **Text.** One `<p>` per paragraph of the note, set in mono, with
  whitespace kept.
- **Footer.** A `CatalogueBar` footer with
  "© Pete Lyons · All rights reserved" and a magenta dot.
- **Metadata.** `metadata.title` is "About · psuedocod".

### Links

- **Landing header.** An "About" link sits before the Catalogue link, styled
  the same way.
- **Register footer.** An "About" link sits opposite the © line.

### Tooling

- **`listNotes`.** Drops "About the site.md", so `import --all` and
  `check`'s "New" list never see it.
- **`checkNotes`.** Compares the note with the about snapshot:
  - **Edited:** reported under Edited with the slug `about`.
  - **Note gone:** reported under Missing.
- **`poems:accept about`.** Refreshes the about snapshot.

## Left to the builder

- How to share code between the poem paths and the about path in
  check and accept.
- How the label block lays out on narrow screens.
- Test shape, following the existing Vitest and Testing Library patterns.
