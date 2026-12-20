"""Rebuild the web-only art catalogues from retained, attributed source snapshots.

No network access at build time. Requires PyMuPDF for manufacturer PDF charts.
The original 360-pencil catalogue remains unchanged for the iPhone app.
"""
from pathlib import Path
from html import unescape
from statistics import median
import csv
import json
import re
import unicodedata
import fitz

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'research/media'
DEST = ROOT / 'src/data/art'
DEST.mkdir(exist_ok=True)


def clean(text):
    return ' '.join(unicodedata.normalize('NFKC', unescape(text)).split()).replace('Kingfi sher', 'Kingfisher')


def emit(id, brand, name, medium, source, method, colours, **extra):
    assert colours, id
    assert len({c['code'] for c in colours}) == len(colours), id
    for c in colours:
        assert c['name'] and re.fullmatch(r'#[0-9A-Fa-f]{6}', c['hex']), (id, c)
        c['hex'] = c['hex'].upper()
        if re.search(r'\b(gold|silver|copper|bronze|metallic|iridescent|interference|fluorescent)\b', c['name'], re.I):
            # Earth colours containing "gold" or "bronze" are ordinary pigments.
            if medium not in ('marker', 'reference') and (c['name'].lower() in ('gold', 'silver', 'copper', 'bronze') or re.search(r'metallic|iridescent|interference|fluorescent', c['name'], re.I)):
                c['specialEffect'] = True
    data = dict(id=id, brand=brand, name=name, medium=medium,
                provenance=dict(url=source, method=method, accessed='2026-12-20'), colours=colours, **extra)
    (DEST / (id + '.json')).write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
    print(id, len(colours))


# Printed manufacturer charts: sample the interior of the swatch immediately
# before each product number, using a channel median to reduce paper flecks.
DERWENT = [
    ('artists', 'Artists', 'pencil', 562007, 72),
    ('chromaflow', 'Chromaflow', 'pencil', 562062, 150),
    ('coloursoft', 'Coloursoft', 'pencil', 561991, 72),
    ('drawing', 'Drawing', 'pencil', 569795, 66),
    ('lightfast', 'Lightfast', 'pencil', 561989, 100),
    ('procolour', 'Procolour', 'pencil', 561999, 72),
    ('pastel-pencils', 'Pastel Pencils', 'pastel', 561998, 72),
    ('graphitint', 'Graphitint', 'water-soluble', 561993, 24),
    ('inktense', 'Inktense Pencils', 'water-soluble', 561988, 100),
    ('inktense-blocks', 'Inktense Blocks', 'water-soluble', 561984, 72),
    ('watercolour', 'Watercolour Pencils', 'water-soluble', 561981, 72),
]
SET_COLUMNS = {
    'artists': [6, 12, 24, 36, 72], 'chromaflow': [12, 24, 36, 48, 72, 100, 150],
    'coloursoft': [6, 12, 24, 36, 72, 72], 'drawing': [6, 6, 12, 24, 36, 72],
    'lightfast': [12, 24, 36, 72, 100, 100], 'procolour': [12, 24, 24, 36, 72, 72],
    'pastel-pencils': [6, 12, 12, 24, 36, 72, 72], 'graphitint': [12, 24],
    'inktense': [6, 12, 24, 36, 72, 72, 100], 'inktense-blocks': [12, 24, 36, 72],
    'watercolour': [12, 24, 36, 72, 72],
}
for slug, name, medium, asset, expected in DERWENT:
    page = fitz.open(SOURCE / ('derwent-' + slug + '.pdf'))[0]
    words = page.get_text('words')
    rows = [w for w in words if re.fullmatch(r'\d{7}|328\d{2}', w[4]) and 175 < w[1] < page.rect.height - 150]
    colours = []
    dots = [d['rect'] for d in page.get_drawings() if d['fill'] and 1 < d['rect'].width < 5 and abs(d['rect'].width - d['rect'].height) < .15 and max(d['fill']) - min(d['fill']) > .1]
    memberships = []
    for w in rows:
        x, y = w[0], (w[1] + w[3]) / 2
        # Keep the name separate from set-membership dots and the BW column.
        row = sorted([v for v in words if x - 1 <= v[0] < x + 160 and abs((v[1] + v[3]) / 2 - y) < 1.7], key=lambda v: v[0])
        text = clean(' '.join(v[4] for v in row))[len(w[4]):].strip()
        code_match = re.search(r'\s+([CP]?\d{1,4})$', text) if slug != 'lightfast' else None
        code = code_match[1] if code_match else w[4]
        colour_name = text[:code_match.start()].strip() if code_match else text
        crop = fitz.Rect(x - (49 if slug == 'graphitint' else 29), y - 3, x - 7, y + 3)
        pix = page.get_pixmap(matrix=fitz.Matrix(3, 3), clip=crop, colorspace=fitz.csRGB, alpha=False)
        channels = [int(median(pix.samples[i::3])) for i in range(3)]
        # Ratings are kept with their original scale; they are not normalised
        # into a fictitious common permanence rating across manufacturers.
        lf_x = 452 if slug == 'graphitint' else (652 if slug == 'chromaflow' and x > 300 else 335 if slug == 'chromaflow' else 539 if x > 300 else 280)
        rating = clean(' '.join(v[4] for v in words if abs(v[0] - lf_x) < 6 and abs((v[1] + v[3]) / 2 - y) < 2))
        colour = dict(code=code, name=colour_name, hex='#' + ''.join(f'{c:02X}' for c in channels), productCode=w[4])
        if re.fullmatch(r'[1-8](?:/[1-8])?', rating):
            colour['lightfastness'] = ('ASTM D6901 ' if slug == 'lightfast' else 'Blue Wool ') + rating
        table_dots = [r for r in dots if x + 120 < (r.x0 + r.x1) / 2 < lf_x - 3 and min(v[1] for v in rows) < r.y0 < max(v[3] for v in rows)]
        columns = sorted({round((r.x0 + r.x1) / 2, 1) for r in table_dots})
        membership = [any(abs((r.x0 + r.x1) / 2 - col) < .3 and abs((r.y0 + r.y1) / 2 - y) < 2 for r in table_dots) for col in columns]
        memberships.append(membership if len(columns) == len(SET_COLUMNS[slug]) else [])
        colours.append(colour)
    assert len(colours) == expected, (slug, len(colours))
    # Same-size portrait and standard tins can have different contents. Only
    # offer a size preset when every column with that size agrees, and the
    # chart accounts for exactly that many colours. Never assume the first N.
    if all(len(m) == len(SET_COLUMNS[slug]) for m in memberships):
        for size in sorted(set(SET_COLUMNS[slug])):
            indices = [i for i, s in enumerate(SET_COLUMNS[slug]) if s == size]
            if all(len({m[i] for i in indices}) == 1 for m in memberships) and sum(m[indices[0]] for m in memberships) == size:
                for c, m in zip(colours, memberships):
                    if m[indices[0]]: c.setdefault('setSizes', []).append(size)
    emit('derwent-' + slug, 'Derwent', name, medium, f'https://media.accobrandspartner.com/a/{asset}',
         'Manufacturer chart; median sRGB of printed swatches (digital approximation)', colours)

