# Astro Website Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Jekyll "academicpages" site with an Astro site in the "Editorial" style. Content is in Markdown, publications are fetched from OpenAlex, software metadata from GitHub, and it deploys to GitHub Pages.

**Architecture:** Static Astro site. Content lives in schema-validated content collections under `src/content/`. Build-time fetchers (`src/lib/openalex.ts`, `src/lib/github.ts`) go through `withCache` (`src/lib/cache.ts`), which falls back to committed JSON in `src/data/cache/`. Animations are small vanilla TS canvas scripts that run only when visible. Tests: Vitest unit tests for `src/lib/**`, plus "dist" tests that parse the built HTML in `dist/`.

**Tech Stack:** Astro 7.x (Node ≥ 22.23.4), TypeScript, Vitest 5, `node-html-parser` (dist tests), `@fontsource-variable/newsreader` + `@fontsource-variable/inter`, `js-yaml` (only if a YAML file is read outside the content layer), ffmpeg (one-off media conversion).

**Spec:** `docs/superpowers/specs/2026-12-15-astro-website-redesign-design.md`. Read it before starting any task. It is the source for all content values (project texts, talk details, master projects, colours).

## Global Constraints

- Deployed at `https://finsberg.github.io`, `base: '/'`, `output: 'static'`, `trailingSlash: 'ignore'`.
- ORCID `0000-0003-3766-2393`. OpenAlex author id `A5089294420`. Scholar `NDPIHoEAAAAJ`. GitHub `finsberg`.
- Never hard-code an email address in source, tests or workflows. The profile email is read from `src/content/site.yaml` (`email:` field, which Henrik fills from his current `_config.yml`). The OpenAlex `mailto` param comes only from env `OPENALEX_MAILTO` and is omitted when unset.
- Colours: light `--bg #fbf8f3`, `--ink #1d1b18`, `--muted #6b655c`, `--line #e7e0d4`, `--accent #c8442b`. Dark `--bg #141311`, `--ink #efe9df`, `--muted #9c958a`, `--line #2a2824`, `--accent #ff7a59`.
- Theme: `prefers-color-scheme` by default, with a header toggle stored in `localStorage` key `theme` (`light`|`dark`).
- Animation only in the header trace and software cards. Every animation and video respects `prefers-reduced-motion: reduce` (static poster/first frame) and pauses when off-screen.
- A build must never fail because OpenAlex or GitHub is unreachable or rate-limited.
- Never invent content. Unknown fields are omitted. `draft: true` entries are excluded from production builds (`import.meta.env.PROD`) and shown with a "draft" badge in dev.
- Every URL in `tests/fixtures/legacy-urls.txt` must resolve in `dist/`.
- Homepage section order: intro → Software → Recent publications → Research projects → Recent talks.
- Publications kept (OpenAlex `type`): `article`, `preprint`, `book-chapter`, `book`, `dissertation`, `conference-paper`, `conference-abstract`, `software-paper`, `review`, `letter`. All others are dropped (`software`, `dataset`, `peer-review`, `erratum`, `paratext`, …). This updates the spec's list to OpenAlex's actual type names.
- Commit after each task. Work on branch `astro-redesign`, never on `main`.

## Review Focus

1. **Fresh clone, offline or rate-limited API:** the build succeeds from the committed cache and logs a warning. Pinned by `cache.test.ts › falls back to cache on fetch error` and `github.test.ts › rate-limit 403 falls back`.
2. **OpenAlex records with missing fields** (no venue, no `best_oa_location`, no abstract, an author without ORCID): the item renders with no "undefined" or "null" text and no empty buttons. Pinned by `openalex.test.ts › normalizes sparse work` and dist test `publications › no undefined/null text`.
3. **Titles containing HTML or MathML from OpenAlex** (e.g. `<i>in vivo</i>`, `<sub>`) and the Unicode hyphen in the legacy slug `high‐resolution-data-assimilation`: titles render as text with tags stripped, and the legacy URL resolves. Pinned by `openalex.test.ts › strips tags from titles` and the legacy-URL dist test.
4. **Identifying Henrik among authors** when OpenAlex splits him across several author ids: bold whenever the author id is in `authorIds` **or** the authorship ORCID matches. Pinned by `openalex.test.ts › marks me by orcid when id differs`.
5. **Two papers whose titles share a prefix, or a preprint and its published version:** slugs are unique, and the published version becomes primary with `preprintUrl` set. Pinned by `openalex.test.ts › slugify dedupes collisions` and `› merges preprint into published`.

---

## File Structure

