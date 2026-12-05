"""Emit pa11y-ci JSON results as GitHub ::error:: annotations (max 20)."""
import json
import sys

try:
    with open("pa11y.json") as f:
        d = json.load(f)
except Exception as e:
    print(f"::error::pa11y.json unreadable: {e}")
    sys.exit(0)

# pa11y-ci --json shape: {"total": N, "passes": N, "errors": N, "results": [{"pageUrl","issues":[...]}]}
results = d.get("results", d if isinstance(d, list) else [])
n = 0
for r in results:
    page = r.get("pageUrl", "")
    for i in r.get("issues", []):
        if n >= 20:
            print("::error::(more issues truncated)")
            sys.exit(0)
        msg = f"{page} | {i.get('code','')}: {i.get('message','')}".replace("\n", " ")[:380]
        print("::error::" + msg)
        n += 1
tot = d.get("total", "?") if isinstance(d, dict) else "?"
print(f"::error::pa11y issues summary total={tot}")
