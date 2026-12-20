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

UI descriptions are heuristics, not validated pigment tolerances: ΔE < 3 “Very close”, < 8 “Close match”, < 15 “Similar shade”, otherwise “Nearest available”. Exact measurements would require physical pencil swatches under controlled paper, pressure, illumination and observer conditions. The web mixing guide below adds approximate predictions.

## Web art catalogue expansion — 20 December 2026

The web app has 7,863 references in 43 ranges, of which 1,367 are dry pencils in 13 ranges. Counts include special-finish entries retained for attribution but excluded from automatic suggestions. Counts describe the bundled references, not a promise of current full retail coverage. All additions live in `src/data/art/`, separate from `pencils.json` and the iPhone resources. `scripts/build-art-catalogues.py` rebuilds the JSON offline from retained snapshots under `research/media/`; it needs PyMuPDF. `src/data/art-catalogue.schema.json` documents the shared schema; runtime import validation and catalogue tests enforce names, codes, colours, medium and unique identifiers.

### Pencils, crayons and pastel pencils

Derwent charts were downloaded from the manufacturer's [colour-chart directory](https://www.derwentart.com/en-gb/c/about/innovation/colour-charts). Retained PDFs are named `derwent-{range}.pdf`. Manufacturer product numbers and shorter shade numbers are both preserved where printed; Lightfast uses the printed product number because its chart does not provide a separate shade code.

