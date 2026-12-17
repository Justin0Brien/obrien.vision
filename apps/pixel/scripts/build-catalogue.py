"""Rebuild the factual colour catalogue from the reference files in research/.

Requires Python 3 and PyMuPDF (pip install pymupdf). No network access required.
See research/README.md for provenance, sampling details, and limitations.
"""
import json
import re
import statistics
from pathlib import Path

import fitz

ROOT = Path(__file__).resolve().parent.parent


def spans(page):
    return [s for b in page.get_text("dict")["blocks"]
            for line in b.get("lines", []) for s in line["spans"]]


def sample(page, rect):
    pix = page.get_pixmap(matrix=fitz.Matrix(3, 3), clip=rect,
                         colorspace=fitz.csRGB, alpha=False)
    rgb = [round(statistics.median(pix.samples[c::3])) for c in range(3)]
    return "#" + "".join(f"{c:02x}" for c in rgb)


catalogue = []
for series, expected in [("luminance", 100), ("pablo", 120)]:
    document = fitz.open(ROOT / "research" / f"{series}.pdf")
    page = document[0]
    text = spans(page)
    codes = [s for s in text if re.fullmatch(r"\d{3}", s["text"])
             and s["bbox"][1] > 110]
    assert len(codes) == expected
    for code in codes:
        x, y, _, _ = code["bbox"]
        labels = [s for s in text if abs(s["bbox"][0] - x) < 9
                  and 5 < s["bbox"][1] - y < 16
                  and " - " in s["text"]]
        label = min(labels, key=lambda s: s["bbox"][1])["text"]
        # Sample the dense left-hand portion of each printed pencil swatch,
        # above the number overlay; median rejects white paper flecks.
        hex_color = sample(page, fitz.Rect(x + 3, y - 20, x + 58, y - 5))
        catalogue.append({"series": series, "code": code["text"],
                          "name": label.split(" - ")[0].strip(),
                          "hex": hex_color, "source": "manufacturer-chart"})

# Current manufacturer chart supplies all 140 names and reference numbers.
document = fitz.open(ROOT / "research/polychromos.pdf")
poly_names = {}
for page in document:
    blocks = page.get_text("blocks")
    for block in blocks:
        match = re.fullmatch(r"(\d{3})\s+\*+\s*", block[4].strip())
        if not match:
            continue
        labels = [b for b in blocks if abs(b[0] - block[0]) < 1
                  and 5 < b[1] - block[1] < 20]
        lines = min(labels, key=lambda b: b[1])[4].strip().splitlines()
        name = " ".join(lines[1:]).strip()
        poly_names[match[1]] = name[0].upper() + name[1:]
assert len(poly_names) == 140, len(poly_names)

# The manufacturer's earlier coloured chart supplies the original 120 swatches.
document = fitz.open(ROOT / "research/polychromos-colour.pdf")
page = document[0]
poly_hex = {}
for s in spans(page):
    match = re.match(r"^(\d{3})(?:\s|$)", s["text"])
    if match and 180 < s["bbox"][1] < 750:
        x, y, _, _ = s["bbox"]
        poly_hex[match[1]] = sample(page, fitz.Rect(x - 17, y + 2, x - 5, y + 9))
assert len(poly_hex) == 120, len(poly_hex)

# Twenty new 2026 shades have no coloured manufacturer chart yet. Retain
# separately attributed, explicitly approximate digital references for these.
secondary = (ROOT / "research/poly-page.html").read_text()
new_hex = dict(re.findall(r"<small>(\d{3}) · (#[0-9A-Fa-f]{6})</small>", secondary))
for code, name in poly_names.items():
    original = code in poly_hex
    catalogue.append({"series": "polychromos", "code": code, "name": name,
                      "hex": poly_hex[code] if original else new_hex[code].lower(),
                      "source": "manufacturer-chart" if original else "digital-reference",
                      **({"metallic": True} if code in ["250", "251", "252"] else {})})

assert len(catalogue) == 360
assert len({(c["series"], c["code"]) for c in catalogue}) == 360
(ROOT / "src/data/pencils.json").write_text(json.dumps(catalogue, indent=2) + "\n")

ntc = (ROOT / "research/ntc.js").read_text()
names = [{"hex": "#" + h.lower(), "name": n}
         for h, n in re.findall(r'\["([0-9A-F]{6})", "([^"]+)"\]', ntc)]
assert len(names) > 1500
(ROOT / "src/data/colour-names.json").write_text(json.dumps(names, separators=(",", ":")) + "\n")
print(f"Built {len(catalogue)} pencil references and {len(names)} colour names.")
