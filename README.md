# obrien.vision

The personal and professional site of Justin O'Brien — psychologist, academic and AI
consultant working on the responsible use of artificial intelligence in UK higher
education.

It is a static [Astro](https://astro.build) site, deliberately built on the same stack as
[regulatedtofail.com](https://regulatedtofail.com) so that one toolchain and one set of
conventions cover both.

## Local development

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # type-checks, then writes the static site to dist/
npm run preview  # serve the built output
```

## Structure

| Path | What it holds |
|---|---|
| `src/pages/` | One file per page. `writing/[...slug].astro` renders the archive. |
| `src/layouts/` | `BaseLayout` (head, header, footer) and `PageLayout` (standard page furniture). |
| `src/components/` | `Header`, `Footer`, `Publications`. |
| `src/content/writing/` | The essay and note archive, as Markdown. |
| `src/data/site.ts` | Name, positioning, and the book and report metadata used across several pages. |
| `src/data/charts.json` | Generated index of the interactive figures. |
| `src/styles/global.css` | The whole visual system, in one file. |
| `public/charts/` | Self-contained interactive figures, served as-is. |
| `public/_redirects` | Cloudflare Pages redirects, including every old Jekyll URL. |

### Editing content

Facts that appear in more than one place — the ISBNs, the DOI, the positioning sentence —
live in `src/data/site.ts` and should be changed there, not in the pages.

To add a piece of writing, drop a Markdown file into `src/content/writing/` with
frontmatter matching `src/content.config.ts`:

```yaml
---
title: "A headline, not an opening line"
date: 2026-09-01
description: "One or two sentences; used in the index and as the meta description."
kind: essay        # or `note` for shorter pieces first published elsewhere
tags: ["higher-education"]
sourceUrl: "https://..."   # optional, if published elsewhere first
draft: false
---
```

The filename becomes the URL: `/writing/<filename>`.

## Deployment

Cloudflare Pages, from the `main` branch:

- build command: `npm run build`
- build output directory: `dist`
- Node.js version: a current LTS release

Add `obrien.vision` as the Pages custom domain. `public/_redirects` preserves the old
Jekyll permalinks (`/blog/`, `/YYYY/MM/DD/slug`, `/visualizations/...`), so existing
inbound links and citations continue to resolve.

## History

This site replaced a Jekyll site in September 2026. The old site, along with several
unrelated projects that had accumulated in the same repository, was moved to
`../obrien.vision-legacy/` rather than deleted. The one-shot migration scripts in
`scripts/migrate/` document exactly what was carried across and what was dropped; they
read from that legacy directory, or from `$JEKYLL_SRC`.