# Studio uses short colour numbers rather than the product numbers above.
page = fitz.open(SOURCE / 'derwent-studio.pdf')[0]
words = page.get_text('words')
colours = []
for w in words:
    if not (re.fullmatch(r'\d{1,2}', w[4]) and 170 < w[1] < 690 and (69 < w[0] < 76 or 344 < w[0] < 352)):
        continue
    x, y = w[0], (w[1] + w[3]) / 2
    name = clean(' '.join(v[4] for v in sorted(words, key=lambda v: v[0]) if x + 10 < v[0] < x + 145 and abs((v[1] + v[3]) / 2 - y) < 1.5))
    pix = page.get_pixmap(matrix=fitz.Matrix(3, 3), clip=fitz.Rect(x - 34, y - 3, x - 7, y + 3), colorspace=fitz.csRGB, alpha=False)
    colours.append(dict(code=w[4], name=name, hex='#' + ''.join(f'{int(median(pix.samples[i::3])):02X}' for i in range(3))))
assert len(colours) == 72, len(colours)
emit('derwent-studio', 'Derwent', 'Studio', 'pencil', 'https://media.accobrandspartner.com/a/431951', 'Manufacturer chart; median sRGB of printed swatches (digital approximation)', colours)

# Community digital swatches, explicitly distinguished from measured pigment.
for file, id, brand, name, slug, expected in [
    ('javier-prisma.txt', 'prismacolor-premier', 'Prismacolor', 'Premier', 'prismacolor-premier', 150),
    ('holbein.html', 'holbein-artists', 'Holbein', 'Artists’ Coloured Pencils', 'holbein-artists-colored-pencils', 150),
    ('castle-arts-gold.html', 'castle-arts-gold', 'Castle Arts', 'Gold', 'castle-arts-gold', 120),
]:
    html = (SOURCE / file).read_text()
    pattern = r'class="cp-seo-swatch" style="--cp-seo-swatch:(#[0-9A-Fa-f]{6})"[^>]*>.*?<strong>(.*?)</strong><small>(.*?)\s*·'
    colours = [dict(code=clean(code), name=clean(n), hex=h) for h, n, code in re.findall(pattern, html, re.S)]
    assert len(colours) == expected, (id, len(colours))
    emit(id, brand, name, 'pencil', f'https://javierorigin.com/paletas-lapices-colores/carta/{slug}/', 'Javier Origin community digital references; approximate, not measured pigment', colours)

