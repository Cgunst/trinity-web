"""Print Lighthouse scores from .lighthouseci/lhr-*.json; annotate failures."""
import glob
import json
import os

CATS = ["performance", "accessibility", "best-practices", "seo"]
MIN = {"performance": 0.90, "accessibility": 0.95, "best-practices": 0.95, "seo": 0.95}

for path in sorted(glob.glob(".lighthouseci/lhr-*.json")):
    with open(path) as f:
        lhr = json.load(f)
    url = lhr.get("finalDisplayedUrl", lhr.get("requestedUrl", "?"))
    parts, bad = [], []
    for c in CATS:
        s = lhr.get("categories", {}).get(c, {}).get("score")
        if s is None:
            continue
        parts.append(f"{c}={round(s*100)}")
        if s < MIN[c]:
            bad.append(f"{c}={round(s*100)} (min {round(MIN[c]*100)})")
    print(f"LH-SCORE {url}: " + " ".join(parts))
    if bad:
        print(f"::error::Lighthouse below threshold {url}: {', '.join(bad)}")

if not glob.glob(".lighthouseci/lhr-*.json"):
    print("::error::no LHR files found in .lighthouseci/")