```
astro.config.mjs              site, redirects (from src/data/redirects.ts)
package.json                  scripts: dev, build, preview, test (unit), test:dist, check
vitest.config.ts              two projects: unit (src/**), dist (tests/dist/**)
src/content.config.ts         all collection schemas
src/content/
  site.yaml                   name, role, statement, links, email, photo
  software-groups.yaml        [{id,title,blurb}] ordered
  software/<name>.md          one per package (18 incl. legacy)
  projects/<id>.md            6 projects
  talks/<yyyy-mm-dd>-<slug>.md
  master-projects/<slug>.md   4
  teaching/in1910.md
  pages/{about,cv,supervision}.md
  publications-overrides.yaml
src/data/
  cache/{openalex-works,openalex-author,github}.json   committed, refreshed by builds
  legacy-publications.json    [{slug,title}] from old _publications
  redirects.ts                legacy → new map
src/lib/
  cache.ts  github.ts  openalex.ts  software.ts  animations.ts
src/components/
  Header.astro Footer.astro ThemeToggle.astro Trace.astro SoftwareCard.astro
  SoftwareGroup.astro PublicationItem.astro ProjectCard.astro TalkItem.astro Badge.astro
src/layouts/Base.astro  src/styles/global.css
src/pages/
  index.astro about.astro cv.astro supervision.astro 404.astro
  software/index.astro software/[name].astro
  publications/index.astro publication/[slug].astro
  projects/index.astro projects/[id].astro
  talks/index.astro talks/[...slug].astro
public/  images/ assets/presentations/ software/<name>.{mp4,webm,jpg,png} favicon files
scripts/extract-legacy.mjs   one-off: old site → fixtures + legacy-publications.json
tests/fixtures/  legacy-urls.txt  openalex-works.sample.json  github-repo.sample.json
tests/dist/*.test.ts
```

---

### Task 1: Toolchain, scaffold, base layout and theme

