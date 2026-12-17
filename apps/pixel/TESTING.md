# Verification

Verified locally on 17 December 2026.

- `npm run build`: passes TypeScript checking and production compilation. The only bundle warning is the intentionally separate, lazily loaded HEIC decoder (about 809 KB compressed); it does not block the initial app.
- `npm test`: 19 passing tests across colour conversion, published CIEDE2000 reference pairs, catalogue completeness, exact sampling, circular averaging, transparency, image edges, and gesture geometry.
- Runtime checks in Chromium and WebKit, including iPhone emulation: PNG, JPEG, WebP, GIF, BMP, AVIF, SVG, TIFF, an orientation-tagged TIFF, transparent images, a one-pixel image, and a real HEIC fixture. JPEG/AVIF and native HEIC colour conversion can vary slightly by browser; exact lossless RGB values were checked independently.
- Broken and empty imports preserve the previous image and show an actionable error.
- Keyboard panning reads the expected adjacent source pixel. A 5-pixel circular average agrees with an independently calculated 13-pixel mean.
- Real browser touch events: a two-finger pinch doubles scale while preserving the centre's sampled colour; two-finger panning updates source coordinates.
- Range filters, extra matches, copy controls, saved palette persistence, removal, CSV download and focus view checked through the rendered UI.
- Direct image URL success, cross-origin failure recovery, and cancellation races checked.
- Axe WCAG A/AA scans: no reported violations in the compact phone view, expanded details, desktop view, About, import and palette dialogs. This is automated coverage, not a claim of full accessibility certification.
- Responsive layouts checked at 1440×1000, 390×844, 320×568 and 844×390.
- Production offline check in a fresh browser session: app reloads with the network disabled and opens a HEIC file using cached local decoder assets. Caching handles static hosts that set `Vary: Origin`.
- Large-image check: a 4,000×4,000 PNG is reduced to 3,464×3,464, retains the expected sampled colour, and displays an explicit optimisation notice.
- Production dependencies: `npm audit --omit=dev` reports zero known vulnerabilities at verification time.

Browser smoke scripts, screenshots and fixtures are kept locally in the ignored `output/` directory. The original reference charts and the reproducible catalogue extraction script are part of the project. No physical iPhone or Android device was attached; mobile checks used browser emulation and synthesised touch events.

## Website integration

The complete obrien.vision build and Cloudflare deployment dry-run pass. Wrangler's local production router serves `/pixel` directly, redirects `/pixel/` to it, and applies Pixel-only headers. The app loads its own scripts, fonts, manifest and image under `/pixel/`. Browser checks confirm image sampling and range filtering, plus an offline page reload and HEIC import at the canonical slashless URL. The homepage remains outside the app worker's control. No existing HTML page links to Pixel, and the generated sitemap excludes it. The website's existing 404 and legacy redirects still resolve correctly.
