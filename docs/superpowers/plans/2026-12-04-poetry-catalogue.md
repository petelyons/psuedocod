# psuedocod Poetry Catalogue Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a quiet catalogue of Pete's poems behind the psuedocod landing page: a register, one themed page per published poem, and local tooling to import notes from Obsidian and report when they change.

**Architecture:** Poems are Markdown files with a small frontmatter label in `content/poems/`, with verbatim snapshots of their source notes in `content/poems/.source/`. A loader in `src/lib/poems/` reads and validates them at build time. Next.js App Router pages render `/catalogue` and `/catalogue/[slug]`, and the poem pages are prebuilt. A thin Node CLI (`scripts/poems.ts`, run with Node 24's built-in type stripping) wraps tested library functions for import, accept and check.

**Tech Stack:** Next.js 16.3 App Router, React 19, Tailwind 4, TypeScript, Vitest + Testing Library, pnpm, Node 24. One new devDependency: `diff` (jsdiff), for the check report.

**Spec:** `docs/superpowers/specs/2026-12-04-poetry-catalogue-design.md`. Approved mockups (local, not committed): `.superpowers/brainstorm/39743-1796407290/content/theme-plates.html` (the three themes), `real-poems.html` (the same themes with six real poems, the nav bar and an inscription; approved 2026-12-08) and `exploring.html` (option A, the register and the landing link).

## Global Constraints

- Never write to the Obsidian folder. Every tool only reads `POEMS_SOURCE`.
- Never change a poem's wording, punctuation, spelling or line breaks. Code cleanup is limited to: removing a repeated title line, normalising blank lines and line endings, and trimming trailing whitespace.
- Nothing on the site names a theme. The words "work", "stress", "water", "nature", "life", "love" and "wife" never appear as labels; theme only shows as accent colour and page treatment.
- Only `published: true` poems appear anywhere: the register, poem routes, previous/next links, and the landing count.
- Theme keys are exactly `work` | `water` | `love`. Accents: work → `cod-amber`, water → `cod-cyan`, love → `cod-magenta`.
- Per-theme constants: work = *Gadus deadlinus* / `8 hrs`; water = *Gadus fluvialis* / `40 fathoms`; love = *Gadus amatus* / `2 cups`. The work page shows a fixed `09:14` timestamp.
- The fish is Specimen 001, so poem specimen numbers are integers ≥ 2 and display zero-padded to 3 digits.
- URLs: `/catalogue` and `/catalogue/<slug>`. The slug is the filename without `.md`.
- Copy: landing link `Catalogue · N specimens` (`1 specimen` singular). Register bar `Catalogue · N specimens`. Copyright `© Pete Lyons · All rights reserved`. Page titles `<Poem title> · psuedocod` and `Catalogue · psuedocod`.
- Keep the existing visual language: Bodoni Moda for display, IBM Plex Mono for apparatus, the `cod-*` colour tokens, uppercase tracked catalogue bars, and no motion under `prefers-reduced-motion`.
- Read `node_modules/next/dist/docs/` before writing route code (per `AGENTS.md`). Type pages with `PageProps<'/catalogue/[slug]'>`. `params` is a Promise.
- Files under `src/lib/poems/` that the CLI imports (`frontmatter.ts`, `slug.ts`, `cleanup.ts`, `importer.ts`, `check.ts`) use relative imports with explicit `.ts` extensions and `import type` for types, with no enums or namespaces, so plain `node` can run them.
- Work on a branch `poetry-catalogue`, not `main`.

## Review Focus

1. **No published poems** (the first deploy, before Pete approves anything): the landing page shows no catalogue link, and `/catalogue` renders an empty register without crashing. Pinned in Tasks 4 and 5.
2. **One published poem:** the copy reads `1 specimen`, and the poem page shows neither a previous nor a next link. Pinned in Tasks 1 and 3.
3. **A URL for a draft or a made-up slug:** returns a 404 and never renders a draft. Pinned in Task 3.
4. **Asterisks and markup-like text that aren't emphasis** (`5 * 3 * 2`, a lone `*`, `<b>`, `&`): rendered literally. Pinned in Task 2.
5. **Messy notes folder** (`.DS_Store`, subfolders, non-`.md` files, a note renamed in Obsidian, `POEMS_SOURCE` unset or wrong): the check ignores junk, reports a rename as one missing plus one new, and a bad env var gives a clear one-line error and exit 1. Pinned in Tasks 6 and 7.

---

### Task 1: Poem model and loader

**Files:**
- Create: `src/lib/poems/types.ts`, `src/lib/poems/frontmatter.ts`, `src/lib/poems/slug.ts`, `src/lib/poems/format.ts`, `src/lib/poems/themes.ts`, `src/lib/poems/load.ts`, `src/lib/poems/test-helpers.ts`, `content/poems/.gitkeep`
- Modify: `tsconfig.json` (add `"allowImportingTsExtensions": true`), `.gitignore` (add `.superpowers/`)
- Test: `src/lib/poems/frontmatter.test.ts`, `src/lib/poems/slug.test.ts`, `src/lib/poems/load.test.ts`

**Interfaces:**
- Produces:
  - `type Theme = "work" | "water" | "love"`
  - `interface Poem { slug: string; title: string; specimen: number; theme: Theme; habitat: string; source: string; inscription?: string; body: string }`
  - `parseFrontmatter(text: string): { data: Record<string, string>; body: string }`
  - `serializeFrontmatter(data: Record<string, string | number | boolean>, body: string): string`
  - `slugify(title: string): string`
  - `formatSpecimen(n: number): string` (`22` → `"022"`), `specimenCount(n: number): string` (`"1 specimen"`, `"3 specimens"`)
  - `THEMES: Record<Theme, { binomial: string; scaleUnit: string }>`
  - `poemsDir(): string`: `process.env.POEMS_DIR ?? path.join(process.cwd(), "content/poems")`
  - `loadPoems(dir?: string): Poem[]`: published only, specimen descending
  - `getPoem(slug: string, dir?: string): Poem | undefined`
  - `getNeighbours(slug: string, dir?: string): { previous?: Poem; next?: Poem }`: previous is the next-lower specimen number, next is the next-higher
  - `class PoemValidationError extends Error`
  - Test helper: `writePoemDir(files: Record<string, string>): string` writes files into a fresh `mkdtemp` dir and returns its path; `poemFile(fields: Record<string, string | number | boolean>, body?: string): string` builds a file's text with `serializeFrontmatter`.

- [ ] **Step 1: Create the branch**

Run: `git switch -c poetry-catalogue`

- [ ] **Step 2: Write the failing tests**

`frontmatter.test.ts`:
```ts
it("parses quoted and bare values and returns the body", () => {
  const { data, body } = parseFrontmatter('---\ntitle: "Slack Tide: Ebb"\npublished: true\nspecimen: 22\n---\nline one\n');
  expect(data).toEqual({ title: "Slack Tide: Ebb", published: "true", specimen: "22" });
  expect(body).toBe("line one\n");
});
it("treats a file without frontmatter as all body", () => {
  expect(parseFrontmatter("just a line\n")).toEqual({ data: {}, body: "just a line\n" });
});
it("round-trips through serialize", () => {
  const text = serializeFrontmatter({ title: 'He said "no": twice', published: false, specimen: 3 }, "a\n");
  expect(parseFrontmatter(text)).toEqual({ data: { title: 'He said "no": twice', published: "false", specimen: "3" }, body: "a\n" });
});
```
Format: `key: value` per line. Strings serialize with `JSON.stringify`. Booleans and numbers serialize bare. On parse, a value wrapped in double quotes is `JSON.parse`d; anything else is trimmed and kept as a string. Empty values are allowed (`habitat:` gives `""`).

`slug.test.ts`:
```ts
expect(slugify("Kitchen, 6 a.m.")).toBe("kitchen-6-a-m");
expect(slugify("LIKE A BEAR")).toBe("like-a-bear");
expect(slugify("Café  Noir!")).toBe("cafe-noir");
```

`load.test.ts`: build dirs with `writePoemDir`. The valid fixture has published poems with specimens 14 (`work`, habitat `fluorescent`), 22 (`water`, `tidal`, title `Slack Tide`) and 31 (`love`, `shared`), plus a draft `draft-poem.md` (`published: false`, empty theme and habitat).
```ts
it("returns only published poems, highest specimen first, slug from filename", () => {
  expect(loadPoems(dir).map((p) => [p.slug, p.specimen])).toEqual([["kitchen", 31], ["slack-tide", 22], ["standup", 14]]);
});
it("ignores drafts with incomplete fields", () => { expect(() => loadPoems(dir)).not.toThrow(); });
it("ignores the .source folder", () => { /* dir with .source/slack-tide.md present */ });
it("returns [] for an empty dir", () => { expect(loadPoems(writePoemDir({}))).toEqual([]); });
it("rejects a duplicate specimen, naming both files", () => {
  expect(() => loadPoems(dup)).toThrow(/duplicate specimen 14.*a\.md.*b\.md/);
});
it("rejects a missing field on a published poem", () => { expect(() => loadPoems(d)).toThrow(/missing-habitat\.md.*habitat/); });
it("rejects an unknown theme", () => { expect(() => loadPoems(d)).toThrow(/theme "sea"/); });
it("rejects specimen 1, which is the fish", () => { expect(() => loadPoems(d)).toThrow(/specimen must be 2 or higher/); });
it("finds poems and neighbours by slug", () => {
  expect(getPoem("draft-poem", dir)).toBeUndefined();
  const n = getNeighbours("slack-tide", dir);
  expect([n.previous?.specimen, n.next?.specimen]).toEqual([14, 31]);
  expect(getNeighbours("kitchen", dir).next).toBeUndefined();
});
it("formats", () => {
  expect(formatSpecimen(2)).toBe("002");
  expect([specimenCount(0), specimenCount(1), specimenCount(3)]).toEqual(["0 specimens", "1 specimen", "3 specimens"]);
});
```
All fixture poem text is placeholder, never Pete's poems.

- [ ] **Step 3: Run the tests to verify they fail**

Run: `pnpm test src/lib/poems`
Expected: FAIL, modules not found.

- [ ] **Step 4: Implement the modules listed under Interfaces**

`loadPoems` reads `*.md` directly in `dir` (not subfolders), parses each file, and keeps `published === "true"`. Required for published poems: `title`, `specimen`, `theme`, `habitat`, `source`. It throws `PoemValidationError` with the filename in the message. Reads are synchronous (`readFileSync`), since this only runs at build time. Add `content/poems/.gitkeep`, the `tsconfig.json` option, and `.superpowers/` to `.gitignore`.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `pnpm test src/lib/poems && pnpm typecheck`
Expected: PASS, no type errors.

- [ ] **Step 6: Commit**

```bash
git add src/lib/poems content/poems/.gitkeep tsconfig.json .gitignore docs/superpowers
git commit -m "feat(poems): add poem model, frontmatter and validated loader"
```

---

### Task 2: Poem body rendering

**Files:**
- Create: `src/lib/poems/stanzas.ts`, `src/components/poem-body.tsx`
- Test: `src/lib/poems/stanzas.test.ts`, `src/components/poem-body.test.tsx`

**Interfaces:**
- Consumes: `Poem["body"]` (string).
- Produces:
  - `toStanzas(body: string): string[][]`
  - `hasOwnIndent(body: string): boolean`: true if any non-blank line starts with whitespace
  - `<PoemBody body={string} />`: renders `<div data-poem data-swell="on|off">` containing one `<p data-stanza>` per stanza, each line in a `<span data-line>`. `data-swell="off"` when `hasOwnIndent`.

- [ ] **Step 1: Write the failing tests**

```ts
expect(toStanzas("a\nb\n\nc\n")).toEqual([["a", "b"], ["c"]]);
expect(toStanzas("  indented\nflush")).toEqual([["  indented", "flush"]]);
expect(hasOwnIndent("a\n  b")).toBe(true);
```
```tsx
it("renders deliberate emphasis", () => {
  render(<PoemBody body={"a *soft* word\n**loud**"} />);
  expect(screen.getByText("soft").tagName).toBe("EM");
  expect(screen.getByText("loud").tagName).toBe("STRONG");
});
it("renders non-emphasis asterisks and markup literally", () => {
  const { container } = render(<PoemBody body={"5 * 3 * 2\n*\n<b>bold</b> & co"} />);
  expect(container).toHaveTextContent("5 * 3 * 2");
  expect(container.querySelector("b")).toBeNull();
  expect(container).toHaveTextContent("<b>bold</b> & co");
});
it("turns the water swell off for poems with their own indentation", () => {
  const { container } = render(<PoemBody body={"a\n  b"} />);
  expect(container.querySelector("[data-poem]")).toHaveAttribute("data-swell", "off");
});
it("keeps leading whitespace", () => { /* "  b" line's textContent starts with two spaces */ });
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm test src/lib/poems/stanzas src/components/poem-body`
Expected: FAIL.

- [ ] **Step 3: Implement**

Emphasis: `**x**` becomes `<strong>` and `*x*` becomes `<em>`, but only when the inner text starts and ends with a non-space character: `/\*\*(\S(?:.*?\S)?)\*\*|\*(\S(?:.*?\S)?)\*/g`. Everything else is a React text node. Never use `dangerouslySetInnerHTML`. Lines use `white-space: pre-wrap` with a hanging indent (`padding-left: 1.5em; text-indent: -1.5em`), so wrapped continuations sit indented on narrow screens.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `pnpm test src/lib/poems/stanzas src/components/poem-body`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/poems/stanzas* src/components
git commit -m "feat(poems): render stanzas with deliberate emphasis only"
```

---

### Task 3: Poem page with the three theme treatments

**Files:**
- Create: `src/app/catalogue/[slug]/page.tsx`, `src/components/catalogue-bar.tsx`
- Modify: `src/app/globals.css` (theme styles)
- Test: `src/app/catalogue/[slug]/page.test.tsx`

**Interfaces:**
- Consumes: `loadPoems`, `getPoem`, `getNeighbours`, `THEMES`, `formatSpecimen` (Task 1); `PoemBody` (Task 2).
- Produces:
  - `<CatalogueBar as?: "header" | "footer">{children}</CatalogueBar>`: the uppercase tracked bar used on the landing page (`border-cod-bone/15`, `text-[0.6875rem]`, `tracking-[0.22em]`), reused by Task 4.
  - Route exports: `default async function PoemPage(props: PageProps<'/catalogue/[slug]'>)`, `generateStaticParams(): { slug: string }[]`, `dynamicParams = false`, `generateMetadata(props): Promise<Metadata>`.

- [ ] **Step 1: Write the failing tests**

Set `process.env.POEMS_DIR` in `beforeAll` to a `writePoemDir` fixture: the three poems from Task 1, one with `inscription: "for the kitchen table"`, plus a draft. Render with `render(await PoemPage({ params: Promise.resolve({ slug }) } as PageProps<'/catalogue/[slug]'>))`.
```tsx
it("renders the plate for a water poem", async () => {
  await renderPoem("slack-tide");
  expect(screen.getByRole("heading", { name: "Slack Tide" })).toBeInTheDocument();
  expect(screen.getByText(/Specimen 022/)).toBeInTheDocument();
  expect(screen.getByText("Habitat: tidal")).toBeInTheDocument();
  expect(screen.getByText("Gadus fluvialis")).toBeInTheDocument();
  expect(screen.getByText("40 fathoms")).toBeInTheDocument();
  expect(document.querySelector("[data-theme]")).toHaveAttribute("data-theme", "water");
  expect(screen.queryByText(/\b(water|nature|life|work|stress|love|wife)\b/i)).toBeNull();
});
it("links previous, next and the register", async () => {
  await renderPoem("slack-tide");
  expect(screen.getByRole("link", { name: "← 014" })).toHaveAttribute("href", "/catalogue/standup");
  expect(screen.getByRole("link", { name: "031 →" })).toHaveAttribute("href", "/catalogue/kitchen");
  expect(screen.getByRole("link", { name: "Catalogue" })).toHaveAttribute("href", "/catalogue");
});
it("omits next on the highest specimen", async () => { await renderPoem("kitchen"); expect(screen.queryByRole("link", { name: /→$/ })).toBeNull(); });
it("shows the inscription", async () => { /* getByText("for the kitchen table") */ });
it("shows the work timestamp", async () => { await renderPoem("standup"); expect(screen.getByText("09:14")).toBeInTheDocument(); });
it("404s for drafts and unknown slugs", async () => {
  await expect(PoemPage(propsFor("draft-poem"))).rejects.toThrow();
  await expect(PoemPage(propsFor("nope"))).rejects.toThrow();
});
it("prebuilds only published poems", () => {
  expect(generateStaticParams()).toEqual([{ slug: "kitchen" }, { slug: "slack-tide" }, { slug: "standup" }]);
  expect(dynamicParams).toBe(false);
});
it("titles the page", async () => { expect((await generateMetadata(propsFor("slack-tide"))).title).toBe("Slack Tide · psuedocod"); });
```
Fixture habitats and titles must not contain the theme words, or the theme-label assertion is meaningless.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm test src/app/catalogue/\\[slug\\]`
Expected: FAIL.

- [ ] **Step 3: Implement the page and theme CSS**

The page uses `notFound()` from `next/navigation` for a missing slug. Layout: a full-height page on the landing page's deep-water ground, which follows the reference mockups.
- **Header bar:** `Specimen NNN · <habitat>`, with an accent-coloured dot.
- **Main:** Bodoni title, then `Habitat: <habitat>` in the accent colour, then `PoemBody`, then the inscription as a small italic line.
- **Footer bar:** the scale bar in the accent colour with the theme's unit, and the binomial in Bodoni italic.
- **Nav:** a final bar, `← NNN` · `Catalogue` · `NNN →`.

The root element carries `data-theme`. In `globals.css`, `[data-theme]` sets `--accent` and the ground. Port the three treatments from `theme-plates.html`:
- **work:** flat `#0b0d1c` ground; amber ruled lines aligned to the poem's line height; IBM Plex Mono body; `09:14` in amber at 50% opacity, top right.
- **water:** gradient `#102a5a` → `cod-deep` → `cod-abyss`; low cyan glow; Bodoni body with ~2.05 line height; swell indents of 0 / 1.2em / 2em / 1em, cycling per line within each stanza, applied only when `[data-swell="on"]`.
- **love:** radial bloom `#2a1240` → `cod-abyss`; magenta glow behind the text; Bodoni italic, centred.

Use at most a short entry fade, disabled under `prefers-reduced-motion`.

- [ ] **Step 4: Run the tests, typecheck and build**

Run: `pnpm test && pnpm typecheck && pnpm lint && pnpm build`
Expected: all pass. The build succeeding also confirms that `.ts`-extension imports work under Next.

- [ ] **Step 5: Look at all three themes**

Add three temporary placeholder poems to `content/poems/`, one per theme, published. Run `pnpm dev` and compare `/catalogue/<slug>` for each against `real-poems.html` at desktop and phone widths. Delete the placeholders before committing.

- [ ] **Step 6: Commit**

```bash
git add src/app/catalogue src/components/catalogue-bar.tsx src/app/globals.css
git commit -m "feat(poems): poem pages with work, water and love treatments"
```

---

### Task 4: The register

**Files:**
- Create: `src/app/catalogue/page.tsx`
- Test: `src/app/catalogue/page.test.tsx`

**Interfaces:**
- Consumes: `loadPoems`, `formatSpecimen`, `specimenCount` (Task 1); `CatalogueBar` (Task 3).
- Produces: `default function CataloguePage()`, `metadata = { title: "Catalogue · psuedocod" }`.

- [ ] **Step 1: Write the failing tests**

```tsx
it("lists published poems, highest specimen first, each linking to its page", () => {
  render(<CataloguePage />);
  const links = screen.getAllByRole("link", { name: /^\d{3}/ });
  expect(links.map((l) => l.getAttribute("href"))).toEqual(["/catalogue/kitchen", "/catalogue/slack-tide", "/catalogue/standup"]);
  expect(screen.getByText("Catalogue · 3 specimens")).toBeInTheDocument();
  expect(screen.getByText("© Pete Lyons · All rights reserved")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /psuedocod/ })).toHaveAttribute("href", "/");
});
it("renders an empty register without crashing", () => { /* POEMS_DIR = empty dir → "Catalogue · 0 specimens", no row links */ });
it("uses the singular for one poem", () => { /* "Catalogue · 1 specimen" */ });
```
Each row is one link, with an accessible name starting with the zero-padded number. It contains the number, an `aria-hidden` dot in the theme accent, the title in Bodoni, and the habitat in small tracked caps.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm test src/app/catalogue/page`
Expected: FAIL.

- [ ] **Step 3: Implement `CataloguePage`**

Follow option A in `exploring.html`: a header bar with `Catalogue · N specimens` and `← psuedocod`, then the rows, then a footer bar carrying the copyright line.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `pnpm test src/app/catalogue`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/catalogue/page.tsx src/app/catalogue/page.test.tsx
git commit -m "feat(poems): add the catalogue register"
```

---

### Task 5: Landing page door

**Files:**
- Modify: `src/app/page.tsx` (header, lines 8–13)
- Test: `src/app/page.test.tsx`

**Interfaces:**
- Consumes: `loadPoems`, `specimenCount` (Task 1).

- [ ] **Step 1: Write the failing tests**

```tsx
it("links to the catalogue with the published count", () => {
  process.env.POEMS_DIR = threePublished;
  render(<Home />);
  expect(screen.getByRole("link", { name: "Catalogue · 3 specimens" })).toHaveAttribute("href", "/catalogue");
});
it("shows no catalogue link when nothing is published", () => {
  process.env.POEMS_DIR = writePoemDir({});
  render(<Home />);
  expect(screen.queryByRole("link", { name: /catalogue/i })).toBeNull();
});
```
Restore `POEMS_DIR` in `afterEach`. The two existing tests must keep passing.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm test src/app/page`
Expected: the two new tests FAIL.

- [ ] **Step 3: Implement**

Put the link on the right side of the header next to the existing magenta dot, as a `next/link`. The text is `cod-bone` with a thin underline. Nothing else on the landing page changes.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `pnpm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/page.tsx src/app/page.test.tsx
git commit -m "feat(poems): add the catalogue link to the landing header"
```

---

### Task 6: Import and accept tooling

**Files:**
- Create: `src/lib/poems/cleanup.ts`, `src/lib/poems/importer.ts`, `scripts/poems.ts`
- Modify: `package.json` (scripts)
- Test: `src/lib/poems/cleanup.test.ts`, `src/lib/poems/importer.test.ts`

**Interfaces:**
- Consumes: `parseFrontmatter`, `serializeFrontmatter`, `slugify` (Task 1).
- Produces:
  - `cleanupNote(raw: string, title: string): { body: string; flags: string[] }`
  - `titleFromFilename(filename: string): { title: string; flags: string[] }`
  - `importNote(sourceDir: string, poemsDir: string, filename: string): { slug: string; flags: string[] }`
  - `importAll(sourceDir: string, poemsDir: string): { slug: string; filename: string; flags: string[] }[]`
  - `acceptNote(sourceDir: string, poemsDir: string, slug: string): void`
  - `listNotes(sourceDir: string): string[]`: `*.md` files directly in the folder; skips dotfiles, subfolders and other extensions
  - `knownSources(poemsDir: string): Map<string, string>`: source filename → slug, for every repo poem, published or not
  - CLI: `pnpm poems:import "<Note.md>"`, `pnpm poems:import --all`, `pnpm poems:accept <slug>`

- [ ] **Step 1: Write the failing tests**

`cleanup.test.ts`:
```ts
expect(cleanupNote("Slack Tide\n\nline\n", "Slack Tide").body).toBe("line\n");
expect(cleanupNote("**Slack Tide**\nline", "Slack Tide").body).toBe("line\n");
expect(cleanupNote("\n\nSLACK TIDE\nline", "Slack Tide").body).toBe("line\n");
expect(cleanupNote("Slack Tide rising\nline", "Slack Tide").body).toBe("Slack Tide rising\nline\n");
expect(cleanupNote("a\n\n  \n\nb", "T").body).toBe("a\n\nb\n");
expect(cleanupNote("  a   \r\nb\t\r\n", "T").body).toBe("  a\nb\n");
expect(cleanupNote("a *b*", "T")).toEqual({ body: "a *b*\n", flags: ["uses bold or italic markers"] });
expect(cleanupNote("a\nb\n\nMerry Christmas 2018", "T").flags).toContain('possible inscription: "Merry Christmas 2018"');
expect(titleFromFilename("OWNER OF THE NOW.md")).toEqual({ title: "Owner of the Now", flags: ["title was all caps"] });
expect(titleFromFilename("THE SEA OF POSITIVE VIBES.md").title).toBe("The Sea of Positive Vibes");
expect(titleFromFilename("Opening day 2008.md")).toEqual({ title: "Opening day 2008", flags: [] });
```
Repeated-title match: the first non-blank line, with `*`, `_` and `#` stripped, compared to the title case-insensitively. An inscription is flagged when the last stanza is a single line. Title case lowercases `a an the of and or in on at to for`, except as the first or last word. Markers are only flagged, never stripped; that judgement is made by a person in Task 8.

`importer.test.ts` (temp source and poems dirs):
```ts
it("imports a note as a verbatim snapshot plus an unpublished draft", () => {
  const { slug } = importNote(src, poems, "Slack Tide.md");
  expect(slug).toBe("slack-tide");
  expect(readFileSync(join(poems, ".source/slack-tide.md"))).toEqual(readFileSync(join(src, "Slack Tide.md")));
  expect(parseFrontmatter(readFileSync(join(poems, "slack-tide.md"), "utf8")).data).toEqual({ title: "Slack Tide", published: "false", specimen: "", theme: "", habitat: "", source: "Slack Tide.md" });
});
it("refuses to overwrite an existing poem", () => { expect(() => importNote(src, poems, "Slack Tide.md")).toThrow(/already exists/); });
it("imports every note not already in the repo, skipping junk", () => {
  // src also holds .DS_Store, notes.txt, a subfolder, and a note already imported
  expect(importAll(src, poems).map((r) => r.filename)).toEqual(["Fresh.md"]);
});
it("accept refreshes the snapshot from the current note", () => { /* edit note, acceptNote, snapshot equals new note */ });
it("accept fails clearly", () => {
  expect(() => acceptNote(src, poems, "nope")).toThrow(/no poem "nope"/);
  // poem whose source note is gone:
  expect(() => acceptNote(src, poems, "gone")).toThrow(/source note missing: Gone\.md/);
});
it("never writes to the source folder", () => { /* snapshot of src dir listing + mtimes before/after is identical */ });
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm test src/lib/poems/cleanup src/lib/poems/importer`
Expected: FAIL.

- [ ] **Step 3: Implement the library functions and the CLI**

`scripts/poems.ts` takes `process.argv` and switches on `import` / `accept` / `check` (check is added in Task 7). It reads `POEMS_SOURCE`, and on failure prints one line and exits 1:
- `POEMS_SOURCE is not set — add it to .env.local`
- `POEMS_SOURCE does not exist: <path>`

The poems dir is `content/poems` relative to the repo root. After each import it prints the slug and its flags. package.json scripts:
```json
"poems:import": "node --env-file-if-exists=.env.local scripts/poems.ts import",
"poems:accept": "node --env-file-if-exists=.env.local scripts/poems.ts accept",
"poems:check": "node --env-file-if-exists=.env.local scripts/poems.ts check"
```

- [ ] **Step 4: Run the tests and a CLI smoke test**

Run: `pnpm test && pnpm typecheck`. Then run `POEMS_SOURCE= pnpm poems:import --all` and `POEMS_SOURCE=/nonexistent pnpm poems:import --all`.
Expected: tests pass. The two runs print the two error lines above and exit 1, with no stack trace.

- [ ] **Step 5: Commit**

```bash
git add src/lib/poems/cleanup* src/lib/poems/importer* scripts package.json
git commit -m "feat(poems): import and accept notes from Obsidian"
```

---

### Task 7: Update check and README

**Files:**
- Create: `src/lib/poems/check.ts`
- Modify: `scripts/poems.ts` (wire `check`), `package.json` (`pnpm add -D diff`), `README.md`
- Test: `src/lib/poems/check.test.ts`

**Interfaces:**
- Consumes: `listNotes`, `knownSources` (Task 6); `parseFrontmatter` (Task 1).
- Produces:
  - `interface CheckReport { edited: { slug: string; source: string; published: boolean; diff: string }[]; new: string[]; missing: { slug: string; source: string }[] }`
  - `checkNotes(sourceDir: string, poemsDir: string): CheckReport`
  - `formatReport(report: CheckReport): string`

- [ ] **Step 1: Write the failing tests**

```ts
it("reports nothing when notes match their snapshots", () => {
  expect(checkNotes(src, poems)).toEqual({ edited: [], new: [], missing: [] });
  expect(formatReport(checkNotes(src, poems))).toBe("Nothing has changed in Obsidian since the last import.");
});
it("reports an edited note with a diff", () => {
  writeFileSync(join(src, "Slack Tide.md"), "old line changed\n");
  const [e] = checkNotes(src, poems).edited;
  expect(e).toMatchObject({ slug: "slack-tide", source: "Slack Tide.md", published: true });
  expect(e.diff).toContain("-old line");
  expect(e.diff).toContain("+old line changed");
});
it("reports new notes and ignores junk", () => { /* .DS_Store, sub/, x.txt ignored → new: ["Fresh.md"] */ });
it("reports a rename as one missing and one new", () => {
  renameSync(join(src, "Slack Tide.md"), join(src, "Slack Water.md"));
  expect(checkNotes(src, poems)).toMatchObject({ new: ["Slack Water.md"], missing: [{ slug: "slack-tide", source: "Slack Tide.md" }] });
});
it("formats each section with a heading and marks drafts", () => { /* "Edited (1)", "(draft)", "New (1)", "Missing (1)" */ });
```
Comparison is byte-exact against `.source/<slug>.md`. It covers published poems and drafts; drafts are marked `(draft)` in the report. The diff comes from `createTwoFilesPatch("snapshot/<slug>.md", "obsidian/<source>", old, new)`.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `pnpm test src/lib/poems/check`
Expected: FAIL.

- [ ] **Step 3: Implement `checkNotes`, `formatReport`, and wire `check` into the CLI**

The CLI prints `formatReport` and exits 0. The check only reports; it never exits non-zero for changes.

- [ ] **Step 4: Update the README**

Add a "Poems" section covering:
- the file layout (`content/poems/`, `.source/`);
- the frontmatter fields and the `published` rule;
- `POEMS_SOURCE` in `.env.local`;
- the three commands, with the edit workflow: check → apply the change to the cleaned file → accept;
- this sentence: "The poems in `content/poems/` are © Pete Lyons, all rights reserved, and are not covered by any license that applies to the code."

Add `/catalogue` routes to the Layout section.

- [ ] **Step 5: Run everything**

Run: `pnpm test && pnpm typecheck && pnpm lint`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/lib/poems/check* scripts package.json pnpm-lock.yaml README.md
git commit -m "feat(poems): report Obsidian edits, new notes and missing notes"
```

---

### Task 8: Import the 37 poems (Pete reviews before anything is published)

This task is content work done in the main session, with Pete. A subagent must not do it.

**Files:**
- Create: `.env.local` (not committed), `content/poems/*.md`, `content/poems/.source/*.md`

- [ ] **Step 1: Import everything as drafts**

Write `POEMS_SOURCE="/Users/petelyons/Notes/Local/Poems (organized)"` (quoted, because the path has spaces and parentheses) to `.env.local`. Record `ls -lT` of the notes folder, then run `pnpm poems:import --all`.
Expected: 37 slugs printed with their flags, and the notes folder's `ls -lT` output unchanged.

- [ ] **Step 2: Finish each draft's cleanup by hand**

For every flagged draft:
- remove bold or italic markers unless the emphasis is clearly deliberate;
- move a closing inscription into `inscription`;
- confirm the title case.

Do not change wording, punctuation, spelling or line breaks. Note likely typos without fixing them.

- [ ] **Step 3: Propose the catalogue**

Fill each draft's `theme` and `habitat`, and propose a specimen order starting at 002. Present one table to Pete:

| # | title | theme | habitat | cleanup done | possible typos |
|---|---|---|---|---|---|

Include the poems that don't sit cleanly in one theme, with a one-line reason for the pick.

- [ ] **Step 4: STOP and wait for Pete**

Pete corrects themes, habitats and order, and says which poems go public. Apply his changes. Set `published: true` only on the poems he names.

- [ ] **Step 5: Verify**

Run: `pnpm poems:check && pnpm test && pnpm typecheck && pnpm lint && pnpm build`
Expected: "Nothing has changed in Obsidian since the last import.", and all checks pass. Then run `pnpm dev` and walk the path: landing link → register → one poem of each theme → previous and next → back. Confirm a draft's URL returns a 404.

- [ ] **Step 6: Commit**

```bash
git add content/poems
git commit -m "content: add the first catalogue of poems"
```
