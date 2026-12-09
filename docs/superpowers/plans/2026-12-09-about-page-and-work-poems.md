# About Page and Work Poems Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** This update does two things:
- Adds a `/about` page built from Pete's "About the site" Obsidian note, kept
  in step with that note by the poem tools.
- Publishes 12 work poems.

**Architecture:**
- **New module.** `src/lib/poems/about.ts` owns the about text: its note
  name, its repo copy (`content/about.md`), its snapshot
  (`content/.source/about.md`), and loading and accepting it.
- **Existing tools.** `listNotes` stops treating the note as a poem, and
  `checkNotes` gains an optional about-folder argument so it reports the
  note's edits and deletion.
- **The page.** It is a static server component, like the register.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind 4, TypeScript, Vitest 4 with Testing Library, plain-node CLI (type stripping, `.ts` imports).

**Spec:** `docs/superpowers/specs/2026-12-09-about-page-and-work-poems-design.md`

## Global Constraints

- **The Obsidian folder is read-only.** No code path writes to `POEMS_SOURCE`.
- **Note name and slug.** The note's filename is exactly
  `About the site.md`, and its slug in the tools is `about`.
- **Page text.** The site shows Pete's note word for word, internal double
  spaces included. The only change is in the site copy: "Psuedocod, like the
  poems it contains, unites his love of the ocean with his work life."
- **Snapshot.** `content/.source/about.md` stays a byte copy of the note.
- **Page copy:**

  | Element | Text |
  |---|---|
  | Header | "Collector's note" |
  | Back link | "← psuedocod" |
  | Title | "About" |
  | Labels | Collector Pete Lyons · Range Massachusetts · Specimens `N`, written across many years |
  | Footer | "© Pete Lyons · All rights reserved" |
  | `metadata.title` | "About · psuedocod" |
- **Nothing beyond the note.** The page names no one else and adds nothing
  the note doesn't say.
- **Code style.** Files under `src/lib/poems/` use relative `.ts` imports,
  because the CLI imports them. App files use `@/` imports.

## Review Focus

1. **About note edited after accept.** `poems:check` lists it under Edited
   with slug `about` and a diff. (Task 1.)
2. **About note renamed or deleted.** `poems:check` lists `about` under
   Missing, and never lists the note as New. (Task 1.)
3. **`poems:import --all` with the note present.** It imports no "about-the-site"
   poem. (Task 1.)
4. **Blank lines in `content/about.md`.** Leading, trailing or doubled blank
   lines produce no empty paragraphs, and internal double spaces survive.
   (Task 2.)
5. **`poems:accept about` before `content/about.md` exists.** It fails with
   a clear one-line error and writes nothing. (Task 1.)

---

### Task 1: About-note tooling

**Files:**
- Create: `src/lib/poems/about.ts`
- Create: `src/lib/poems/about.test.ts`
- Modify: `src/lib/poems/importer.ts`. In `listNotes`, exclude
  `ABOUT_NOTE`.
- Modify: `src/lib/poems/check.ts`:
  - Add the third parameter.
  - Change the Edited instruction line.
- Modify: `scripts/poems.ts`:
  - `accept about` → `acceptAbout`.
  - `check` passes `CONTENT_DIR`.
  - Update the header comment and `USAGE`.
- Test: `src/lib/poems/importer.test.ts`, `src/lib/poems/check.test.ts`

**Interfaces:**
- Produces, in `about.ts`:
  ```ts
  export const ABOUT_NOTE = "About the site.md";
  export const ABOUT_SLUG = "about";
  export function aboutDir(): string; // process.env.ABOUT_DIR ?? path.join(process.cwd(), "content")
  export function acceptAbout(sourceDir: string, dir: string): void;
  ```
- Produces, in `check.ts`:
  `checkNotes(sourceDir: string, poemsDir: string, aboutDir?: string): CheckReport`.
  This is the existing shape with an extra parameter. About results use
  slug `about` and source `ABOUT_NOTE`, and are reported with
  `published: true`.
