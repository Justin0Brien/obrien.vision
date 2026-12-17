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
| `wrangler.jsonc` | Cloudflare deployment config: asset handling and the custom domain. |
| `public/charts/` | Self-contained interactive figures, served as-is. |
| `public/_redirects` | Redirect rules, including every old Jekyll URL. See [Deployment](#deployment). |
| `apps/pixel/` | Pixel's complete React/Vite source, tests, colour research and local assets. |
| `public/pixel/` | Generated Pixel production build; ignored by Git and rebuilt automatically. |
| `public/_headers` | Headers scoped to Pixel, including its offline-worker scope and no-index policy. |

### Pixel

Pixel is a standalone image and coloured-pencil explorer at **https://obrien.vision/pixel**.
It is deliberately absent from the site's navigation and sitemap, and requests no indexing.
It uses its own interface rather than the site's header, footer or styles.

The source lives in `apps/pixel/`. `npm run dev` and `npm run build` first install its
locked dependencies and build it into `public/pixel/`; Astro then serves or copies that
directory unchanged. Generated files are not committed. Use `npm run build:pixel` to
rebuild only Pixel, and `npm test --prefix apps/pixel` to run its colour and sampling tests.

All Pixel asset URLs begin `/pixel/`. Cloudflare's no-trailing-slash URL convention is
preserved: `/pixel/` redirects to `/pixel`. The app's worker has scope `/pixel`, permitted
by a header on `/pixel/sw.js`, and only handles `/pixel` and `/pixel/*`. It does not control
the rest of the website or cache imported images. Keep this scope, the manifest and the
asset base consistent if moving the app.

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

The site runs on **Cloudflare Workers** (static assets), not Cloudflare Pages and not
GitHub Pages. Both of those were used earlier; see [History](#history).

### How a change goes live

```sh
git push origin main
```

That is the whole process. Cloudflare Workers Builds watches `main`, runs the build, and
deploys. A push takes roughly a minute to appear. There is no manual deploy step and no
dashboard click needed for routine updates.

Pushes to other branches build and upload a *preview* version without touching
production, so opening a PR is safe.

### What is configured where

Almost everything lives in `wrangler.jsonc`, in this repository, on purpose — the
Cloudflare dashboard is redesigned frequently and menu paths go stale, whereas this file
does not:

| Setting | Value | Why |
|---|---|---|
| `name` | `obrien-vision` | The Worker's name. Must match the Workers Builds project. Note the hyphen: `obrien-vision` is the Worker, `obrien.vision` is the website. |
| `assets.directory` | `./dist` | Astro's build output. |
| `assets.html_handling` | `drop-trailing-slash` | Astro sets `trailingSlash: 'never'`, and Cloudflare's **default does the opposite**, serving `/about/`. Without this, canonical URLs fight each other. |
| `assets.not_found_handling` | `404-page` | Serves `dist/404.html` with a real 404 status rather than a 200. |
| `routes[].custom_domain` | `obrien.vision` | Attaches the apex domain. Cloudflare creates the DNS record and TLS certificate itself on deploy. |

The Workers Builds project settings, set once when it was created, are:

| Field | Value |
|---|---|
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Non-production branch deploy command | `npx wrangler versions upload` |
| Path | `/` |
| Runtime variables | none — this is a static site |

### DNS

The domain is registered with Cloudflare and Cloudflare is authoritative for it. The
records that should exist:

| Name | Type | Value | Notes |
|---|---|---|---|
| `obrien.vision` | A / AAAA | Cloudflare proxy IPs | **Created automatically** by the custom domain. Do not hand-edit. |
| `www.obrien.vision` | proxied | — | Serves a 301 to the apex via a Cloudflare redirect rule. |

`www` is deliberately *not* a second custom domain on the Worker. The redirect rule and a
custom domain would conflict; one canonical hostname is the point.

### Redirects

`public/_redirects` is copied verbatim into `dist/` at build time and read by Cloudflare.
It preserves every old Jekyll permalink — `/blog`, `/YYYY/MM/DD/slug`,
`/visualizations/...`, plus retired sections — so inbound links and citations keep
resolving. The per-post block at the top is generated by `scripts/migrate/migrate-posts.py`;
edit the static rules beneath it by hand.

The limit is 2,000 static and 100 dynamic rules. Current usage is well under that.

### Verifying a deploy

```sh
# Expect: HTTP/2 200, server: cloudflare
curl -sI https://obrien.vision | head -3

# Expect: 301 -> https://obrien.vision/writing
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' https://obrien.vision/blog

# Expect: 404
curl -s -o /dev/null -w '%{http_code}\n' https://obrien.vision/nope

# Expect: 301 -> https://obrien.vision/
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' https://www.obrien.vision/
```

To test the exact production routing locally, before pushing:

```sh
npm run build
npx wrangler dev            # honours _redirects, trailing slashes and the 404 page
npx wrangler deploy --dry-run   # validates wrangler.jsonc without deploying
```

`npm run preview` uses Astro's own server and does **not** apply `_redirects` or the
trailing-slash rules, so prefer `wrangler dev` when checking routing.

### Troubleshooting

**`curl` says "Could not resolve host" but `dig` resolves the domain fine.** This is a
macOS artifact, not a problem with the site: after a record has been absent,
`mDNSResponder` keeps a negative cache that `dig` and `host` bypass but `curl` and
browsers honour. It expires on its own within a few minutes. To confirm the site is
actually up in the meantime, resolve it yourself and skip the cache:

```sh
dig +short @1.1.1.1 obrien.vision A                      # get the real IP
curl --resolve obrien.vision:443:104.21.56.140 -sI https://obrien.vision
```

To clear it immediately:

```sh
sudo dscacheutil -flushcache && sudo killall -HUP mDNSResponder
```

**"You cannot create a Custom Domain on a hostname with an existing CNAME record."**
Something else still owns the apex record. Delete the conflicting record in Cloudflare
DNS, then redeploy; the custom domain cannot be attached over it.

**The build fails on a Node version.** Add a *build* variable `NODE_VERSION` = `22` in the
Workers Builds settings. This is separate from runtime variables, which stay empty.

**Pages serve with unexpected trailing slashes.** Check `html_handling` has not been
reset to the `auto-trailing-slash` default.

### Where things are in the Cloudflare dashboard

Menu paths change often — as of September 2026, the Worker is under **Compute → Workers →
`obrien-vision`**, and domains have their own **Domains** tab there (they previously lived
under Settings → Domains & Routes). If a path in this file no longer matches, prefer
changing `wrangler.jsonc` and pushing, which does not depend on the UI.

## History

This site replaced a Jekyll site in September 2026. The old site, along with several
unrelated projects that had accumulated in the same repository, was moved to
`../obrien.vision-legacy/` rather than deleted. The one-shot migration scripts in
`scripts/migrate/` document exactly what was carried across and what was dropped; they
read from that legacy directory, or from `$JEKYLL_SRC`.

Hosting moved at the same time. The Jekyll site was served by **GitHub Pages** from four
A records on the apex; that arrangement broke the moment the Astro rewrite landed on
`main`, because the `CNAME` file went with it and Pages had no site left to build. The
A records have since been deleted and GitHub Pages disabled. If GitHub Pages is ever
re-enabled by accident it will fail harmlessly, but it should stay off.

The original plan was Cloudflare *Pages*; by the time it was set up, Cloudflare had folded
Pages into Workers, so new projects use Workers Builds with static assets instead. This is
why some older notes and much of the wider internet still say "Pages".
