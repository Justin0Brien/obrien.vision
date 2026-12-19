# Verification

## Interaction and colour naming update — 19 December 2026

- `npm test`: 40 passing tests, including off-centre picking/panning, edge and one-pixel image geometry, preserving source pixels through zoom/Fit/resize, three independent naming libraries, and broad colour families. The same 40 tests pass in the website copy under `apps/pixel/`.
- Both `npm run build` in the standalone app and the complete `npm run build` in `obrien.vision` pass. Existing HEIC bundle-size and website schema-script hints remain non-blocking.
- Chromium and WebKit 27.2 browser checks: images open fully fitted; clicking/tapping or dragging the crosshair changes the sampled point without moving the image; dragging elsewhere pans with the crosshair fixed. Zoom buttons and Fit preserve the selected source pixel. Blank space does not select a colour.
- Chromium touch events verify crosshair dragging, two-finger panning and pinch zoom; pinching doubles scale while retaining the centre's sampled colour. WebKit mobile emulation also verifies touch picking.
- All three naming libraries change the nearest name while preserving sampled RGB, family and pencil recommendations. The exact NTC “Lotus” reference is labelled Red family. Preferences, original saved names and naming sources survive reload. CSV fields were independently read back and checked.
- Focus view, resize, compact and expanded phone details, and the naming provenance dialog checked. Automated axe WCAG A/AA scans report no violations at 1440×1000, 390×844, 320×568 and 844×390. The short portrait layout keeps the lower controls within the viewport.
- The website build was served through Wrangler's production routing: canonical `/pixel`, trailing-slash redirect, assets under `/pixel/`, no-index headers, and the service worker's `/pixel` scope pass. A network-disabled reload, local image import and both new naming libraries work offline.
- Existing saved palette entries without a library retain their names and default to the original NTC source; unrecognised stored preferences fall back safely.
- The headed browser was moved to the MacBook's built-in Retina display before visual inspection. Mobile checks use browser emulation; no physical phone was attached.

Browser scripts, fixtures, CSV exports and screenshots are retained in the standalone project's ignored `output/playwright/` directory.

## Earlier format and decoder verification — 17 December 2026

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