**Files:**
- Create: `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `src/layouts/Base.astro`, `src/components/{Header,Footer,ThemeToggle}.astro`, `src/styles/global.css`, `src/pages/index.astro` (placeholder), `src/pages/404.astro`, `tests/dist/helpers.ts`, `tests/dist/base.test.ts`
- Replace: `package.json` (the current one is the Minimal Mistakes theme's, so delete its contents)
- Modify: `.gitignore` (add `node_modules/`, `dist/`, `.astro/`)

**Interfaces:**
- Produces: `Base.astro` props `{ title: string; description?: string; wide?: boolean }`; nav items in `Header.astro` exactly: Research `/projects/`, Software `/software/`, Publications `/publications/`, Talks `/talks/`, Supervision `/supervision/`, CV `/cv/`.
- Produces: `tests/dist/helpers.ts` → `loadPage(urlPath: string): HTMLElement` (from `node-html-parser`; resolves `dist/<path>/index.html` or `dist/<path>.html`, throws if missing) and `distHas(urlPath: string): boolean`.

- [ ] **Step 1: Toolchain.** `git switch -c astro-redesign`. Install Node LTS ≥ 22.23.4 (`npx -y n lts`, then check that `node -v` reports ≥ 22.23.4). `apt-get install -y ffmpeg`. Then `npm init -y` and `npm i astro@^7 @fontsource-variable/newsreader @fontsource-variable/inter` and `npm i -D vitest@^5 node-html-parser typescript @astrojs/check`.
- [ ] **Step 2: Scripts.** `dev: astro dev --host`, `build: astro build`, `preview: astro preview --host`, `check: astro check`, `test: vitest run --project unit`, `test:dist: vitest run --project dist`.
- [ ] **Step 3: Write failing dist test** `tests/dist/base.test.ts`:
  - `home has nav with 6 links in order`: `loadPage('/').querySelectorAll('header nav a').map(a=>a.text.trim())` equals `['Research','Software','Publications','Talks','Supervision','CV']`.
  - `theme bootstrap script runs before paint`: `<head>` contains an inline script that reads `localStorage.getItem('theme')`.
  - `404 page exists`: `distHas('/404')`.
- [ ] **Step 4: Run** `npm run build && npm run test:dist`. Expected: FAIL (no pages).
- [ ] **Step 5: Implement.** In `global.css`, set the colour tokens from Global Constraints on `:root`. Dark mode applies via `@media (prefers-color-scheme: dark)` on `:root:not([data-theme=light])` and via `[data-theme=dark]`. Fonts: Newsreader for `h1–h3`, `.serif`, `.lead`; Inter for UI. Content max-width 860px, with `.wide` at 1100px. Typography and spacing follow `.superpowers/mockups/a-editorial.html` (copy it into `docs/superpowers/mockups/` so it is committed as a reference; include `ap.js`). Header: "H. Finsberg" in serif linking to `/`, the nav, and a `ThemeToggle` that sets `document.documentElement.dataset.theme` and `localStorage.theme`. Use the inline head script to avoid a flash of the wrong theme. Add `<ClientRouter />` (view transitions). Footer: © year, "Built with Astro", a link to the repo.
- [ ] **Step 6: Run** `npm run build && npm run test:dist`. Expected: PASS. Also run `npm run check` (0 errors).
- [ ] **Step 7: Commit** `git add -A -- package.json package-lock.json astro.config.mjs tsconfig.json vitest.config.ts src tests docs/superpowers/mockups .gitignore && git commit -m "Scaffold Astro site with editorial layout and theme toggle"`

### Task 2: Capture legacy URLs and publication slugs

The Jekyll sources are deleted in Task 10, so this runs first.

**Files:**
- Create: `scripts/extract-legacy.mjs`, `tests/fixtures/legacy-urls.txt`, `src/data/legacy-publications.json`, `src/lib/legacy.test.ts`

**Interfaces:**
- Produces: `legacy-urls.txt` (one path per line, leading `/`, no trailing slash, sorted, unique). Produces `legacy-publications.json`: `Array<{ slug: string; title: string; date: string }>` (slug is the part after `/publication/`).

- [ ] **Step 1: Write failing test** `src/lib/legacy.test.ts`:
  - `legacy-urls has expected entries`: the file contains `/`, `/about`, `/about.html`, `/publications`, `/talks`, `/teaching`, `/projects`, `/software`, `/cv`, `/resume`, `/supervision`, `/md`, `/supervision.html`, `/nmp`, `/nmp.html`, `/talks/2024-06-06`, `/teaching/2023-in1910`, `/softwares/simcardems`, `/projects/cardiac_trauma`, `/publication/high‐resolution-data-assimilation` (U+2010 hyphen preserved), `/assets/presentations/cardiac-modeling.pdf`, `/images/profile.jpg`.
  - `legacy-publications has 37 entries with unique slugs`.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL (files missing).
- [ ] **Step 3: Implement `scripts/extract-legacy.mjs`.** Read the frontmatter of `_pages/*.{md,html}` (`permalink`, `redirect_from`) and of `_talks`, `_teaching`, `_publications`, `_projects`, `_softwares` (`permalink`, else `/<collection>/<basename>`). Exclude the template pages `/archive-layout-with-content`, `/categories`, `/tags`, `/collection-archive`, `/page-archive`, `/non-menu-page`, `/sitemap`, `/404.html`. Add every git-tracked file under `assets/presentations/` and `images/`. Run it once and commit the outputs.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `"Capture legacy URLs and publication slugs before migration"`

### Task 3: Content collections and migrated content

**Files:**
- Create: `src/content.config.ts`, everything under `src/content/` (see File Structure), `src/lib/content.test.ts`
- Move: `images/*` → `public/images/`, `assets/presentations/` → `public/assets/presentations/`, favicons → `public/` (keep the `/images/...` paths)

**Interfaces:**
- Produces collections (Astro `glob`/`file` loaders) with these Zod schemas:
  - `software`: `{ title: string; repo: string /* owner/name */; group: 'tissue'|'single-cell'|'fenics'|'heart-on-chip'|'legacy'; featured: boolean=false; order: number=99; image?: string; video?: string; poster?: string; docs?: url; projects: string[]=[]; draft: boolean=false }`, body = long description.
  - `softwareGroups` (file `software-groups.yaml`): `{ id; title; blurb? }[]`. Order: tissue "Cardiac tissue simulation", single-cell "Cardiac single cell", fenics "FEniCS tools", heart-on-chip "Heart-on-chip", legacy "Legacy".
  - `projects`: `{ title; short; status: 'active'|'completed'; period?; url?: url; partners: string[]=[]; funding?; image?; order: number=99; draft=false }`.
  - `talks`: `{ title; date: date; venue; location?; type: 'seminar'|'conference'|'invited'|'workshop'|'lecture'; url?: url; slides?: string; video?: url; coauthors?: string; permalink?: string; draft=false }`.
  - `masterProjects`: `{ title; url: url; cosupervisors: string[]; summary; open: boolean=true }`.
  - `teaching`: `{ title; institution; years: number[]; url?: url }`.
  - `pages`: `{ title; description? }`.
  - `site` (file `site.yaml`): `{ name; shortName; role; statement; photo; email?: string; links: { scholar; github; orcid; linkedin; researchgate } }`.
  - `pubOverrides` (file `publications-overrides.yaml`): records keyed by DOI or OpenAlex id `{ hide?: boolean; featured?: boolean; projects?: string[]; pdf?: string; code?: string; slug?: string }` plus `extra: PublicationInput[]` (same fields as `Publication` from Task 5, minus `slug`).

- [ ] **Step 1: Write failing test** `src/lib/content.test.ts`. Export the Zod schemas from `src/content/schemas.ts` (imported by `content.config.ts`) so they can be unit-tested:
  - `software rejects unknown group` (`group:'foo'` → parse error).
  - `talk requires date`.
  - `project draft defaults false`.
  - `every software/*.md parses and references a group in software-groups.yaml` (glob the files, parse the frontmatter with `js-yaml`).
  - `homepage featured sets`: files with `featured: true`, sorted by `order` per group, equal tissue `[fenicsx-pulse, fenicsx-beat, simcardemsx]`, single-cell `[odezoo, gotranx, crossbridge]`, fenics `[scifem, io4dolfinx, dolfinx-adjoint]`, heart-on-chip `[mps, mps-motion]`.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3: Write schemas and content.** Software files (repo slugs are in the spec): tissue = fenicsx-pulse, fenicsx-beat, simcardemsx, fenicsx-ldrb, cardiac-geometriesx, cardiac-coordinates, ukb-atlas; single-cell = gotranx, odezoo, crossbridge, ap_features; fenics = scifem, io4dolfinx, dolfinx-adjoint; heart-on-chip = mps, mps-motion (`ComputationalPhysiology/mps_motion`); legacy = simcardems, fenics_beat. Reuse the bodies from `_softwares/*.md`. For packages with no body, leave it empty (the GitHub description fills in). Projects: the six from the spec, using its texts. The old `cardiac_trauma`/`brain_fluid` text is reused where it fits. Talks: migrate the 5 `_talks` and keep each old URL as `permalink` (e.g. `/talks/2024-06-06`), then add CinC 2026 (2026-09-22, Madrid, Spain, conference) and FEniCS 2026 (2026-06-17, venue "FEniCS 2026", location "UChicago Center", conference). Master projects ×4 and `teaching/in1910.md` (years 2019–2023) from the spec. `pages/supervision.md` from `_pages/supervision.md`; `cv.md`; `about.md` (strip Liquid tags and the inline `<img>`). `site.yaml`: role "Chief Research Engineer · Computational Physiology · Simula Research Laboratory", statement "I build open, reproducible scientific software for simulating the heart, from single cells to whole organs." (from the approved mockup), photo `/images/profile-small.png`, `email:` left as a `# TODO Henrik: copy from _config.yml author.email` comment with an empty value. `publications-overrides.yaml` starts as `{}` with `extra: []`.
- [ ] **Step 4: Run** `npm test && npm run build`. Expected: PASS.
- [ ] **Step 5: Commit** `"Add content collections and migrate content"`

### Task 4: Cached fetch helper and GitHub data

**Files:**
- Create: `src/lib/cache.ts`, `src/lib/cache.test.ts`, `src/lib/github.ts`, `src/lib/github.test.ts`, `tests/fixtures/github-repo.sample.json`, `src/data/cache/github.json`

**Interfaces:**
- Produces: `withCache<T>(name: string, fetcher: () => Promise<T>, opts: { fallback: T; dir?: string /* default src/data/cache */; log?: (msg: string) => void }): Promise<{ data: T; source: 'live' | 'cache' | 'fallback' }>`. On success it writes `<dir>/<name>.json` (pretty, stable key order). On throw it reads the cache. With no cache file it returns `fallback`. It logs `[cache:<name>] using cached data: <error message>` on fallback.
- Produces: `type RepoInfo = { repo: string; url: string; description: string | null; stars: number; homepage: string | null; pushedAt: string; latestRelease: { tag: string; date: string; url: string } | null }`. `fetchRepo(repo: string, opts?: { fetchImpl?: typeof fetch; token?: string }): Promise<RepoInfo>` (a 404 on `/releases/latest` gives `latestRelease: null`; any non-OK on `/repos/...` throws). `getRepos(repos: string[]): Promise<Record<string, RepoInfo>>`, which wraps all repos in **one** `withCache('github', …)` with `token = process.env.GITHUB_TOKEN`. `getRepos` is memoized per process, since several pages call it.

- [ ] **Step 1: Write failing tests.**
  - `cache.test.ts`: `writes cache on success` (tmp dir, file contents equal the data); `falls back to cache on fetch error` (`source === 'cache'`, log called once); `returns fallback when no cache and error` (`source === 'fallback'`).
  - `github.test.ts` (mock `fetchImpl`): `maps repo fields` from `github-repo.sample.json` (`stars` ← `stargazers_count`, `pushedAt` ← `pushed_at`); `no release → latestRelease null`; `sends bearer token when given`; `rate-limit 403 falls back` (`getRepos` with the cache dir set and a 403 fetch returns the cached data).
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement** `cache.ts` and `github.ts`. Allow overriding the cache directory via the opts so tests use a tmp dir.
- [ ] **Step 4: Run** `npm test`. Expected: PASS. Then run `node -e` / `npx tsx` once to call `getRepos` for all 18 repos (from the software collection's `repo` fields) and commit the real `src/data/cache/github.json`.
- [ ] **Step 5: Commit** `"Add cached GitHub fetcher"`

### Task 5: OpenAlex publications

**Files:**
- Create: `src/lib/openalex.ts`, `src/lib/openalex.test.ts`, `tests/fixtures/openalex-works.sample.json` (a real response trimmed to ~10 works, including one `software`, one `dataset`, a preprint/published pair, and one work with no abstract or venue), `src/data/cache/openalex-works.json`, `src/data/cache/openalex-author.json`

**Interfaces:**
- Produces:
  ```ts
  type PubKind = 'journal' | 'preprint' | 'book' | 'conference' | 'thesis';
  type Publication = { id: string; doi: string | null; title: string; date: string; year: number; kind: PubKind;
    venue: string | null; authors: { name: string; isMe: boolean }[]; pdf: string | null; preprintUrl: string | null;
    citations: number; abstract: string | null; slug: string; featured: boolean; projects: string[]; code: string | null; url: string };
  const ME = { orcid: '0000-0003-3766-2393', authorIds: ['A5089294420'] };
  function stripTags(s: string): string;
  function rebuildAbstract(inv: Record<string, number[]> | null | undefined): string | null;
  function normalizeWork(w: any, me = ME): Omit<Publication,'slug'|'featured'|'projects'|'code'> | null; // null when type not kept
  function dedupePreprints(pubs: Publication[]): Publication[];
  function slugify(title: string, taken: Set<string>): string;
  function assignSlugs(pubs: Omit<Publication,'slug'>[], legacy: {slug:string; title:string}[]): Publication[];
  function applyOverrides(pubs: Publication[], overrides: Overrides): Publication[];
  async function getPublications(): Promise<Publication[]>;   // sorted date desc, memoized
  async function getAuthorStats(): Promise<{ citations: number; hIndex: number }>;
  ```
- Kind mapping: `article`/`software-paper`/`review`/`letter` → journal; `preprint` → preprint; `book`/`book-chapter` → book; `conference-paper`/`conference-abstract` → conference; `dissertation` → thesis. `url` = DOI URL, else the OpenAlex landing page.

- [ ] **Step 1: Write failing tests** `openalex.test.ts`:
  - `drops software and dataset`: normalizing the sample gives no item with `id` of the Zenodo records.
  - `normalizes sparse work`: no-venue/no-abstract work → `venue === null`, `abstract === null`, `pdf === null`. `JSON.stringify` contains no `"undefined"`.
  - `strips tags from titles`: `stripTags('Effects of <i>in vivo</i> load') === 'Effects of in vivo load'`.
  - `rebuildAbstract orders words by position`: `{b:[1],a:[0]}` → `'a b'`.
  - `marks me by orcid when id differs`: authorship with id `A999` and orcid `https://orcid.org/0000-0003-3766-2393` → `isMe: true`.
  - `merges preprint into published`: the pair becomes one item, `kind: 'journal'`, with `preprintUrl` set to the preprint's URL.
  - `slugify dedupes collisions`: the same title twice gives `x` and `x-2`. Slugs are lowercase, use the first 3 significant words (matching the legacy style, e.g. `statistical-atlas-based`), and keep non-ASCII letters.
  - `assignSlugs pins legacy slug by title`: a pub titled "Statistical Atlas-Based Surrogate Model of Biventricular Wall Mechanics" gets slug `statistical-atlas-based` from `legacy-publications.json`. The match is the normalized title, with Jaccard similarity ≥ 0.9 over word sets.
  - `override hide removes item; featured sets flag; slug override wins`.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement.** Fetch `https://api.openalex.org/works?filter=author.orcid:0000-0003-3766-2393&per_page=200&sort=publication_date:desc` (follow `meta.next_cursor` if `count > 200`; use `cursor=*`), and `https://api.openalex.org/authors/orcid:0000-0003-3766-2393`. Add `mailto` only from `process.env.OPENALEX_MAILTO`. Cache the raw responses via `withCache('openalex-works' | 'openalex-author')` and normalize after the cache, so normalization changes apply to cached data too. `pdf` = `best_oa_location.pdf_url ?? null`. `venue` = `primary_location.source.display_name ?? null`. The dedupe uses normalized-title Jaccard ≥ 0.9. Log unmatched legacy slugs (`[publications] legacy slug not matched: <slug>`).