# Public mass-tone measurements. Empty and malformed RGB rows are excluded.
# A handful of obviously misaligned W&N oil rows are excluded rather than
# silently assigning red RGB values to yellow paints (see provenance notes).
paint_names = [
 ('wn-artisan', 'Winsor & Newton', 'Artisan', 'oil'),
 ('wn-artists-oil', 'Winsor & Newton', 'Artists’ Oil Colour', 'oil'),
 None,
 ('wn-designers-gouache', 'Winsor & Newton', 'Designers Gouache', 'gouache'),
 ('ferrario-oil', 'Ferrario', '1919 Oil', 'oil'),
 ('wn-galeria', 'Winsor & Newton', 'Galeria', 'acrylic'),
 ('gamblin-oil', 'Gamblin', 'Artist Oil', 'oil'),
 ('golden-heavy-body', 'Golden', 'Heavy Body', 'acrylic'),
 ('grumbacher-max', 'Grumbacher', 'Max Water Mixable Oil', 'oil'),
 ('grumbacher-pretested', 'Grumbacher', 'Pre-Tested Professional Oil', 'oil'),
 ('liquitex-heavy-body', 'Liquitex', 'Heavy Body', 'acrylic'),
 ('maimeri-polycolor', 'Maimeri', 'Polycolor', 'acrylic'),
 ('schmincke-primacryl', 'Schmincke', 'Primacryl', 'acrylic'),
 ('wn-professional-acrylic', 'Winsor & Newton', 'Professional Acrylic', 'acrylic'),
 ('talens-rembrandt-oil', 'Royal Talens', 'Rembrandt Oil', 'oil'),
 None,  # The source does not identify Sennelier's medium.
 ('daler-rowney-system3', 'Daler-Rowney', 'System 3', 'acrylic'),
 ('vallejo-studio', 'Vallejo', 'Studio', 'acrylic'),
]
panels = re.findall(r'<div class="panel-heading".*?(?=<div class="panel-heading"|<h2>Historical)', (SOURCE / 'sensuallogic.html').read_text(), re.S)
for info, panel in zip(paint_names, panels):
    if info is None:
        continue
    id, brand, name, medium = info
    colours = []
    for row in re.findall(r'<tr>(.*?)</tr>', panel, re.S):
        cells = [clean(re.sub(r'<[^>]*>', '', c)) for c in re.findall(r'<td[^>]*>(.*?)</td>', row, re.S)]
        if len(cells) < 8 or not re.fullmatch(r'\d{1,3},\s*\d{1,3},\s*\d{1,3}', cells[2]):
            continue
        values = [int(c) for c in cells[2].split(',')]
        if max(values) > 255 or (id == 'wn-artists-oil' and cells[0] in ['180', '722', '724', '725', '730', '731', '733']):
            continue
        colour = dict(code=cells[0], name=cells[1], hex='#' + ''.join(f'{c:02X}' for c in values))
        pigments = re.findall(r'\b(?:P(?:B[krl]?|G|O|R|V|W|Y)|N(?:R|B[rk]?|Y))\d+\b', cells[7], re.I)
        if pigments: colour['pigments'] = pigments
        opacity = {'O': 'Opaque', 'SO': 'Semi-opaque', 'ST': 'Semi-transparent', 'T': 'Transparent'}.get(cells[5])
        if opacity: colour['opacity'] = opacity
        if cells[6]: colour['lightfastness'] = f'{brand} permanence {cells[6]}'
        colours.append(colour)
    if len({c['code'] for c in colours}) != len(colours):
        for c in colours:
            c['code'] = re.sub(r'[^a-z0-9]+', '-', c['name'].lower()).strip('-')
            c['codeType'] = 'catalogue'
    emit(id, brand, name, medium, 'https://sensuallogic.com/artistcolordata', 'SensualLogic published mass-tone sRGB measurements; historical reference, formulations may change', colours)

# OCSC watercolour chart: original bytes are retained and distributed unchanged.
# Only technical format conversion is applied; the German reference labels and
# numeric sRGB values are preserved. See the CC BY-ND 4.0 notice.
p = SOURCE / 'ocsc/OCSC_20_GPL/Schmincke Horadamaquar.gpl'
colours = []
for line in p.read_text().splitlines():
    m = re.fullmatch(r'\s*(\d+)\s+(\d+)\s+(\d+)\s+Schmincke (\d+) (.+)', line)
    if m:
        r, g, b, code, name = m.groups()
        colours.append(dict(code=code, name=name, hex='#' + ''.join(f'{int(c):02X}' for c in [r, g, b]), **({'specialEffect':True} if code in ['893','894'] else {})))