- `about.ts` must not import `importer.ts` or `check.ts`. Both of those
  import `about.ts`.

- [ ] **Step 1: Write the failing tests**

  The setup gives `src` a note named `About the site.md` and gives `dir` an
  `about.md` (`writePoemDir({"about.md": "---\nsource: \"About the site.md\"\n---\nHello.\n"})`).

  - `about.test.ts`:
    - **`acceptAbout copies the note to .source/about.md byte for byte`.**
      After the call, `.source/about.md` equals the note's bytes.
    - **`acceptAbout refuses when about.md is missing`.** Calling it with an
      empty `dir` throws `/no about page/`, and `dir/.source` does not exist
      afterwards.
    - **`acceptAbout refuses when the note is missing`.** It throws
      `"source note missing: About the site.md"`.
  - `importer.test.ts`:
    - **`listNotes leaves out the about note`.** A folder holding
      `A.md` and `About the site.md` gives `["A.md"]`.
    - **`importAll does not import the about note`.** No
      `about-the-site.md` appears in the poems folder.
  - `check.test.ts`, using `setup()` plus an about folder that has been
    accepted:
    - **`reports nothing for an unchanged about note`.** The report equals
      `{ edited: [], new: [], missing: [] }`.
    - **`reports an edited about note under the about slug`.** After the
      note text changes, `edited[0]` matches
      `{ slug: "about", source: "About the site.md", published: true }`
      and its `diff` contains the changed line.
    - **`reports a deleted about note as missing`.** `missing` contains
      `{ slug: "about", source: "About the site.md" }`.
    - **`never lists the about note as new, even without an about folder`.**
      Calling `checkNotes(src, poems)` with no third argument leaves `new`
      without `About the site.md`.
    - **`formatReport names the about copy in the Edited instructions`.**
      The output contains `content/about.md`.

- [ ] **Step 2: Run them and watch them fail**

  Run: `pnpm vitest run src/lib/poems/about.test.ts src/lib/poems/importer.test.ts src/lib/poems/check.test.ts`

  Expected: FAIL. `about.ts` doesn't exist yet, and the new importer and
  check cases fail their assertions.

- [ ] **Step 3: Implement**

  - **`listNotes`.** Filter out `ABOUT_NOTE`.
  - **`checkNotes`.** When `aboutDir` is given and `aboutDir/about.md`
    exists:
    - Note missing: push to `missing`.
    - Note differs from `aboutDir/.source/about.md`: push to `edited`, with
      the same diff call the poems use, labelled
      `snapshot/about.md` → `obsidian/About the site.md`.

    Pull the shared byte-compare-and-diff into one local helper rather than
    duplicating it.
  - **`formatReport`.** The Edited line becomes
    `Apply each change to its repo copy by hand (content/poems/<slug>.md, or content/about.md for about), then run: pnpm poems:accept <slug>`.
    Update any existing assertion on the old line.
  - **`acceptAbout`:**
    1. Throw `no about page at <dir>/about.md` if `about.md` is missing.
    2. Throw `source note missing: About the site.md` if the note is missing.
    3. Otherwise create `.source` and copy the note.
  - **CLI.**
    - Add `CONTENT_DIR = path.join(import.meta.dirname, "..", "content")`.
    - `accept about` calls `acceptAbout(src, CONTENT_DIR)` and prints
      `Accepted about: snapshot refreshed.`.
    - `check` calls `checkNotes(src, POEMS_DIR, CONTENT_DIR)`.

- [ ] **Step 4: Run the tests and the suite**

  Run: `pnpm vitest run src/lib/poems` and then `pnpm test`.

  Expected: all pass.

- [ ] **Step 5: Commit**

  ```bash
  git add src/lib/poems/about.ts src/lib/poems/about.test.ts src/lib/poems/importer.ts src/lib/poems/importer.test.ts src/lib/poems/check.ts src/lib/poems/check.test.ts scripts/poems.ts
  git commit -m "feat(poems): track the About note beside the poems"
  ```

