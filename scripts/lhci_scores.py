"""Print median Lighthouse scores per URL from .lighthouseci/lhr-*.json."""
import glob
import json
import statistics
from urllib.parse import urlparse

CATS = ["performance", "accessibility", "best-practices", "seo"]
MIN = {"performance": 0.90, "accessibility": 0.95, "best-practices": 0.95, "seo": 0.95}

by_url: dict[str, dict[str, list[float]]] = {}
for path in sorted(glob.glob(".lighthouseci/lhr-*.json")):
    with open(path) as f:
        lhr = json.load(f)
    url = lhr.get("finalDisplayedUrl", lhr.get("requestedUrl", "?"))
    cats = by_url.setdefault(url, {c: [] for c in CATS})
    for c in CATS:
        s = lhr.get("categories", {}).get(c, {}).get("score")
        if s is not None:
            cats[c].append(s)

for url, cats in sorted(by_url.items()):
    page = [p for p in urlparse(url).path.split("/") if p][-1] or "?"
    parts, bad = [], []
    for c in CATS:
        if not cats[c]:
            continue
        med = statistics.median(cats[c])
        parts.append(f"{c}={round(med * 100)}")
        if med < MIN[c]:
            bad.append(f"{c}={round(med * 100)} < {round(MIN[c] * 100)}")
    print(f"::notice::LH-SCORE(median) [{page}] " + " ".join(parts))
    if bad:
        print(f"::error::Lighthouse below threshold {url}: {', '.join(bad)}")

if not by_url:
    print("::error::no LHR files found in .lighthouseci/")