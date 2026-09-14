#!/usr/bin/env python3
"""One-shot migration: Jekyll _posts -> Astro src/content/writing.

Drops duplicate reposts and off-topic pieces, classifies each surviving post as
an `essay` (long-form) or a `note` (originally a LinkedIn post), and rewrites
image paths to the new /images/writing/ location.
"""
import json
import os
import re
import shutil
import sys

SRC = os.environ.get("JEKYLL_SRC", "../obrien.vision-legacy/jekyll") + "/_posts"
DEST = "src/content/writing"
IMG_SRC = os.environ.get("JEKYLL_SRC", "../obrien.vision-legacy/jekyll") + "/assets/images/posts"
IMG_DEST = "public/images/writing"

# Later, shortened reposts of an earlier essay. The earlier one is kept in every
# case except university-ownership, where the later file is the one with the image.
DROP = {
    "2025-07-25-governmental-shrugs",
    "2025-07-05-university-ownership",
    "2025-07-10-flatpacks-not-ivory-towers",
    "2025-07-15-rightsizing-rant",
    "2025-07-28-beyond-the-balance-sheet",
    "2025-08-01-fixing-universities",
    "2025-07-20-why-cant-we-be-friends",
    # Off-message for a professional site.
    "2025-07-31-beating-the-odds",
    "2026-01-21-theres-a-glitch-in-the-google-maps-matrix",
}

# Titles that arrived as raw LinkedIn opening lines and read badly in an index.
RETITLE = {
    "2025-08-11-they-re-the-jenga-piece-you-daren-t-touch-the-quiet-support-holding-up-a-rickety":
        "The Jenga piece nobody dares touch",
    "2025-08-12-if-40-of-providers-are-in-deficit-why-are-vice-chancellor-packages-still-driftin":
        "Deficits down here, pay packets up there",
    "2025-08-13-britain-s-crazy-doctors-problem-the-challenges-facing-international-students-are":
        "Britain's “crazy doctors” problem",
    "2025-08-22-amidst-artificial-intelligence-hype-how-many-hypers-have-answered-the-question-w":
        "What is AI actually for?",
    "2025-09-12-here-s-my-opinionated-take-on-the-top-ten-uk-universities-most-likely-to-be-merg":
        "Ten universities most likely to be merged or subsumed",
    "2025-09-18-updated-uk-universities-are-still-on-a-knife-edge":
        "UK universities are still on a knife-edge",
    "2025-09-23-scrap-the-university-fee-cap-tomorrow-and-9-250-doesn-t-gently-adjust-to-inflati":
        "Scrap the fee cap tomorrow and £9,250 does not gently adjust",
    "2025-09-29-computer-says-yes-why-i-d-prefer-to-be-fired-by-ai-i":
        "Computer says yes: why I would rather be fired by an AI",
    "2025-10-06-university-college-london-isn-t-a-budget-carrier-but-it-just-learned-the-cost-of":
        "UCL learns the cost of overbooking",
    "2025-10-27-uk-universities-are-quietly-writing-off-millions-in-unpaid-international-tuition":
        "The quiet write-off of unpaid international tuition",
    "2025-11-11-set-a-high-stakes-online-exam-on-natural-language-processing-chatgpt-for":
        "A high-stakes online exam on ChatGPT, sat with ChatGPT",
    "2025-11-12-uk-research-funding-is-being-quietly-dismantled-and-rebuilt-while-most-universit":
        "UK research funding is being quietly rebuilt",
    "2025-11-25-there-is-a-distinct-grim-comedy-in-the-reports-emerging-from-staffordshire-unive":
        "The grim comedy at Staffordshire",
    "2025-11-26-universities-keep-telling-me-they-want-to-be-a-first":
        "Universities keep telling me they want to be “AI-first”",
    "2025-11-27-universities-are-busy-signing-big-ai-deals-to-give-every-student-a-copilot-or-st":
        "Every student a copilot: the campus AI deals",
    "2025-11-28-the-925-levy-on-international-students-is-not-about-investing-in-domestic-studen":
        "What the £925 international student levy is really for",
    "2026-01-13-last-week-i-posted-a-list-of-the-green-and-green-ish-universities-i-have-the-lea":
        "The green and green-ish universities",
    "2026-01-23-the-office-for-students-ofs-has-a-rule-about-university-accounts":
        "The OfS has a rule about university accounts",
    "2026-02-02-if-you-have-ever-wondered-how-uk-research-funding-works-you-are-not-alone":
        "How UK research funding actually works",
    "2025-10-15-do-you-recognise-this-face": "Do you recognise this face?",
    "2025-10-17-more-meh-than-menace": "More meh than menace?",
    "2025-10-21-inflation-link-vs": "Inflation link versus market rate",
    "2025-11-13-the-death-of-higher-education-has-been-greatly-exaggerated-again":
        "The death of higher education, greatly exaggerated",
    "2025-11-18-every-era-had-its-obvious-degree": "Every era had its obvious degree",
    "2026-01-15-it-s-red-university-day": "Red University Day",
    "2025-09-02-ai-is-in-a-terrible-hype-cycle": "AI is in a terrible hype cycle",
    "2025-08-18-are-graduate-salaries-the-wrong-way-to-measure-universities":
        "Are graduate salaries the wrong way to measure universities?",
}