### Task 2: The about text and the `/about` page

**Files:**
- Modify: `src/lib/poems/about.ts`. Add `loadAbout`.
- Create: `content/about.md`. Write it by hand.
- Create: `content/.source/about.md`. It is produced by
  `pnpm poems:accept about`.
- Create: `src/app/about/page.tsx` and `src/app/about/page.test.tsx`
- Test: `src/lib/poems/about.test.ts`

**Interfaces:**
- Consumes, from Task 1: `ABOUT_NOTE`, `aboutDir()`, and
  `pnpm poems:accept about`.
- Consumes: `loadPoems()` from `@/lib/poems/load` for the count, and
  `CatalogueBar` from `@/components/catalogue-bar`.
- Produces: `export function loadAbout(dir: string = aboutDir()): string[]`.
  It returns one string per paragraph.
- Produces: the route `/about`. Task 3 links to it.

- [ ] **Step 1: Write the failing tests**

  - `about.test.ts`:
    - **`loadAbout splits the body into paragraphs`.** A body of
      `"\nOne.  Two.\n\n\nThree.  \n\n"` gives `["One.  Two.", "Three."]`.
      There are no empty entries, internal double spaces are kept, and
      trailing whitespace is dropped.
  - `src/app/about/page.test.tsx`. Set `ABOUT_DIR` and `POEMS_DIR` to temp
    folders and restore them in `afterEach`.
    - **Heading.** It renders a heading named `About`.
    - **Paragraphs.** It renders each paragraph as its own `<p>`, and the
      second paragraph's `textContent` keeps its double space.
    - **Label block.** It shows Collector "Pete Lyons", Range
      "Massachusetts", and Specimens "2, written across many years". The
      test uses two published poems and one draft.
    - **Back link.** It has a "← psuedocod" link to `/`.
    - **Footer.** It shows "© Pete Lyons · All rights reserved".
    - **Title.** `metadata.title` is `"About · psuedocod"`.

- [ ] **Step 2: Run them and watch them fail**

  Run: `pnpm vitest run src/lib/poems/about.test.ts src/app/about`

  Expected: FAIL. `loadAbout` and the page don't exist yet.

- [ ] **Step 3: Implement `loadAbout` and the page**

  - **`loadAbout`.** Parse `dir/about.md` with `parseFrontmatter`. Split the
    body on runs of blank lines, `trimEnd` each piece, and drop the empty
    ones.
  - **The page.** Follow the register's layout:
    - `main.cod-ground` holds a header `CatalogueBar` with "Collector's note"
      and a `Link` "← psuedocod", styled like the register's back link.
    - The body is `max-w-3xl`:
      - an `h1` "About" in `font-display`;
      - a `dl` label block with uppercase tracked `dt` labels;
      - the paragraphs as `<p className="whitespace-pre-wrap">` in mono.
    - The footer `CatalogueBar` holds the © text and a magenta dot
      (`size-1.5 rounded-full bg-cod-magenta`, `aria-hidden`).
    - Narrow-screen layout of the `dl` is the builder's call. It must not
      overflow at 500px.

- [ ] **Step 4: Write the about text and take its snapshot**

  1. Write `content/about.md` with front matter `source: "About the site.md"`
     and this body. Keep the double spaces exactly, drop the note's leading
     blank line and trailing spaces, and end with a single newline:

     ```
     This place is a pet project of Pete Lyons.

     Pete lives in Massachusetts with his wife and dog.  He grew up in a town on the coast and studied marine science in college.  He currently works as a software engineer.

     Psuedocod, like the poems it contains, unites his love of the ocean with his work life.

     These poems were written across many years.
     ```

  2. Run: `pnpm poems:accept about`, then `pnpm poems:check`.

     Expected:
     - `Accepted about: snapshot refreshed.`
     - The check output does not mention `About the site.md` or `about`.
       The New list may be empty.
     - `cmp "$POEMS_SOURCE/About the site.md" content/.source/about.md`
       exits 0.

