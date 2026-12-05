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
    print(f"::notice::LH-SCORE [{page}] " + " ".join(parts))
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

# Extra diagnostics: which elements caused layout shift / TBT tasks
for path in sorted(glob.glob(".lighthouseci/lhr-*.json")):
    with open(path) as f:
        lhr = json.load(f)
    audits = lhr.get("audits", {})
    ls = audits.get("cumulative-layout-shift", {})
    for item in (ls.get("details", {}) or {}).get("items", [])[:4]:
        n = item.get("node", {})
        sel = n.get("selector", n.get("nodeLabel", "?"))
        print(f"::error::CLS-ITEM {lhr.get('finalDisplayedUrl','?')} score={item.get('score')} {sel} {str(n.get('explanation',''))[:120]}")
    tbt = audits.get("total-blocking-time", {})
    for item in (tbt.get("details", {}).get("items", []) or [])[:5]:
        print(f"::error::TBT-ITEM {lhr.get('finalDisplayedUrl','?')} {item.get('url','')[:80]} {item.get('bucket','')} {item.get('scriptParseCompile','')} blocking={item.get('blockingTime','')}")

if not glob.glob(".lighthouseci/lhr-*.json"):
    print("::error::no LHR files found in .lighthouseci/")