def resolve_by_basename(basename):
    for root, _, files in os.walk(IMG_SRC):
        if basename in files:
            return os.path.join(root, basename)
    return None


def slugify(title):
    slug = title.lower()
    slug = slug.replace("&", " and ").replace("\u2019", "").replace("'", "")
    slug = re.sub(r"[^a-z0-9]+", "-", slug).strip("-")
    return re.sub(r"-{2,}", "-", slug)[:70].strip("-")


def scalar(fm, key):
    m = re.search(rf"^{key}:\s*(.*)$", fm, re.M)
    if not m:
        return ""
    return m.group(1).strip().strip('"').strip("'")


def yaml_list(fm, key):
    m = re.search(rf"^{key}:\s*\[(.*?)\]\s*$", fm, re.M | re.S)
    if not m:
        return []
    return [i.strip().strip('"').strip("'") for i in m.group(1).split(",") if i.strip()]


def q(value):
    return '"' + str(value).replace("\\", "\\\\").replace('"', '\\"') + '"'


def main():
    os.makedirs(DEST, exist_ok=True)
    os.makedirs(IMG_DEST, exist_ok=True)
    written, skipped, used_images, redirects, extra_images = 0, 0, set(), [], {}

    for name in sorted(os.listdir(SRC)):
        if not name.endswith(".md"):
            continue
        stem = name[:-3]
        if stem in DROP:
            skipped += 1
            continue

        raw = open(os.path.join(SRC, name), encoding="utf-8").read()
        parts = re.split(r"^---$", raw, maxsplit=2, flags=re.M)
        fm, body = parts[1], parts[2].lstrip("\n")

        date = stem[:10]
        old_slug = stem[11:]
        title = RETITLE.get(stem) or scalar(fm, "title")
        title = title.rstrip(".").strip()
        slug = old_slug if stem not in RETITLE else slugify(title)
        redirects.append((date, old_slug, slug))
        description = re.sub(r"\s+", " ", scalar(fm, "excerpt")).strip()
        if len(description) > 260:
            description = description[:257].rsplit(" ", 1)[0] + "…"
        tags = [t for t in yaml_list(fm, "tags") if t not in ("linkedin", "social-media")]
        source_url = scalar(fm, "linkedin_url")
        kind = "note" if "linkedin" in yaml_list(fm, "categories") else "essay"

        # The lead image is rendered by the layout, so drop the duplicate copy that
        # every migrated post carries as its first line of body text.
        body = re.sub(r"\A!\[[^\]]*\]\([^)]*\)\s*\n+", "", body)
        # These lines are furniture the new templates provide.
        body = re.sub(r"^\*Originally (posted on LinkedIn|published)[^\n]*\*\s*$", "", body, flags=re.M)
        body = re.sub(r"^\[View on LinkedIn\]\([^)]*\)\s*$", "", body, flags=re.M)
        # A leading H1 duplicates the page title.
        body = re.sub(r"\A#\s+[^\n]*\n+", "", body.lstrip())
        # Trailing hashtag runs are LinkedIn furniture, not prose.
        body = re.sub(r"(?:\s*#[A-Za-z][\w-]*)+\s*\Z", "", body)
        body = re.sub(r"\n{3,}", "\n\n", body).strip() + "\n"

        if not description or description.endswith("..."):
            plain = re.sub(r"[#*_>`\[\]]|\!\[[^\]]*\]\([^)]*\)", "", body)
            plain = re.sub(r"\s+", " ", plain).strip()
            sentences, description = re.split(r"(?<=[.!?]) ", plain), ""
            for sentence in sentences:
                if len(description) + len(sentence) > 200:
                    break
                description = (description + " " + sentence).strip()
            description = description or plain[:200].rsplit(" ", 1)[0]

        image = scalar(fm, "image") or scalar(fm, "thumbnail")
        new_image = ""
        if image:
            rel = image.replace("/assets/images/posts/", "")
            src_path = os.path.join(IMG_SRC, rel)
            if os.path.isfile(src_path):
                new_image = "/images/writing/" + rel
                used_images.add(rel)
            else:
                print(f"  missing image for {stem}: {rel}", file=sys.stderr)

        # Rewrite any surviving inline references to the old asset tree. Some post
        # bodies point at a shorter path than where the file actually sits, so each
        # reference is resolved by basename and recorded for copying.
        body = body.replace("/assets/images/posts/", "/images/writing/")
        for ref in set(re.findall(r"/images/writing/([^)\s\"]+)", body)):
            if os.path.isfile(os.path.join(IMG_SRC, ref)):
                used_images.add(ref)
            else:
                found = resolve_by_basename(os.path.basename(ref))
                if found:
                    extra_images[ref] = found
                else:
                    print(f"  unresolved image in {stem}: {ref}", file=sys.stderr)

        lines = [
            "---",
            f"title: {q(title)}",
            f"date: {date}",
        ]
        if description:
            lines.append(f"description: {q(description)}")
        lines.append(f"kind: {kind}")
        if tags:
            lines.append("tags: [" + ", ".join(q(t) for t in tags) + "]")
        if new_image:
            lines.append(f"image: {q(new_image)}")
        if source_url:
            lines.append(f"sourceUrl: {q(source_url)}")
        lines += ["---", "", body]

        open(os.path.join(DEST, slug + ".md"), "w", encoding="utf-8").write("\n".join(lines))
        written += 1

    for rel in sorted(used_images):
        dst = os.path.join(IMG_DEST, rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(os.path.join(IMG_SRC, rel), dst)

    for rel, source in sorted(extra_images.items()):
        dst = os.path.join(IMG_DEST, rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(source, dst)

    write_redirects(redirects)
    print(json.dumps({"written": written, "dropped": skipped, "images": len(used_images) + len(extra_images),
                      "renamed": sum(1 for _, o, n in redirects if o != n)}))


def write_redirects(redirects):
    """Cloudflare Pages _redirects. First match wins, so the per-post rules for
    renamed slugs must precede the generic dated-permalink rules."""
    lines = ["# Generated by scripts/migrate/migrate-posts.py — do not hand-edit the",
             "# per-post block; edit the static rules below it.",
             ""]
    renamed = [(d, o, n) for d, o, n in redirects if o != n]
    if renamed:
        lines.append("# Posts whose slug changed when LinkedIn opening lines became headlines.")
        for date, old_slug, new_slug in sorted(renamed):
            year, month, day = date.split("-")
            lines.append(f"/{year}/{month}/{day}/{old_slug}  /writing/{new_slug}  301")
            lines.append(f"/writing/{old_slug}  /writing/{new_slug}  301")
        lines.append("")
    lines.append(open("scripts/migrate/redirects-static.txt", encoding="utf-8").read().strip())
    lines.append("")
    with open("public/_redirects", "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines))


if __name__ == "__main__":
    main()
