# Verification

## Web art media and mixing — 20 December 2026

- **Scope:** web app only. The native iPhone source and its original reference resources were not changed. Changes are also integrated in `obrien.vision/apps/pixel`, preserving that copy's `/pixel` asset base and service-worker scope.
- **Automated checks:** all 52 tests pass in both web copies. Coverage includes the existing colour science, naming, sampling and gesture cases, plus catalogue validity/unique identifiers, a known Spectral.js yellow/blue result, practical inverse recipes, third-colour refinement, retained simpler alternatives, owned/medium filtering, transparent washes over dark paper, CSV parsing, import validation and preference recovery.
- **Builds:** standalone production build, embedded Pixel build and the full Astro website build pass. Non-blocking size notices cover the bundled colour catalogue and existing HEIC decoder. The embedded font URLs resolve successfully at runtime; Astro retains its unrelated schema-script hint.
- **Reproducibility:** all 40 added catalogue JSON files rebuild byte-identically from the retained source snapshots. The standalone and embedded web sources match except for their existing hosting adaptations. The catalogue has 7,863 references across 43 ranges; special finishes are retained but excluded from automatic suggestions.
- **Browser workflow (Chromium):** medium/range selection, pigment/opacity/permanence readouts, two/three-colour recipes, fewest-colours ordering, live crosshair refresh, paper choices, no-close-recipe notices, recipe saving and CSV export work. The CSV was independently parsed: all rows have the expected 13 columns, including the recipe and medium.
- **Kit/import:** an owned three-paint kit survives reload, filters single matches and recipe ingredients, and stays empty when changing to an unowned medium. Invalid palette JSON shows an actionable error. A quoted-name CSV imports into acrylic gouache, preserves pigment metadata and continues matching/mixing after reload.
- **Paper/model:** warm-cream paper changes the predicted wash; transparent washes on black paper do not claim a light-grey target can be reached. Digital approximations and the limited shortlist are described in the app and research notes.
- **Layout/accessibility:** headed Chromium was positioned on the built-in Retina display before visual inspection. Collapsed phone, expanded recipes, 390×844, 320×568 and 844×390 layouts have no horizontal document overflow. WCAG A/AA axe scans of expanded recipes and the production website report zero violations after giving the ratio bars an appropriate image role. This is automated checking, not full accessibility certification.
- **Production/offline:** the standalone preview and Wrangler's actual website routing at `/pixel` both calculate recipes after a network-disabled reload. The website returns its expected no-index and service-worker-allowed headers, resolves fonts and worker bundles under `/pixel/`, and registers the worker with `/pixel` scope. Browser artifacts and exported fixtures are under ignored `output/playwright/art-*` paths. These are the pre-deployment checks. Production releases follow the Git-backed Cloudflare Workers build from main.

These checks use digital references and browser emulation. Physical pencil/paint behaviour, a measured pigment gamut, physical-device performance and a future native iPhone port remain outside this web update.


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
