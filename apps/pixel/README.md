# pixel.

A private, mobile-first colour companion for artists. Open a photograph, pick a point with the crosshair, and find its closest named colour and professional coloured pencils. This is the canonical website source for the unlisted app at **https://obrien.vision/pixel**.

## Run

Requires Node.js 22.12+ (or 24+) and npm. Run these commands from the **website repository root**:

```sh
npm install
npm run dev
```

Open **http://localhost:4321/pixel**. The site's `predev` hook installs Pixel's locked dependencies and builds it automatically. Re-run `npm run build:pixel` after editing this app while the Astro dev server is running. To use Pixel's own hot-reloading Vite server, run `npm run dev --prefix apps/pixel` and open `/pixel/` on the printed address.

```sh
npm test --prefix apps/pixel  # Colour science, catalogue, sampling and geometry
npm run build                # Build Pixel, then type-check and build the website
npm exec wrangler dev        # Preview exact production routing and worker headers
```

The website's normal push-to-main Cloudflare deployment publishes Pixel. Its build output is `public/pixel/`, copied by Astro into the website's `dist/pixel/`. It is omitted from site navigation and the sitemap and carries `noindex, nofollow` metadata and response headers. All assets, fonts, pencil references, and format decoders stay under `/pixel/`. The production app caches its own assets for offline use after the first visit; it never caches imported images. Add it to the home screen through the browser's Share or Install menu. The manifest and worker include the canonical `/pixel` URL without a trailing slash; `public/_headers` in the website root supplies the required `Service-Worker-Allowed: /pixel` response header.

## Using Pixel

- **Open:** the file picker offers Photos, camera, and files when the device supports them. Drag and drop or paste image data from the clipboard. The arrow beside Open image accepts direct image URLs when the host allows cross-origin access.
- **Explore:** tap or click anywhere to place the crosshair; drag the crosshair to adjust it. Drag elsewhere to pan the image, as before. Pinch with two fingers, scroll, or use the zoom buttons. Double-tap to zoom in or return to fit. Images open fully fitted; Fit and window resizing preserve the selected source pixel. Tapping the background does not pick a colour.
- **Sample:** choose one pixel or a circular average of 5, 11, 21, or 41 source pixels in diameter. The outlined circle shows the sampled area at the current zoom. At image edges only valid pixels contribute. The mean is arithmetic sRGB, over white for transparent areas.
- **Match:** filter Luminance, Polychromos, or Pablo. Lower CIEDE2000 ΔE means closer digital colour. Metallic pencils are catalogued but excluded from matching. On a phone, the closest pencil is visible immediately; expand the bottom panel to compare others.
- **Name:** choose Name that Color (the original default), xkcd survey, or CSS web colours beside the colour-family label. The nearest name changes; the sampled RGB, family and pencil matches stay the same. Pixel remembers the library on this device. Broad colour families such as Red, Green and Brown make evocative names easier to understand.
- **Keep:** tap the bookmark to save up to 40 colours locally. Saved names retain their original naming library when you switch libraries. Export CSV with RGB, hex, names, colour families, naming sources and the three nearest pencils. Existing saved colours remain compatible. Tap a saved swatch to view or remove it.
- **Focus:** expand the image to the whole app viewport and keep a compact colour readout.
- **Keyboard:** focus the viewer, then use arrows to sample adjacent image pixels; Shift moves 10 pixels. `+`/`−` zoom, `0` fits, `S` saves, `F` toggles focus, Escape exits focus, and Cmd/Ctrl+O opens an image.

## Formats and practical limits

Native browser decoders handle JPEG, PNG, WebP, AVIF, GIF, SVG and BMP, with additional local decoders for HEIC/HEIF and TIFF. Native decoding takes precedence for colour management and EXIF orientation. Animated formats are sampled as a still frame. TIFF displays the first page and honours its orientation; its fallback decoder does not apply embedded print profiles. HEIC fallback converts to sRGB and does not preserve HDR or wide gamut. Export an sRGB PNG for colour-critical comparisons.

No browser can read every proprietary image format. RAW, PSD and unsupported codecs need a JPEG or PNG export. Unsupported, empty, corrupt, excessively large, and cross-origin-blocked files produce actionable messages without replacing the current image.

The file limit is 100 MB. Viewer canvases are limited to 12 million pixels and 8,192 pixels per side to reduce mobile memory pressure. A visible note explains any resizing; sampling then uses that resized image. The TIFF fallback rejects images above 40 MP before decompressing them, and runs in a worker. HEIC decoding loads only when needed and also runs off the main thread.

## Colour references

The catalogue contains **360 pencils**: 100 Luminance, 120 Pablo, and 140 Polychromos (including the 2026 expansion). The application reports **approximate starting points**, not measured pigment matches. Paper, pressure, layering, lighting, camera profiles and screen calibration affect the result. In-app documentation links the original sources and explains these limitations.

See [research/README.md](research/README.md) for sources, reproducible extraction, and attribution. Manufacturer PDF reference files are retained for reproducibility, outside the deployed app. To rebuild the data, install PyMuPDF and run `python3 scripts/build-catalogue.py`.

## Project

React, TypeScript and Vite. Image processing is entirely on the device. No analytics, remote fonts, or upload endpoints. Only the naming preference and saved colour metadata are stored in localStorage. The example photo is bundled; opening an external image URL contacts that image's host directly.

Source files are under `src/`, factual reference data under `src/data/`, and offline static assets under `public/`. Browser verification artifacts are ignored under `output/playwright/`.