- [ ] **Step 4: Run** `npm test`. Expected: PASS. Run the fetch once and commit the real cache files. Check the log: at most a handful of unmatched legacy slugs. For each unmatched one, add a `slug:` override keyed by DOI where the paper exists in OpenAlex. Otherwise Task 10 redirects it to `/publications/`.
- [ ] **Step 5: Commit** `"Add OpenAlex publications pipeline"`

### Task 6: Animations

**Files:**
- Create: `src/lib/animations.ts`, `src/lib/animations.test.ts`, `src/components/Trace.astro`

**Interfaces:**
- Produces: `ap(phase: number): number` (mV, range [-85, 40]). `type Anim = { start(): void; stop(): void }`. `sweepTrace(c: HTMLCanvasElement, o?: { color?: string; period?: number; lw?: number }): Anim`, `waveField(c, o?: { hue?: number; dark?: boolean; speed?: number }): Anim`, `beatingMesh(c, o?: { color?: string }): Anim`, `meshRefine(c, o?: { color?: string }): Anim` (new: a triangle mesh that subdivides and coarsens in a slow loop), and `autoAnimate(root: ParentNode = document): void`. `autoAnimate` binds every `canvas[data-anim="trace|wave|mesh|refine"]` and `video[data-autoplay]`. It plays them only while they intersect the viewport and never when `matchMedia('(prefers-reduced-motion: reduce)').matches`, in which case it draws a single frame (canvases) or shows the poster (videos). It re-runs on `astro:page-load`. Colours are read from the CSS var `--accent` at start.
- Ports `ap`, `sweepTrace`, `waveField` and `beatingMesh` from `docs/superpowers/mockups/ap.js`.

