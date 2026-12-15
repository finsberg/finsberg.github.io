# finsberg.github.io

Source of [finsberg.github.io](https://finsberg.github.io), built with [Astro](https://astro.build).
Everything you edit is Markdown or YAML under `src/content/`. Publications and GitHub stats are fetched automatically.

## Run locally

```bash
npm install
npm run dev        # http://localhost:4321, reloads on save
npm test           # unit tests
npm run build && npm run test:dist   # build the site and test the generated pages
```

Pushing to `main` deploys via GitHub Actions (`.github/workflows/deploy.yml`). The site also rebuilds every day at 05:00 UTC to pick up new publications and GitHub stats.

## Adding content

| I want to… | Edit |
|---|---|
| Add a talk | new file `src/content/talks/YYYY-MM-DD-short-name.md` |
| Add a research project | new file `src/content/projects/<id>.md` |
| Add a software package | new file `src/content/software/<name>.md` |
| Change software groups or their order | `src/content/software-groups.yaml` |
| Add/remove a student | `src/content/pages/supervision.md` |
| Add/close a master project | `src/content/master-projects/<slug>.md` |
| Hide, feature or add a publication | `src/content/publications-overrides.yaml` |
| Change name, role, intro sentence, profile links, email | `src/content/site.yaml` |
| Change the profile photo | replace `src/assets/profile.png` |
| Edit CV / About | `src/content/pages/cv.md`, `src/content/pages/about.md` |

The build checks every file against a schema (`src/content/schemas.ts`), so a typo like an unknown `group:` fails with a clear message.

Add `draft: true` to a talk, project or software entry to see it in `npm run dev` without publishing it.

### Talk

```markdown
---
title: An Open Source Ecosystem for Cardiac Modelling based on FEniCSx
date: 2026-09-22
venue: Computing in Cardiology (CinC) 2026
location: Madrid, Spain
type: conference          # seminar | conference | invited | workshop | lecture
url: https://cinc.org/2026/Program/accepted/4.html   # optional
slides: /assets/presentations/my-slides.pdf          # optional (put the PDF in public/assets/presentations/)
video: https://youtube.com/...                       # optional
coauthors: Jørgen S. Dokken                          # optional
---

Optional abstract in Markdown.
```

### Research project

```markdown
---
title: MiCOR Insilico Shock Initiative
short: One sentence shown on the cards.
status: active            # active | completed
period: 2024–2029         # optional
url: https://...          # optional
partners: [Partner A, Partner B]
funding: Horizon Europe   # optional
order: 1                  # position among projects
---

Longer description in Markdown.
```

Software and publications tagged with the project's id (the file name) are listed on the project page automatically.

### Software package

```markdown
---
title: fenicsx-beat
repo: finsberg/fenicsx-beat   # GitHub owner/name: stars, release and description are fetched from here
group: tissue                 # tissue | single-cell | fenics | heart-on-chip | legacy
featured: true                # one of the (max 3) cards shown on the homepage for this group
order: 2                      # card order among featured packages
video: /software/fenicsx-beat # optional: looping clip, expects .webm and .mp4 with this base name in public/software/
poster: /software/fenicsx-beat-poster.jpg
image: /software/foo.webp     # optional: a figure instead of a video
docs: https://...             # optional: defaults to the repo's homepage
projects: [identiphy]         # optional
---

Optional longer description (first paragraph is used on the card).
```

Packages without `video` or `image` get a small drawn animation that matches their group.
To turn a GIF into a small looping clip:

```bash
ffmpeg -i in.gif -movflags +faststart -pix_fmt yuv420p -vf "scale='min(720,iw)':-2,fps=24" -an public/software/NAME.mp4
ffmpeg -i in.gif -c:v libvpx-vp9 -b:v 0 -crf 40 -pix_fmt yuv420p -vf "scale='min(720,iw)':-2,fps=24" -an public/software/NAME.webm
ffmpeg -ss 2 -i public/software/NAME.mp4 -frames:v 1 public/software/NAME-poster.jpg
```

### Publications

Publications come from [OpenAlex](https://openalex.org) via ORCID `0000-0003-3766-2393`. Zenodo software releases, datasets, peer reviews and errata are left out, and a preprint is merged into its published version. To curate, edit `src/content/publications-overrides.yaml`:

```yaml
overrides:
  10.1126/science.ads9412:     # DOI, or OpenAlex id like W1234567890
    featured: true             # prefer on the homepage
    projects: [micor-isi]      # list on a project page
    code: https://github.com/...
  10.5281/zenodo.123:
    hide: true
extra:                         # papers OpenAlex doesn't know about
  - id: manual-my-paper
    title: My paper
    date: "2026-01-31"
    kind: journal              # journal | preprint | book | conference | thesis
    venue: Journal name
    doi: 10.1000/xyz           # optional
    url: https://doi.org/10.1000/xyz
    authors:
      - { name: Henrik Finsberg, isMe: true }
      - { name: Co Author }
```

### Cached data

OpenAlex and GitHub data are saved in `src/data/cache/` and committed. If an API is down or rate-limited, the build uses the saved copy instead of failing. Running `npm run build` locally refreshes these files; commit them occasionally so the fallback stays recent.

Optional CI secrets: `OPENALEX_API_KEY` (a free key from openalex.org; without it, OpenAlex shares a small daily budget per IP address).

## Layout

```
src/content/     your content (Markdown/YAML) + schemas.ts
src/pages/       page templates
src/components/  cards, list items, header/footer
src/lib/         OpenAlex/GitHub fetching, caching, animations
src/data/        cached API data, redirects for old URLs
public/          static files served as-is (images, slides, software media)
tests/           page tests (tests/dist) and fixtures
```
