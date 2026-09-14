#!/usr/bin/env python3
"""One-shot migration: Jekyll _visualizations -> standalone pages in public/charts.

Each source file is a self-contained fragment (its own <style> plus markup) that
was previously injected into a Jekyll layout. Wrapping each one in a minimal HTML
document preserves it byte-for-byte and keeps its CSS out of the site stylesheet.
A JSON index of the results is written for the Astro listing page to read.
"""
import html
import json
import os
import re

SRC = os.environ.get("JEKYLL_SRC", "../obrien.vision-legacy/jekyll") + "/_visualizations"
DEST = "public/charts"
INDEX = "src/data/charts.json"

# Curated set. Several source files were successive drafts of the same figure
# (three sustainability models, four cost/income projections, two mobility maps);
# only the most developed version of each family is published, and each keeps a
# plain-English title rather than the working title it was drafted under.
KEEP = {
    "sankey-average-university-finance": (
        "Sector finances", "Where a university's money comes from and goes",
        "An interactive Sankey diagram of income and expenditure for an average UK university."),
    "uk-university-transaction-timeline": (
        "Sector finances", "University cash flow across the year",
        "How fee income, payroll and supplier payments fall across a university's financial year."),
    "uk-he-sustainability-projection-3": (
        "Sector finances", "Sector financial sustainability model, 2026-2035",
        "Consolidated projections for sector income, costs and surplus under central forecasts."),
    "uk-he-costs-projections": (
        "Sector finances", "University expenditure projections, 2026-2035",
        "Where sector costs are heading, broken down by category."),
    "uk-he-ug-cost-income-projection-4": (
        "Sector finances", "The demographic wave and its financial consequences",
        "Domestic demand, international recruitment and cost growth modelled together to 2035."),
    "market-versus-capped-fees": (
        "Fees and funding", "Capped fees against a market rate",
        "What undergraduate fees would be if the cap tracked costs, and what the gap has cost."),
    "uncapped-fees": (
        "Fees and funding", "The future of UK university fees",
        "Scenarios for the fee cap and their consequences for institutional income."),
    "cost-benefit-analysis": (
        "Fees and funding", "The value of a degree: costs against returns",
        "Graduate earnings premia set against the cost of study and the public subsidy."),
    "uk-research-by-subject": (
        "Fees and funding", "UKRI funding flows by subject",
        "An interactive explorer of research council allocations across disciplines."),
    "global-visa-difficulty-index-2026": (
        "International students", "International student visa difficulty index",
        "Comparative difficulty of obtaining a student visa across competitor destinations."),
    "study-difficulty-index-2026": (
        "International students", "Global study difficulty index",
        "An expanded index combining visa, cost and work-rights barriers by destination."),
    "international-mobility-expanded": (
        "International students", "Global international student flows",
        "Where internationally mobile students come from and where they go."),
    "the-compliance-reality": (
        "International students", "The compliance reality",
        "What international student compliance data does and does not show."),
    "guide-weightings": (
        "Measurement", "How university league tables are built",
        "The weightings behind the major UK rankings, and what moves an institution up them."),
}

GROUPS = ["Sector finances", "Fees and funding", "International students", "Measurement"]

TEMPLATE = """<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} — Justin O'Brien</title>
<meta name="description" content="{description}">
<link rel="canonical" href="https://obrien.vision/charts/{slug}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
.chart-return {{ font: 500 0.85rem/1 system-ui, sans-serif; padding: 1rem 1.25rem; background: #17243b; }}
.chart-return a {{ color: #fffdf8; text-decoration: none; }}
.chart-return a:hover {{ text-decoration: underline; }}
</style>
</head>
<body>
<div class="chart-return"><a href="/charts">&larr; All charts &middot; obrien.vision</a></div>
{content}
</body>
</html>
"""


def main():
    os.makedirs(DEST, exist_ok=True)
    os.makedirs(os.path.dirname(INDEX), exist_ok=True)
    entries = []

    for name in sorted(os.listdir(SRC)):
        if not name.endswith(".html"):
            continue
        slug = name[:-5]
        raw = open(os.path.join(SRC, name), encoding="utf-8").read()
        parts = re.split(r"^---\s*$", raw, maxsplit=2, flags=re.M)
        fm, content = (parts[1], parts[2]) if len(parts) >= 3 else ("", raw)

        def scalar(key):
            m = re.search(rf"^{key}:\s*(.*)$", fm, re.M)
            return m.group(1).strip().strip('"').strip("'") if m else ""

        if slug not in KEEP:
            continue
        group, title, description = KEEP[slug]
        date = scalar("date")
        # Liquid escaping is only meaningful to Jekyll.
        content = content.replace("{% raw %}", "").replace("{% endraw %}", "").strip()

        os.makedirs(os.path.join(DEST, slug), exist_ok=True)
        with open(os.path.join(DEST, slug, "index.html"), "w", encoding="utf-8") as fh:
            fh.write(TEMPLATE.format(
                title=html.escape(title, quote=True),
                description=html.escape(description, quote=True),
                slug=slug,
                content=content,
            ))

        entries.append({
            "slug": slug,
            "title": title,
            "group": group,
            "date": date,
            "description": description,
            "url": f"/charts/{slug}",
        })

    entries.sort(key=lambda e: (GROUPS.index(e["group"]), e["title"].lower()))
    missing = set(KEEP) - {e["slug"] for e in entries}
    if missing:
        raise SystemExit(f"curated charts missing from {SRC}: {sorted(missing)}")
    with open(INDEX, "w", encoding="utf-8") as fh:
        json.dump(entries, fh, indent=2, ensure_ascii=False)
        fh.write("\n")
    print(json.dumps({"charts": len(entries)}))


if __name__ == "__main__":
    main()