- [ ] **Step 1: Write failing tests:** `ap(0) === -85`; `ap(0.03) === 40`; `ap(0.2)` is between -5 and 15; `ap(0.9) === -85`; `animationAllowed({reduced:true, visible:true}) === false`; `animationAllowed({reduced:false, visible:false}) === false`. (Export `animationAllowed` as the pure decision function used by `autoAnimate`.)
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement** `animations.ts`. Write `Trace.astro` (a full-width 70px canvas with `data-anim="trace"`) and call `autoAnimate()` from a `<script>` in `Base.astro`.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `"Add visibility- and motion-aware animations"`

### Task 7: Software media, cards and pages

**Files:**
- Create: `public/software/*`, `src/lib/software.ts`, `src/lib/software.test.ts`, `src/components/{SoftwareCard,SoftwareGroup,Badge}.astro`, `src/pages/software/index.astro`, `src/pages/software/[name].astro`, `tests/dist/software.test.ts`

**Interfaces:**
- Consumes: the `software` and `softwareGroups` collections, `getRepos` (Task 4), and `data-anim` (Task 6).
- Produces: `homepageGroups(entries: SoftwareEntry[], groups: Group[]): { group: Group; featured: SoftwareEntry[]; rest: SoftwareEntry[] }[]`. It excludes `legacy`. `featured` = `featured:true` sorted by `order`, max 3. `rest` = the others, sorted by title. `defaultAnim(group: string): 'wave' | 'mesh' | 'trace' | 'refine'` (tissue → `mesh`, single-cell → `trace`, fenics → `refine`, heart-on-chip → `wave`, legacy → `trace`). `SoftwareCard.astro` props `{ entry: SoftwareEntry; info?: RepoInfo; compact?: boolean }`. The visual is chosen in this order: `video` (`<video data-autoplay muted loop playsinline preload="none" poster>`), then `image`, then a `<canvas data-anim={defaultAnim(group)}>`.

