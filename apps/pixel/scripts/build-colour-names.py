"""Rebuild the additional naming libraries from their retained source tables.

xkcd: https://xkcd.com/color/rgb.txt (CC0)
CSS: https://www.w3.org/TR/css-color-4/#named-colors (factual keyword/RGB table)
Source snapshots retrieved 19 December 2026. No network access is needed.
"""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def write_library(filename, colours, expected):
    assert len(colours) == expected
    assert len({c['name'] for c in colours}) == expected
    (ROOT / 'src/data' / filename).write_text(json.dumps(colours, indent=2) + '\n')


xkcd = []
for line in (ROOT / 'research/xkcd-rgb.txt').read_text().splitlines():
    if not line or line.startswith('#'):
        continue
    name, hex_value = line.rsplit(maxsplit=1)
    xkcd.append({'name': name[0].upper() + name[1:], 'hex': hex_value})
write_library('xkcd-colour-names.json', xkcd, 949)

# Add spaces to CSS keywords for reading; the underlying RGB values are unchanged.
words = set('alice antique white aqua aquamarine azure beige bisque black blanched almond blue violet brown burly wood cadet chartreuse chocolate coral cornflower cornsilk crimson cyan dark goldenrod gray grey green khaki magenta olive orange orchid red salmon sea slate turquoise dodger firebrick floral forest fuchsia gainsboro ghost gold honeydew hot indian indigo ivory lavender blush lawn lemon chiffon light lime linen maroon medium midnight mint cream misty rose moccasin navajo navy old lace drab pale papaya whip peach puff peru pink plum powder rebecca rosy royal saddle sandy seashell sienna silver sky snow spring steel tan teal thistle tomato wheat smoke yellow deep dim'.split())
words.add('purple')


def readable(keyword):
    if not keyword:
        return []
    for word in sorted(words, key=lambda w: (-len(w), w)):
        if keyword.startswith(word):
            rest = readable(keyword[len(word):])
            if rest is not None:
                return [word.title(), *rest]
    return None


css = []
with (ROOT / 'research/css-named-colours.csv').open() as source:
    for row in csv.DictReader(source):
        parts = readable(row['keyword'])
        assert parts, row['keyword']
        css.append({'name': ' '.join(parts), 'hex': row['hex']})
write_library('css-colour-names.json', css, 148)
print('Built 949 xkcd and 148 CSS colour names.')