emit('schmincke-horadam', 'Schmincke', 'Horadam Aquarell · historical chart', 'watercolour', 'https://freiefarbe.de/thema-farbe/software/', 'freieFarbe e.V. OCSC 2.0 (2016), CC BY-ND 4.0; original German chart labels and sRGB values', colours)

# Copic's colourless blender and fluorescent inks cannot be represented as
# ordinary reflective colours, so they are retained but excluded from matching.
data = (SOURCE / 'copic.rs').read_text()
matches = re.findall(r'Color::new\(\s*"([^"]+)",\s*"([^"]+)".*?Rgb::new\((\d+),\s*(\d+),\s*(\d+)\)', data, re.S)
colours = [dict(code=c, name=n, hex='#'+''.join(f'{int(v):02X}' for v in [r,g,b]), **({'specialEffect': True} if c == '0' or c.startswith('F') else {})) for c,n,r,g,b in matches]
emit('copic-sketch', 'Copic', 'Sketch', 'marker', 'https://github.com/sile/copic_colors', 'sile/copic_colors; MIT-licensed community sRGB references, not measured ink', colours)

colours = [dict(code=r['Floss#'], name=r['Description'], hex='#'+''.join(f'{int(r[c]):02X}' for c in ['Red','Green','Blue'])) for r in csv.DictReader((SOURCE/'dmc.csv').open())]
emit('dmc-cotton', 'DMC', 'Cotton Floss', 'thread', 'https://github.com/adrianj/CrossStitchCreator', 'CrossStitchCreator published RGB lookup; approximate thread references', colours)

for provider, brand in [('vallejo', 'Vallejo'), ('citadel', 'Citadel'), ('army_painter', 'The Army Painter'), ('ak_interactive', 'AK Interactive')]:
    path = SOURCE / f'mini-{provider}.json'
    if not path.exists(): continue
    paints = json.loads(path.read_text())['paints']
    colours = []
    duplicate_ids = {paint['id'] for paint in paints if sum(v['id'] == paint['id'] for v in paints) > 1}
    for paint in paints:
        rgb = paint.get('rgb')
        if not rgb: continue
        # Ambiguous duplicate identifiers (sometimes even with different RGB)
        # cannot be reliably attributed to a specific manufacturer colour.
        if paint['id'] in duplicate_ids: continue
        code = paint.get('sku') or paint.get('product_code') or paint['id'].split('/')[-1]
        colour = dict(code=code, name=paint['name'], hex='#'+''.join(f'{int(rgb[c]):02X}' for c in 'rgb'))
        if not (paint.get('sku') or paint.get('product_code')): colour['codeType'] = 'catalogue'
        roles = set(paint.get('usage_roles', []))
        # Shade/contrast/ink/technical products are not ordinary opaque mixing
        # paints. Keep them in the attributed catalogue but do not recommend
        # them as equivalent ingredients in a heavy-body pigment model.
        if roles.intersection({'metallic', 'shade', 'contrast', 'speedpaint', 'ink', 'technical'}) or 'metallic' in paint.get('color_families', []) or re.search(r'metal|chrome|fluorescent|varnish|medium|thinner|\b(?:gold|silver|copper|bronze|brass|steel|aluminium|aluminum|pewter|chainmail|leadbelcher|ironbreaker|iron warriors|runefang)\b', paint['name'], re.I): colour['specialEffect'] = True
        colours.append(colour)
    emit('mini-'+provider.replace('_','-'), brand, 'Miniature acrylics', 'miniature', 'https://github.com/ArturSkowronski/minipainter', 'Artur Skowronski / minipainter (MIT), community RGB catalogue; entries without manufacturer codes use catalogue identifiers', colours)

for id, brand, name, file in [('ral-classic','RAL','Classic','chromonym-ral.ts'), ('munsell','Munsell','Renotation','chromonym-munsell.ts')]:
    data = (SOURCE / file).read_text()
    colours = []
    for line in data.splitlines():
        m = re.search(r"['\"]([^'\"]+)['\"]:\s*['\"](#[0-9a-fA-F]{6})['\"],?(?:\s*//\s*(.*))?", line)
        if m: colours.append(dict(code=m[1], hex=m[2], name=(m[3] or m[1])))
    emit(id, brand, name, 'reference', 'https://github.com/simiancraft/chromonym', 'Chromonym (MIT), approximate sRGB references; Munsell from public-domain RIT renotation data', colours)