- [ ] **Step 1: Media.** Download from the raw GitHub URLs into a temp dir, then convert into `public/software/`:
  - fenicsx-beat `docs/_static/spiral_wave.gif` → `fenicsx-beat.mp4` + `.webm` + `-poster.jpg`.
  - simcardemsx `examples/circulation_biv/media/biv_clip.gif` → `simcardemsx.*`.
  - fenicsx-pulse `_static/readme.png`, fenicsx-ldrb `docs/_static/ukb_doste_fibers.png`, ukb-atlas `docs/_static/clipped.png` (raw URL, not the `blob/` one), gotranx `docs/_static/quick_start.png` → `<name>.png`.

  Use `ffmpeg -i in.gif -movflags +faststart -pix_fmt yuv420p -vf "scale='min(720,iw)':-2,fps=24" -an out.mp4` (the webm uses `-c:v libvpx-vp9 -b:v 0 -crf 40`). Each video must be ≤ 1.5 MB (`ls -l`). If one is too big, lower the fps or scale. Set `video`/`poster`/`image` in the matching `software/*.md`.
- [ ] **Step 2: Write failing tests.** `software.test.ts`: `homepageGroups returns 4 groups in yaml order without legacy`; `featured capped at 3 and ordered`; `rest sorted and excludes featured`; `defaultAnim maps groups`. Dist test `tests/dist/software.test.ts`: `/software/` has 5 group sections (legacy last) and 18 cards; each card links to `https://github.com/<repo>`; `/software/fenicsx-beat/` has a `video` with a `poster`; there is no text `undefined`/`null` on `/software/`.
- [ ] **Step 3: Run** `npm test; npm run build && npm run test:dist`. Expected: FAIL.
- [ ] **Step 4: Implement.** The card shows the name (monospace), the description (frontmatter body excerpt, else the GitHub description), `★ stars · latest release tag · updated <relative time from pushedAt>`, and Docs/GitHub links. Hide any missing piece. The software page shows the groups with their blurbs and full cards in a 3-column grid (wide layout); the detail page shows the media, body, metadata and linked projects.
- [ ] **Step 5: Run** both test commands. Expected: PASS.
- [ ] **Step 6: Commit** `"Add software media, cards and pages"`

