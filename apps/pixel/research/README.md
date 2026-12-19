# Colour reference provenance

Researched 17 December 2026. These are digital approximations, not spectrophotometer measurements. All pencil names and reference numbers are factual manufacturer identifiers; trademarks belong to their owners. Pixel is independent and is not endorsed by the manufacturers.

## Pencil ranges

| Range | References | Names and codes | Digital swatches |
| --- | ---: | --- | --- |
| Caran d’Ache Luminance 6901 | 100 | Manufacturer chart | Median RGB of the dense left portion of each chart swatch |
| Caran d’Ache Pablo | 120 | Manufacturer chart | Median RGB of the dense left portion of each chart swatch |
| Faber-Castell Polychromos | 140 | Current manufacturer chart, including the 2026 expansion | Original 120: manufacturer coloured chart. New 20: separately attributed digital approximations |

- **Luminance:** [manufacturer PDF](https://www.carandache.com/content_files/uploaded_doc/product/11257/colour_chart_luminance_en.pdf), retained as `luminance.pdf`.
- **Pablo:** [manufacturer PDF](https://www.carandache.com/content_files/uploaded_doc/product/10466/cartella_colori_pablo_it.pdf), retained as `pablo.pdf`. The chart contains English names alongside other languages. Historical manufacturer spellings, including “Primerose” in Luminance, are retained.
- **Polychromos current names:** [manufacturer PDF](https://www.faber-castell.com/-/media/Faber-Castell-new/PDF/en/Colourchart-Polychromos-Artists-colour-pencils.ashx), retained as `polychromos.pdf`. This is the August 2026, three-page blank swatching chart. It confirms all 140 codes, including current names “Salmon”, “Coral”, and “Beige red” for 130–132. Manufacturer spelling “Lazardite green” is retained for 204. This chart has no printed colour swatches.
- **Polychromos original 120 swatches:** [Faber-Castell manufacturer chart, retailer-hosted copy](https://s3-ap-southeast-2.amazonaws.com/wc-prod-pim/Asset_Documents/Faber-Castell%20Polycromos%20Colour%20Chart.pdf), retained as `polychromos-colour.pdf`. Factual RGB references are sampled from its filled colour rectangles, rendered through MuPDF's sRGB conversion. Gold, silver, and copper are flagged as metallic and excluded from all automatic matches.
- **Polychromos 20 new swatches:** [Javier Origin's digital reference chart](https://javierorigin.com/paletas-lapices-colores/carta/faber-castell-polychromos/). The source page is retained as `poly-page.html` so extraction can be repeated. Only the twenty new numerical hex references are used; manufacturer names/codes come from the manufacturer PDF. These are `source: "digital-reference"` in the catalogue, visibly labelled “New colour” in the app, and explained separately in its source notes. They are less authoritative than the original manufacturer swatches and are not official RGB specifications.

## Rebuilding

```sh
python3 -m pip install pymupdf
python3 scripts/build-catalogue.py
```

The script samples source PDFs at 3× resolution and takes the median of each RGB channel. For Caran d’Ache, it avoids number labels and the pale end of the swatch, and reduces the influence of white paper flecks. The chart's own simulated texture, paper tint and colour management remain part of this approximation. For Polychromos it samples the interior of the flat colour rectangle. Numeric codes map every swatch to the current official English name, rather than relying on an old chart's historical names. Data validation checks range counts, unique codes and valid colour values.

Every pencil in `src/data/pencils.json` has a series, number, name, approximate sRGB hex and source category. The original PDFs are research references, not distributed in `dist/`.

## General colour names

1,566 references from [Name that Color by Chirag Mehta](https://chir.ag/projects/ntc/), 2007. Original source: [ntc.js](https://chir.ag/projects/ntc/ntc.js), retained as `ntc.js` with its attribution notice. Used under [Creative Commons Attribution 2.5](https://creativecommons.org/licenses/by/2.5/). Pixel extracts only the hex/name table into `src/data/colour-names.json` and uses its own CIEDE2000 matching implementation rather than the original RGB/HSL matching algorithm. Names are descriptive references, not universal definitions.

The NTC source credits Resene Paints' RGB Values List (2001), Wikipedia, Crayola and colour-name dictionaries. See its original source notice and the linked project's credits.

## Additional naming libraries and colour families

Added 19 December 2026. Both libraries are bundled locally and use the same CIEDE2000 nearest-reference matching as Name that Color. Switching libraries does not change the sampled RGB or pencil rankings.

- **xkcd survey:** 949 entries from [Randall Munroe’s colour survey](https://xkcd.com/color/rgb/). The canonical [rgb.txt](https://xkcd.com/color/rgb.txt) declares [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The retained source is `xkcd-rgb.txt`; only the first letter is capitalised for display. Informal and playful survey wording is retained. The web page describes 954 entries; its notes explain that survey artifacts were removed from the downloadable file, which contains 949.
- **CSS web colours:** 148 opaque keyword/RGB pairs from the [CSS Color 4 named-colour table](https://www.w3.org/TR/css-color-4/#named-colors), retained as `css-named-colours.csv`. Aliases such as gray/grey remain separate references, so these represent 139 distinct RGB values. Transparent and context-dependent colours are excluded. Keywords are spaced and capitalised for readability (for example `darkslategray` → “Dark Slate Gray”); the factual RGB values are unchanged.

Rebuild these two JSON tables with `python3 scripts/build-colour-names.py`. It reads the retained snapshots and makes no network requests.

Families are Pixel’s own approximate descriptive categories, not claims of membership in a commercial palette. Hue, HSL lightness and CIELAB lightness/chroma distinguish Red, Orange, Yellow, Green, Teal, Blue, Purple, Pink, Brown and the neutrals Black, Grey and White. Neutral guards run before hue classification; darker warm colours are generally Brown, and lighter reds are Pink. Boundaries are heuristic and do not depend on the selected naming library. The NTC reference “Lotus” (#863C3C) is in the Red family. Saved colours preserve their chosen name and source; older saved colours default to the original NTC source. CSV exports include the family and source library.

## Matching method

sRGB is linearised using the IEC transfer function, converted to CIE XYZ, then CIELAB with D65 reference white and 2° observer. CIEDE2000 uses kL = kC = kH = 1. [Sharma, Wu & Dalal's implementation notes and test data](https://hajim.rochester.edu/ece/sites/gsharma/ciede2000/) supply the independent reference pairs tested in `src/lib/colour.test.ts`.

UI descriptions are heuristics, not validated pigment tolerances: ΔE < 3 “Very close”, < 8 “Close match”, < 15 “Similar shade”, otherwise “Nearest available”. Exact measurements would require physical pencil swatches under controlled paper, pressure, illumination and observer conditions. Pencil blending is not predicted.

## Assets and third-party software

- Example photo: **Luca Bravo**, Lago di Braies, via [Unsplash](https://unsplash.com/photos/body-of-water-near-mountain-during-daytime-ESkw2ayO2As). Source image `photo-1470770841072-f978cf4d019e`, bundled under the [Unsplash licence](https://unsplash.com/license).
- **DM Sans** and **Manrope**, Google Fonts, locally hosted under the SIL Open Font License. Licence files are beside the fonts in `public/fonts/`.
- **heic-to 1.6.7**, Hopper Gee, [source](https://github.com/hoppergee/heic-to), LGPL-3.0. Bundled as a separate, lazily loaded module; uses libheif. Its source and build instructions remain available at the linked repository. Distribution notices and licence are in `public/licenses/`.
- **utif2 4.1.0 / UTIF.js**, Photopea and contributors, [source](https://github.com/photopea/UTIF.js), MIT. TIFF decoding is isolated in a worker.
- **React**, MIT; **Lucide icons**, ISC. Dependency licences are preserved in the install and relevant distribution notices are included under `public/licenses/`.
