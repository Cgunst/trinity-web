"""Print Lighthouse scores + failing audits from .lighthouseci/lhr-*.json."""
import glob
import json

CATS = ["performance", "accessibility", "best-practices", "seo"]
MIN = {"performance": 0.90, "accessibility": 0.95, "best-practices": 0.95, "seo": 0.95}

for path in sorted(glob.glob(".lighthouseci/lhr-*.json")):
    with open(path) as f:
        lhr = json.load(f)
    url = lhr.get("finalDisplayedUrl", lhr.get("requestedUrl", "?"))
    segs = [p for p in url.split("/") if p]
    page = segs[-1] if segs else "?"
    audits = lhr.get("audits", {})
    parts, bad = [], []
    for c in CATS:
        s = lhr.get("categories", {}).get(c, {}).get("score")
        if s is None:
            continue
        parts.append(f"{c}={round(s * 100)}")
        if s < MIN[c]:
            bad.append((c, s))
    print(f"LH-SCORE [{page}] " + " ".join(parts))
    for c, s in bad:
        failing = []
        for rg in lhr.get("categories", {}).get(c, {}).get("auditRefs", []):
            if rg.get("weight", 0) <= 0:
                continue
            a = audits.get(rg["id"], {})
            sc = a.get("score")
            if sc is not None and sc < 0.9:
                failing.append((round((1 - sc) * rg["weight"], 2),
                                rg["id"], a.get("displayValue", "")))
        failing.sort(reverse=True)
        print(f"::error::LH [{page}] {c}={round(s * 100)} failing audits (weight-sorted): "
              + "; ".join(f"{rid} {dv}".strip() for _, rid, dv in failing[:8]))

if not glob.glob(".lighthouseci/lhr-*.json"):
    print("::error::no LHR files found in .lighthouseci/")