### Task 8: Publications pages

**Files:**
- Create: `src/components/PublicationItem.astro`, `src/pages/publications/index.astro`, `src/pages/publication/[slug].astro`, `tests/dist/publications.test.ts`

**Interfaces:**
- Consumes: `getPublications`, `getAuthorStats` (Task 5).
- Produces: `PublicationItem.astro` props `{ pub: Publication; showYear?: boolean }`. Markup: `li.pub[data-kind][data-search]`, where `data-search` is the lowercase title + authors + venue.

- [ ] **Step 1: Write failing dist test** `publications.test.ts`: the list page groups by year (`h2` years descending); filter buttons are `All, Journal, Preprint, Book, Conference, Thesis`, showing only kinds that are present; there is a search input; Henrik is rendered in `<strong>` in every item that lists him; there is no `undefined`/`null` text; no `dataset`/`software` titles from the sample (e.g. no item whose title starts with `ComputationalPhysiology/`); `/publication/statistical-atlas-based` exists and contains the abstract; the page `<title>` contains the paper title.
- [ ] **Step 2: Run** `npm run build && npm run test:dist`. Expected: FAIL.
- [ ] **Step 3: Implement.** Item: title (serif) linking to `/publication/<slug>`, authors with Henrik bold (truncate to the first 8 + "… +N" when longer than 12, but always keep Henrik visible), venue in italics, buttons PDF / DOI / Preprint / Code (each only if set), and "N citations" when > 0. The filter and search are inline vanilla JS (toggling `hidden`). Without JS everything shows. The header line shows `<citations> citations · h-index <h>` from `getAuthorStats`. The detail page shows the title, authors, venue/date, abstract, the buttons, and a back link.
- [ ] **Step 4: Run** the tests. Expected: PASS.
- [ ] **Step 5: Commit** `"Add publications list and paper pages"`

### Task 9: Projects, talks, supervision, CV, about, homepage

**Files:**
- Create: `src/components/{ProjectCard,TalkItem}.astro`, `src/pages/projects/{index,[id]}.astro`, `src/pages/talks/{index,[...slug]}.astro`, `src/pages/{supervision,cv,about}.astro`, `src/pages/index.astro` (replace placeholder), `tests/dist/pages.test.ts`, `tests/dist/home.test.ts`

**Interfaces:**
- Consumes: all collections, `homepageGroups`, `getPublications`, `getAuthorStats`, `getRepos`, `Trace.astro`.
- Produces: talk URLs = `permalink` if set, else `/talks/<file id>`. Project URLs = `/projects/<id>/`, ids `micor-isi`, `kg-jebsen-brain-fluid`, `hubmol`, `careerenhance`, `identiphy`, `simcardiotest`.

- [ ] **Step 1: Write failing dist tests.**
  - `pages.test.ts`: `/projects/` shows "Current" (4 cards in `order`) before "Completed" (IdentiPhy, SimCardioTest). `/projects/identiphy/` lists the software tagged `identiphy` (set `projects: [identiphy]` on ap_features, mps, mps-motion in Task 3 content) under "Software", and a "Publications" list that holds every publication whose override has `projects: [identiphy]` (the section is omitted when empty; to test it, add one such override keyed by the DOI of "Drug Proarrhythmic Evaluation in a High Throughput Cardiac New Approach Methodology"). `/talks/` groups by year descending, with the first item "An Open Source Ecosystem for Cardiac Modelling based on FEniCSx" showing "Madrid, Spain". `/talks/2024-06-06` exists. `/supervision/` section order is `Supervision`, `Open master projects` (4 cards linking to simula.no), `Past teaching` (`id="teaching"`, IN1910 2019–2023). `/cv/` has a `@media print` stylesheet. `/about/` contains "Outside of Work".
  - `home.test.ts`: the section heading order equals `['Software','Recent publications','Research projects','Recent talks']`. The software section has 4 groups with card names exactly tissue `fenicsx-pulse, fenicsx-beat, simcardemsx` and single-cell `odezoo, gotranx, crossbridge`. The tissue "Also:" line contains `fenicsx-ldrb`, `cardiac-geometriesx`, `cardiac-coordinates`, `ukb-atlas`. There are 5 publication items. There is a `canvas[data-anim=trace]` in the intro. The profile `img` has `alt="Henrik Finsberg"`. The links include Scholar/GitHub/ORCID (and Email only when `site.email` is set). "About me →" links to `/about/`.
