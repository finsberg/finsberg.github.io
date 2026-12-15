# Personal academic website redesign (Astro): design

Date: 2026-12-15 · Repo: `finsberg/finsberg.github.io` · Deployed to GitHub Pages at https://finsberg.github.io

## Intent

Henrik Finsberg (Chief Research Engineer, Computational Physiology, Simula Research Laboratory) wants his personal
site to look modern and to put his research software and publications up front for collaborators, hiring
committees and prospective students. Today it is a 2016-era "academicpages" Jekyll fork. It looks dated, the
publication bot needs a self-hosted runner (Google Scholar blocks GitHub-hosted runners), and the software list is
hand-maintained.

## Goals

- A modern, calm, typographic look: mockup **"A · Editorial"** (see *Visual direction*), with automatic dark mode.
- All content is authored as **Markdown (+ small YAML/frontmatter)**. Adding a talk, project, package or student
  means adding or editing one file.
- **Publications fetched automatically** at build time from OpenAlex via ORCID `0000-0003-3766-2393`.
- **Software metadata fetched automatically** from GitHub (description, stars, latest release, last push).
- Software shown **grouped by topic**, with animations (GIFs from the packages' docs) or figures where available.
- Runs entirely on GitHub-hosted runners: a push to `main` deploys, plus a scheduled daily rebuild.

## Non-goals

- No CMS, no backend, no comments, no analytics (the current config has none enabled).
- No blog.
- No Google Scholar scraping. A Scholar link stays in the profile links.

## Anti-goals (failure even if it "works")

- Breaking existing inbound links. Every current URL must keep resolving (see *URL preservation*).
- A build that fails when OpenAlex or GitHub is down or rate-limited. It must fall back to cached data.
- A heavy, flashy site. Animation lives in the header trace and the software cards, nowhere else. Respect
  `prefers-reduced-motion`.
- Content that only a developer can edit (e.g. data hard-coded in components).

## Constraints

- GitHub Pages, deployed via GitHub Actions (`actions/upload-pages-artifact` + `deploy-pages`). This is already how
  the repo deploys.
- Node LTS. The devcontainer has had the Node feature and port forwarding (4321) added.
- Static output only (`output: 'static'`).
- Unauthenticated GitHub API is limited to 60 requests/hour. Use `GITHUB_TOKEN` in CI and optionally locally.

## Approaches considered

1. **Astro (chosen).** Content collections with schema-validated Markdown, build-time data fetching, zero JS by
   default with small client scripts for animations, MDX available. Cost: full rewrite and a switch from Ruby to Node.
2. **Modernized Jekyll.** Least disruption, but build-time API fetching and modern interactivity are awkward, and
   Jekyll is aging. It gets "looks modern" but not "try cool new things".
3. **Quarto.** Great for scientific writing and has listing pages, but offers limited design freedom (looks like docs).

Henrik picked Astro.

## Decided by Henrik

- Stack: Astro. Content in Markdown.
- Visual direction: mockup A (Editorial). Reference file: `.superpowers/mockups/a-editorial.html` (+ `ap.js`),
  git-ignored but present locally.
- Homepage order: intro → **Software** → **Publications** → (then my proposal: Projects, Talks).
- Software groups and membership (in this order):
  - **Cardiac tissue simulation**: fenicsx-beat, simcardemsx, fenicsx-pulse, fenicsx-ldrb, cardiac-geometriesx,
    cardiac-coordinates, ukb-atlas
  - **Cardiac single cell**: gotranx, odezoo, crossbridge, ap_features
  - **FEniCS tools**: scifem, io4dolfinx, dolfinx-adjoint
  - **Heart-on-chip**: mps, mps-motion
  (fenicsx-beat confirmed by Henrik.)
- **Homepage shows 3 packages per group** (Henrik's preference over a carousel), in this order:
  - Cardiac tissue simulation: **fenicsx-pulse, fenicsx-beat, simcardemsx**
  - Cardiac single cell: **odezoo, gotranx, crossbridge**
  - FEniCS tools: scifem, io4dolfinx, dolfinx-adjoint (all three; my call)
  - Heart-on-chip: mps, mps-motion (both; my call)
  Below each row, the group's remaining packages appear as one line of linked names
  ("Also: cardiac-geometriesx · cardiac-coordinates · ukb-atlas · fenicsx-ldrb"), so every package is one
  click away without more animation on the page. *My call: no auto-rotating carousel. Auto-rotation hurts
  readability and accessibility, and three fixed cards were Henrik's fallback preference.*
  Implementation: `featured: true` plus `order` in `software/<name>.md` selects and orders the homepage three.
- If no animation exists for a package, a figure is fine.
- Projects:
  - **Current:** MiCOR Insilico Shock Initiative (with Rallypoint One; replaces "Cardiac trauma"),
    K.G. Jebsen Centre for Brain Fluid Research (replaces/absorbs "Brain fluid"), HubMol, CareerEnhance.
  - **Completed:** IdentiPhy, SimCardioTest.
- Talks to add: CinC 2026 and FEniCS 2026 (details below).
- Teaching is no longer active. **Supervision goes on top** of that page, followed by **open master projects**, then
  past teaching.

## Information architecture and URLs

Nav: **Research** (`/projects/`) · **Software** (`/software/`) · **Publications** (`/publications/`) ·
**Talks** (`/talks/`) · **Supervision** (`/supervision/`) · **CV** (`/cv/`). The name in the header links home.
About lives at `/about/`.

### URL preservation (must keep working)

| Today | New |
|---|---|
| `/` | homepage |
| `/about/`, `/about.html` | About page (redirect `/about.html`) |
| `/publications/` | publications list |
| `/publication/<slug>` (37 pages, `permalink` in `_publications/*.md`) | per-paper page at the same path, or a redirect to the best match |
| `/talks/`, `/talks/<date>` | same |
| `/teaching/`, `/teaching/<year>-in1910` | redirect to `/supervision/#teaching` |
| `/projects/`, `/projects/<name>/` | same. Old `cardiac_trauma` redirects to `micor-isi`, `brain_fluid` to `kg-jebsen-brain-fluid` |
| `/software/`, `/softwares/<name>/` | `/software/` + `/software/<name>/`. Old paths redirect |
| `/cv/`, `/resume` | `/cv/` (redirect `/resume`) |
| `/supervision/`, `/md/`, `/supervision.html` | `/supervision/` (redirects for the others) |
| `/assets/presentations/*.pdf`, `/images/*`, `/files/*` | served unchanged from `public/` |

Builder: enumerate actual current URLs from the existing `permalink`/`redirect_from` frontmatter and collection
config before deleting the Jekyll site, and add an Astro `redirects` entry or static redirect page for each one
that changes. GitHub Pages has no server-side redirects, so Astro's static meta-refresh redirects are fine.

## Content model (all under `src/content/`)

Every collection is schema-validated (`src/content.config.ts`), so a typo in frontmatter fails the build with a
clear message.

- **`software/<name>.md`**: `title`, `repo` (`owner/name`), `group` (one of the group ids),
  `order` (optional), `featured` (bool), `image` (optional path in `public/` or URL; GIF/MP4/WebM/PNG),
  `docs` (optional URL, defaults to the repo homepage), `legacy` (bool), `projects` (list of project ids).
  The body is the long description. Stars, release, last push and the short description come from GitHub.
- **`software-groups.yaml`** (data file): ordered list of `{id, title, blurb}`. This is the "one file that controls
  grouping and order".
- **`projects/<id>.md`**: `title`, `short` (one line), `status: active|completed`, `period`, `url`,
  `partners` (list), `funding` (optional), `image` (optional), `order`. Body is the description.
- **`talks/<date>-<slug>.md`**: `title`, `date`, `venue`, `location`, `type` (seminar/conference/invited…),
  `slides`, `video`, `url`, `coauthors` (optional). Body is the abstract.
- **`supervision.md`**: a single Markdown page, edited by hand as today.
- **`master-projects/<slug>.md`**: `title`, `url` (Simula page), `cosupervisors`, `summary`, `open: true|false`.
- **`teaching/<course>.md`**: `title`, `institution`, `years` (list), `url`. Body is the description.
- **`pages/about.md`, `pages/cv.md`**: plain Markdown pages.
- **`publications-overrides.yaml`**: keyed by DOI (or OpenAlex id):
  `hide: true`, `featured: true`, `projects: [...]`, `pdf`, `code`, `slug` (to pin a legacy URL), plus
  `extra:` entries for works OpenAlex lacks. This is how Henrik curates without touching fetched data.
- **`site.yaml`**: name, role, one-sentence research statement, profile links (Scholar
  `NDPIHoEAAAAJ`, GitHub `finsberg`, ORCID, LinkedIn `henrik-finsberg-51664b53`, ResearchGate
  `Henrik-Finsberg`, email copied from `author.email` in the current `_config.yml`), photo
  (`images/profile-small.png`, converted to WebP/AVIF by `astro:assets`).

## Data fetching

Both fetchers run at build time from a small module (`src/lib/openalex.ts`, `src/lib/github.ts`), and each writes a
cache JSON that is **committed** (`src/data/cache/*.json`). Order: try the live API. On success, update the cache. On any
failure (network, rate limit, 5xx), warn and use the cache. The build never fails because an API is down.

### OpenAlex

- `GET https://api.openalex.org/works?filter=author.orcid:0000-0003-3766-2393&per_page=200&sort=publication_date:desc`.
  Optionally add `mailto=` for OpenAlex's polite pool, read from an env var (`OPENALEX_MAILTO`), never hard-coded.
- Keep types: `article`, `preprint`, `book-chapter`, `proceedings-article` (plus anything in `review`/`letter`
  if present). Drop `dataset`, `software` (Zenodo releases), `paratext`, `erratum`.
- Dedupe preprint vs. published version by normalized title (lowercase, strip punctuation, ≥0.9 similarity). Keep
  the published record as primary and attach the preprint link.
- Per paper: title, authors (Henrik bolded, matched on his OpenAlex author id `A5089294420`), venue
  (`primary_location.source.display_name`), year/date, DOI, open-access PDF (`best_oa_location.pdf_url`),
  citations, abstract (rebuilt from `abstract_inverted_index`).
- Author stats for the homepage: `cited_by_count`, `summary_stats.h_index` from `/authors/orcid:…`.

### GitHub

- `GET /repos/{owner}/{repo}` and `GET /repos/{owner}/{repo}/releases/latest` for each software entry
  (~18 repos, ~36 requests). Uses `GITHUB_TOKEN` if set.
- Repos (verified to exist): finsberg/fenicsx-beat, ComputationalPhysiology/simcardemsx, finsberg/fenicsx-pulse,
  finsberg/fenicsx-ldrb, ComputationalPhysiology/cardiac-geometriesx, ComputationalPhysiology/cardiac-coordinates,
  ComputationalPhysiology/ukb-atlas, finsberg/gotranx, ComputationalPhysiology/odezoo,
  ComputationalPhysiology/crossbridge, ComputationalPhysiology/ap_features, scientificcomputing/scifem,
  scientificcomputing/io4dolfinx, scientificcomputing/dolfinx-adjoint, ComputationalPhysiology/mps,
  ComputationalPhysiology/mps_motion. Legacy: ComputationalPhysiology/simcardems, finsberg/fenics_beat.

### Visual assets for software (download once into `public/software/`, commit)

- Animations (convert GIF → MP4/WebM, ≤1.5 MB each, keep a poster frame):
  fenicsx-beat `docs/_static/spiral_wave.gif` (4.7 MB; this is the spiral wave Henrik points to on
  https://finsberg.github.io/fenicsx-beat; use it as the card media) (and `ukb_atlas.gif`), simcardemsx
  `examples/circulation_biv/media/biv_clip.gif` (and `examples/rodero_05/media/rodero_heart.gif`).
- Figures: fenicsx-pulse `_static/readme.png`, fenicsx-ldrb `docs/_static/ukb_doste_fibers.png`,
  ukb-atlas `docs/_static/clipped.png`, gotranx `docs/_static/quick_start.png`.
- Others: no image. They get a generated group-themed animation (see below).

## Pages

### Homepage

```
 H. Finsberg        Research  Software  Publications  Talks  Supervision  CV
  (photo)  Henrik Finsberg
           Chief Research Engineer · Computational Physiology · Simula
           One-sentence research statement (serif)
           Scholar · GitHub · ORCID · Email      About me →
  ~~~/\___~~~/\___~~~   sweeping action-potential trace (canvas)
 Software                                                  All software →
  per group: title, three featured cards, then "Also: name · name · name" line
 Recent publications                    521 citations · h-index 15 · All →
  5 most recent (or featured) papers: year | title / authors / venue / [PDF][DOI]
 Research projects: the 4 current projects as cards
 Recent talks: latest 3
```

### Software page

The same groups in full, each card with the long description, stars, latest release, docs/GitHub links and linked
projects. Legacy group at the bottom (simcardems, fenics_beat). The per-package page at `/software/<name>/`
renders the Markdown body.

### Publications page

Grouped by year, filterable by type (All / Journal / Preprint / Book chapter) with a client-side search box (title
and author text). Each entry: title, authors (Henrik bold), venue, buttons PDF / DOI / Preprint / Code, citations.
Per-paper pages at `/publication/<slug>` with the abstract. Slugs for the 37 legacy entries are pinned (via
overrides, matched by title) so old URLs work.

### Research (projects)

Current projects first, then Completed. Card: image (optional), title, one-liner, period, partners. Project page:
description plus **auto-listed related software and publications** (anything tagged with the project id).

Seed content:
- **MiCOR Insilico Shock Initiative (MiCOR ISI)**, current. With Rallypoint One, USUHS MiCOR program and the Metis
  Foundation. Multi-scale computational models of hemorrhagic shock (cell → tissue → circulation): heart models
  under hemorrhage, acidosis, hypoxia and hypothermia; GPU-accelerated heart-rhythm simulation; hemodynamics of
  bleeding and resuscitation. Link: https://rallypoint1.com/#projects
- **K.G. Jebsen Centre for Brain Fluid Research**, current, 2024–2029. UiO (host), OUS, Simula. Brain fluids and
  their interaction with tissue, dementia diagnosis, brain cancer treatment. Link:
  https://www.med.uio.no/klinmed/english/research/centres/kg-jebsen-brain-fluid/index.html
- **HubMol: Hub Molecules of Metabolism and Signalling**, current. MSCA Doctoral Network (Horizon Europe),
  coordinated by UiT with UiB and Univ. Leipzig. Computational modelling of hub molecules. Link:
  https://uit.no/research/hubmol
- **CareerEnhance**, current, 2026–2029 (36 months). HORIZON-WIDERA-2025-06-ERA-01, coordinated by UiT, 20
  partners incl. Simula. Research-career development, ResearchComp. Link:
  https://uni-foundation.eu/project/careerenhance/
- **IdentiPhy**, completed (existing text).
- **SimCardioTest**, completed (existing text).
- Old "Cardiac trauma" and "Brain fluid" content is superseded by MiCOR ISI and KG Jebsen. Their text is
  reused where useful.

### Talks

Timeline grouped by year. New entries:
- **CinC 2026**: "An Open Source Ecosystem for Cardiac Modelling based on FEniCSx", H. N. T. Finsberg,
  J. S. Dokken. 22 September 2026, Madrid, Spain. Type: conference. Link: https://cinc.org/2026/Program/accepted/4.html
- **FEniCS 2026**: "Building a FEniCSx Ecosystem for Biomedical Research", 17 June 2026, Session 2 (Kernels,
  HPC deployment, and the wider FEniCS ecosystem), UChicago Center. Link: https://fenicsproject.org/fenics-2026/programme/

### Supervision (replaces Teaching in the nav)

1. **Supervision**: current students first with a "current" badge (PhD, MSc, interns, summer school), from the
   existing `supervision.md` content.
2. **Open master projects**: cards linking to Simula:
   - **Implementing High-Level ODE Solvers and Time Stepping in dolfinx** (with Jørgen Dokken).
     https://www.simula.no/education/masters-students/masters-projects/implementing-high-level-ode-solvers-and-time-stepping
     Summary: research time-integration methods and build an automated time-stepping framework for dolfinx,
     inspired by Irksome (Firedrake), then compare schemes on cardiac electrophysiology and mechanics problems.
   - **In-silico drug delivery in the human brain** (with Cécile Daversin-Catty, Miroslav Kuchta).
     https://www.simula.no/education/masters-students/masters-projects/silico-drug-delivery-human-brain
     Summary: reduced-order modelling and deep learning to make brain fluid-flow and drug-transport simulations
     fast enough for individual patients, with improved accuracy and uncertainty quantification.
   - **Modeling the electro-mechanics and hemodynamics of the heart** (with Joakim Sundnes).
     https://www.simula.no/education/masters-students/masters-projects/modeling-electro-mechanics-and-hemodynamics-heart-0
     Summary: build a Python cardiac simulator coupling electrophysiology, tissue mechanics and circulation, and
     study how wave propagation and active tension shape PV loops, ejection fraction, stress and strain.
   - **Patient-Specific Heart Mechanics and Biomarker Estimation from Medical Imaging** (with Nickolas Forsch).
     https://www.simula.no/education/masters-students/masters-projects/patient-specific-heart-mechanics-and-biomarker
     Summary: an MRI-to-biomarker pipeline in FEniCSx estimating e.g. wall stress, optionally with surrogate/ML
     models for speed.
3. **Past teaching** (`#teaching`): IN1910 Programming for scientific applications, UiO, 2019–2023, as one entry.

### CV, About

CV: existing Markdown restyled as a timeline. A print stylesheet gives a clean PDF. About: current About text
(bio, outside work). The homepage intro links to it.

## Visual direction (mockup A)

- Warm paper background (`#fbf8f3`), ink `#1d1b18`, muted `#6b655c`, single accent `#c8442b`. Dark mode
  (`prefers-color-scheme`) uses `#141311` / `#efe9df` / accent `#ff7a59`. Plus a manual toggle in the header,
  stored in `localStorage`.
- Serif display font for headings and lead text, system/sans for UI. Self-host a variable serif (e.g. Newsreader
  or Source Serif 4) and Inter via `@fontsource`. Builder's call.
- Max content width ~860px (homepage software rows may go to ~1100px).
- The header trace is a small canvas script, ported from `ap.js` `sweepTrace`.
- Software cards: `<video autoplay muted loop playsinline>` with poster. Cards play only while visible
  (IntersectionObserver). Under `prefers-reduced-motion`, show the poster only.
- Packages without media get a generated canvas animation by group: tissue → `beatingMesh`/`waveField`,
  single cell → `sweepTrace`, FEniCS tools → a small animated mesh-refinement pattern (builder designs it),
  heart-on-chip → `waveField`. Paused when off-screen.
- Astro View Transitions for smooth page navigation.

## Build, deploy, housekeeping

- New `.github/workflows/deploy.yml`: on push to `main`, on `schedule` daily (`0 5 * * *`) and on
  `workflow_dispatch`. Uses `actions/setup-node`, `npm ci`, `npm run build` with `GITHUB_TOKEN`, then
  `actions/upload-pages-artifact` + `actions/deploy-pages`. A PR workflow builds only.
- The scheduled build does **not** commit refreshed caches back. Caches are refreshed when Henrik builds
  locally and commits, or via a weekly `workflow_dispatch` job that opens a PR with updated cache JSON (builder's
  call; keep it simple).
- Remove: Jekyll files (`_config.yml`, `Gemfile`, `_includes`, `_layouts`, `_sass`, `assets/js|css` from the theme,
  `_data/comments`, unused archive pages, `markdown_generator`, `talkmap*` if present), `.github/workflows/scholar.yml`
  and `build_docs.yml`/`deploy_docs.yml`, `.pygscholar/`. Keep `assets/presentations/`, `files/`, `images/`
  (moved under `public/`).
- Dependabot: switch the ecosystem to `npm` plus `github-actions`.
- README: replace with short "how to add content" instructions (one section per collection) and how to run
  locally (`npm install`, `npm run dev`).
- Add `.superpowers/` to `.gitignore` (already done).

## Unknown content: placeholder policy (my call)

Never invent facts that go out under Henrik's name. Fields only Henrik can supply (e.g. HubMol `period`) are optional
in the schema and simply omitted when absent. The build prints a "missing content" list for any entry flagged
`draft: true`. Draft entries are hidden in production builds and shown with a "draft" badge in `npm run dev`.

## Left to the builder

- Exact fonts, spacing scale and component structure, within mockup A.
- Client-side search implementation on the publications page (a few lines of vanilla JS is enough).
- The FEniCS-tools generated animation.
- Redirect mechanism details, as long as every legacy URL resolves.
- Title-matching thresholds for preprint dedupe and legacy-slug pinning. Log unmatched legacy slugs at build time.