| Range | References | Manufacturer asset |
| --- | ---: | --- |
| Artists | 72 | [562007](https://media.accobrandspartner.com/a/562007) |
| Chromaflow | 150 | [562062](https://media.accobrandspartner.com/a/562062) |
| Coloursoft | 72 | [561991](https://media.accobrandspartner.com/a/561991) |
| Drawing | 66 | [569795](https://media.accobrandspartner.com/a/569795) |
| Lightfast | 100 | [561989](https://media.accobrandspartner.com/a/561989) |
| Procolour | 72 | [561999](https://media.accobrandspartner.com/a/561999) |
| Studio | 72 | [431951](https://media.accobrandspartner.com/a/431951) |
| Graphitint | 24 | [561993](https://media.accobrandspartner.com/a/561993) |
| Inktense Pencils | 100 | [561988](https://media.accobrandspartner.com/a/561988) |
| Inktense Blocks | 72 | [561984](https://media.accobrandspartner.com/a/561984) |
| Watercolour Pencils | 72 | [561981](https://media.accobrandspartner.com/a/561981) |
| Pastel Pencils | 72 | [561998](https://media.accobrandspartner.com/a/561998) |

Swatches are the median sRGB channels of a 3× raster crop inside each printed colour strip. This reduces paper flecks but does not remove simulated texture or turn a printed chart into a measured pigment. Manufacturer Blue Wool and ASTM D6901 lightfastness ratings retain their scale names. No cross-manufacturer rating conversion is inferred. Set-size membership is extracted from the printed coloured dots. A preset is exposed only when it accounts for exactly that many colours and same-size tin/box columns agree; different portrait/standard tins are not conflated. There is no “first N colours” assumption. Original chart words/spellings are retained, with PDF ligatures normalised for readability.

[Prismacolor Premier](https://javierorigin.com/paletas-lapices-colores/carta/prismacolor-premier/) (150), [Holbein Artists' Coloured Pencils](https://javierorigin.com/paletas-lapices-colores/carta/holbein-artists-colored-pencils/) (150) and [Castle Arts Gold](https://javierorigin.com/paletas-lapices-colores/carta/castle-arts-gold/) (120) use Javier Origin's public digital code/name/hex references, explicitly labelled as community approximations. Source HTML snapshots are retained. These are not manufacturer RGB specifications or spectrophotometer readings.

### Paints, markers, textiles and reference systems

- **Paints:** [SensualLogic artist colour data](https://sensuallogic.com/artistcolordata), retained as `sensuallogic.html`, supplies historical published mass-tone RGB values. Included ranges are Winsor & Newton Artisan (32), Artists' Oil (54), Designers Gouache (48), Galeria (30), Professional Acrylic (60); Ferrario 1919 Oil (30); Gamblin Artist Oil (45); Golden Heavy Body (35); Grumbacher Max (45) and Pre-Tested (44); Liquitex Heavy Body (22); Maimeri Polycolor (31); Schmincke Primacryl (32); Royal Talens Rembrandt Oil (39); Daler-Rowney System 3 (28); Vallejo Studio (27). Pigment codes, opacity and source permanence are included only when provided. Empty/malformed RGB rows are skipped. Seven visibly misaligned W&N oil rows (180, 722, 724, 725, 730, 731, 733) are excluded; the source maps several yellow/red names to unrelated hues. Gamblin repeats the ID “1” for every colour, so these entries use clearly labelled catalogue identifiers derived from the name, not invented manufacturer numbers. The Sennelier table is omitted because its medium is unspecified. These historical formulations should be checked against current tubes before treating pigment metadata as current.
- **Watercolour:** Schmincke Horadam Aquarell (110) from [freieFarbe e.V., Open Colour Systems Collection 2.0](https://freiefarbe.de/thema-farbe/software/), 2016. The German labels and RGB values are preserved through technical format conversion. The original `Schmincke Horadamaquar.gpl` is retained and distributed unchanged in `public/licenses/`, with the [CC BY-ND 4.0](https://creativecommons.org/licenses/by-nd/4.0/) attribution notice. It is a historical chart; gold and silver are flagged as special finishes.
- **Alcohol markers:** 358 Copic Sketch references from [sile/copic_colors](https://github.com/sile/copic_colors), MIT © Takeru Ohta. Retained Rust source and MIT notice. The colourless blender and fluorescent inks are excluded from matching. “Iridescent Mauve” is an ordinary marker colour name, not a special finish. These RGB references are community approximations, not measured ink.
- **Embroidery:** 454 DMC Cotton Floss entries from [adrianj/CrossStitchCreator's public CSV](https://github.com/adrianj/CrossStitchCreator/blob/master/CrossStitchCreator/Resources/DMC%20Cotton%20Floss%20converted%20to%20RGB%20Values.csv). Hex values are reconstructed from the explicit RGB channels because some source hex cells were corrupted into spreadsheet scientific notation. The source CSV is retained. These are factual approximate thread references, not an official DMC specification.
- **Miniature acrylics:** [Artur Skowronski / minipainter](https://github.com/ArturSkowronski/minipainter), MIT. Retained catalogues for Vallejo (222), Citadel (411), The Army Painter (419) and AK Interactive (613), plus licence. Ambiguous duplicate identifiers are omitted instead of choosing conflicting values or inventing codes. Most older entries lack manufacturer codes and are visibly labelled “Community reference”. Metadata/name heuristics exclude metallics, fluorescent products, shade/contrast/ink/speedpaint/technical products and non-paint media from ordinary pigment suggestions. The registry is imperfect; these are approximate community references, and the exclusion is deliberately conservative.
- **Reference systems:** 216 RAL Classic and 2,734 Munsell renotation references from [simiancraft/chromonym](https://github.com/simiancraft/chromonym), MIT. Retained TypeScript tables and licence. Munsell derives from public-domain RIT renotation data, adapted from illuminant C to D65 and rendered into sRGB; clipped colours cannot reproduce every physical chip. These systems are match-only. No Pantone library is bundled.

Colours from unbundled brands and media can be imported as personal JSON/CSV palettes. Acrylic gouache, hard/oil pastels and water-based/acrylic markers are supported by the shared schema and medium-specific mixing behaviour; the app clearly labels them “import a palette” until real swatches are available. It does not populate arbitrary brand labels with a generic paint table.

### Mixing model and inverse search

[Spectral.js 3.0.0](https://github.com/rvanwijnen/spectral.js), MIT © Ronald van Wijnen, is bundled locally with its licence. Physical oil/acrylic/gouache/miniature recipes use its spectral single-constant Kubelka–Munk model, including its luminance/tinting weighting and gamut mapping. No Mixbox code is included. Digital RGB cannot identify a unique real reflectance spectrum or real tinting strength; pigment codes are descriptive metadata, not inputs for measured-pigment simulation.

Pencil/pastel layering uses a weighted geometric mean of reconstructed spectral reflectance, with approximate surface coverage interpolated over the selected paper. Watercolour/water-soluble/transparent-marker washes multiply the paper reflectance by the estimated pigment transmission at different strengths. Transparent washes therefore cannot brighten black paper. These are illustrative optical approximations, not a measured finite-layer Kubelka–Munk implementation, and do not predict layer order, burnishing, solvent flow or pigment granulation. Coverage and strength are explicitly not paint-to-water measurements. Opaque paint never substitutes paper for a missing white pigment.

The inverse search operates only on the active medium/ranges and optional owned kit. Up to 28 candidates include the 12 closest single shades, light/dark modifiers and a spread across Lab, avoiding a shortlist containing only near-identical singles. All pairs are tested at 1:1, 2:1, 3:1, 4:1 and 8:1 in both orientations. The best 12 pair candidates can receive a small third modifier. Single-colour pressure/wash options are also evaluated. Candidate predictions are ranked by CIEDE2000, deduplicated by ingredients and retained across ingredient counts so “fewest colours” has actual alternatives. The search is heuristic rather than globally exhaustive. “No close recipe found” at ΔE ≥ 8 is an uncertainty flag, not proof of a physical gamut boundary.

The guide calculates on demand in a worker after a short debounce. Target/kit/paper changes terminate superseded work and hide old recipes immediately. Save/copy/export includes material identifiers, practical parts, predicted hex, ΔE and any paper/strength choice. Saved palettes from the earlier pencil-only app stay readable.

## Assets and third-party software

- Example photo: **Luca Bravo**, Lago di Braies, via [Unsplash](https://unsplash.com/photos/body-of-water-near-mountain-during-daytime-ESkw2ayO2As). Source image `photo-1470770841072-f978cf4d019e`, bundled under the [Unsplash licence](https://unsplash.com/license).
- **DM Sans** and **Manrope**, Google Fonts, locally hosted under the SIL Open Font License. Licence files are beside the fonts in `public/fonts/`.
- **heic-to 1.6.7**, Hopper Gee, [source](https://github.com/hoppergee/heic-to), LGPL-3.0. Bundled as a separate, lazily loaded module; uses libheif. Its source and build instructions remain available at the linked repository. Distribution notices and licence are in `public/licenses/`.
- **utif2 4.1.0 / UTIF.js**, Photopea and contributors, [source](https://github.com/photopea/UTIF.js), MIT. TIFF decoding is isolated in a worker.
- **React**, MIT; **Lucide icons**, ISC. Dependency licences are preserved in the install and relevant distribution notices are included under `public/licenses/`.