- [ ] **Step 2: Run** `npm run build && npm run test:dist`. Expected: FAIL.
- [ ] **Step 3: Implement** the pages per spec §Pages and the mockup. Homepage: photo via `astro:assets` `<Image>` (WebP, 340px source for 170px display), the publications header showing citations + h-index, 5 publications (featured first, then most recent), 4 active project cards, and the 3 latest talks (non-draft, date ≤ build date + 365 days). Supervision page: render `pages/supervision.md` with current entries (those containing "present", case-insensitive) given a "current" badge. Talks render `slides` as a button (paths under `/assets/presentations/`).
- [ ] **Step 4: Run** the tests. Expected: PASS. Then `npm run dev` and look at `/`, `/software/`, `/publications/` in light and dark mode at 375px and 1280px widths. Fix any layout breaks.
- [ ] **Step 5: Commit** `"Add homepage, projects, talks, supervision, CV and about pages"`

### Task 10: Redirects, Jekyll removal, deploy workflow, README

**Files:**
- Create: `src/data/redirects.ts`, `tests/dist/legacy.test.ts`, `.github/workflows/deploy.yml`, `.github/workflows/build.yml`, `README.md` (rewrite)
- Modify: `astro.config.mjs` (redirects), `.github/dependabot.yml` (add `npm`)
- Delete: `_config.yml`, `Gemfile`, `_includes/`, `_layouts/`, `_sass/`, `_data/`, `_pages/`, `_posts/` (if any), `_publications/`, `_talks/`, `_teaching/`, `_projects/`, `_softwares/`, `assets/css`, `assets/js`, `assets/fonts`, `markdown_generator/`, `talkmap*`, `.pygscholar/`, `.github/workflows/{scholar,build_docs,deploy_docs}.yml`, `CONTRIBUTING.md` (template's), and any other theme leftovers shown by `git ls-files`.

**Interfaces:**
- Produces: `redirects: Record<string, string>`, built from: `/about.html`→`/about/`; `/resume`→`/cv/`; `/md`, `/supervision.html`, `/nmp`, `/nmp.html`, `/teaching`, `/teaching/<year>-in1910`→`/supervision/#teaching`; `/softwares`→`/software/`; `/softwares/<old>`→`/software/<new>/` (old `ap_features`, `fenics_beat`, `mps`, `mps_motion`→`mps-motion`, `simcardems`); `/projects/cardiac_trauma`→`/projects/micor-isi/`; `/projects/brain_fluid`→`/projects/kg-jebsen-brain-fluid/`; `/projects/simcardiotest`, `/projects/identiphy` unchanged if the ids match (otherwise redirect); `/publication/<legacy>`→`/publications/` for any legacy slug not pinned in Task 5.

- [ ] **Step 1: Write failing dist test** `legacy.test.ts`: for every line of `tests/fixtures/legacy-urls.txt`, `distHas(path)` holds, or (for static files) `dist/<path>` exists. Each redirect page has `<meta http-equiv="refresh">` pointing at a path that `distHas`.
- [ ] **Step 2: Run** `npm run build && npm run test:dist`. Expected: FAIL (listing the missing paths).
- [ ] **Step 3: Implement** `redirects.ts` and wire it into `astro.config.mjs` `redirects`. Then delete the Jekyll files (`git rm -r` on the list above; check `git ls-files` afterwards for leftovers). Write `deploy.yml`: on `push: [main]`, `schedule: '0 5 * * *'` and `workflow_dispatch`, with permissions `contents: read, pages: write, id-token: write`. Steps: `actions/checkout`, `actions/setup-node` (node-version `lts/*`, cache npm), `npm ci`, `npm test`, `npm run build` with env `GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}`, `npm run test:dist`, `actions/upload-pages-artifact` (path `dist`), then the `actions/deploy-pages` job. `build.yml`: same build/test steps on `pull_request`, without deploying. Dependabot: add `package-ecosystem: npm` weekly. README: what the site is, `npm install` / `npm run dev` (port 4321) / `npm test`, and "How to add…" for a talk, project, software package (including `featured`/`order`, media), master project, publication override (hide/feature/extra), student (edit `supervision.md`), and draft entries. Also explain how to refresh the committed caches (`npm run build` locally, commit `src/data/cache`).
- [ ] **Step 4: Run** `npm test && npm run build && npm run test:dist && npm run check`. Expected: all PASS.
- [ ] **Step 5: Commit** `"Add redirects, deploy workflow and README; remove Jekyll site"`
- [ ] **Step 6: Hand back to Henrik**, without pushing. Report the remaining TODOs: `site.yaml` email, unmatched legacy slugs (if any), and the GitHub Pages source setting, which must be "GitHub Actions" (it already is if the old deploy workflow was in use).