- [ ] **Step 5: Run the tests and the suite**

  Run: `pnpm vitest run src/lib/poems/about.test.ts src/app/about` and then `pnpm test`.

  Expected: all pass.

- [ ] **Step 6: Commit**

  ```bash
  git add src/lib/poems/about.ts src/lib/poems/about.test.ts src/app/about content/about.md content/.source/about.md
  git commit -m "feat(about): add the collector's note page"
  ```

### Task 3: Links to the about page

**Files:**
- Modify: `src/app/page.tsx`. Add an "About" link in the header, before the
  Catalogue link.
- Modify: `src/app/catalogue/page.tsx`. Add an "About" link in the footer,
  opposite the © text.
- Test: `src/app/page.test.tsx`, `src/app/catalogue/page.test.tsx`

**Interfaces:**
- Consumes, from Task 2: the route `/about`.

- [ ] **Step 1: Write the failing tests**

  - **`Home links to the about page`.** `getByRole("link", { name: "About" })`
    has `href` `/about`. The link shows even when no poems are published.
  - **`CataloguePage links to the about page from its footer`.** The same
    query, scoped with `within` to the `contentinfo` landmark.

- [ ] **Step 2: Run them and watch them fail**

  Run: `pnpm vitest run src/app/page.test.tsx src/app/catalogue/page.test.tsx`

  Expected: FAIL. No "About" link is found.

- [ ] **Step 3: Add the links**

  - **Landing page.** Use the same classes as the Catalogue link
    (`whitespace-nowrap text-cod-bone underline …`).
  - **Register.** Use `hover:text-cod-bone`, like its "← psuedocod" link.

- [ ] **Step 4: Run the suite**

  Run: `pnpm test`

  Expected: all pass.

- [ ] **Step 5: Commit**

  ```bash
  git add src/app/page.tsx src/app/page.test.tsx src/app/catalogue/page.tsx src/app/catalogue/page.test.tsx
  git commit -m "feat(about): link the about page from the landing header and register"
  ```

### Task 4: Publish the work poems and verify the whole site

**Files:**
- Modify: `published: false` becomes `published: true` in exactly these 12
  files under `content/poems/`:
  - `a-better-poem.md`
  - `brain-pudding.md`
  - `anger-window.md`
  - `modern-life.md`
  - `chopped-philosophy.md`
  - `flaming-piglett.md`
  - `owner-of-the-now.md`
  - `fox-news.md`
  - `sanity-salinated.md`
  - `wonderful-person.md`
  - `coronavirus.md`
  - `virus-meat.md`

  `desk.md`, `craving-drink.md` and `quirky.md` stay drafts.

- [ ] **Step 1: Flip the 12 flags**

  Then run:
  `grep -l '^published: true' content/poems/*.md | wc -l`

  Expected: `22`.

  Also run:
  `grep -l '^published: true' content/poems/{desk,craving-drink,quirky}.md`

  Expected: no output.

- [ ] **Step 2: Run the full checks**

  Run: `pnpm test && pnpm typecheck && pnpm lint && pnpm poems:check`. Then
  run `pnpm build` with `zrun`.

  Expected:
  - All four checks pass.
  - `poems:check` says nothing changed.
  - The build lists `/about` and 22 `/catalogue/[slug]` pages.

- [ ] **Step 3: Walk the site in dev**

  Check these:
  - **`/about`:** at desktop width and at 500px. The label block doesn't
    overflow, and the double spaces show.
  - **`/catalogue`:** "Catalogue · 22 specimens", the order runs 004
    Geology, 006 A Better Poem, 007 …, and the footer has an About link.
  - **`/`:** the About link sits beside the Catalogue link.
  - **`/catalogue/desk`:** 404.

- [ ] **Step 4: Commit**

  ```bash
  git add content/poems
  git commit -m "content: publish twelve work poems"
  ```
