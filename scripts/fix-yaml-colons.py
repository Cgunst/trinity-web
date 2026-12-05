#!/usr/bin/env python3
"""Quote YAML frontmatter values that contain ': ' (breaks plain scalars)."""
import re, pathlib, sys

root = pathlib.Path('/home/hermes/wo/trinity-web/src/content')
changed = []
for p in list(root.rglob('*.md')):
    lines = p.read_text().split('\n')
    if lines[0].strip() != '---':
        continue
    out = []
    in_fm = True
    for line in lines:
        if in_fm and line.strip() == '---' and out:
            in_fm = False
            out.append(line)
            continue
        if in_fm and re.match(r'^\s*-?\s*[\w-]+:\s', line):
            m = re.match(r'^(\s*(?:-\s*)?[\w-]+:\s)(.*)$', line)
            key, val = m.group(1), m.group(2)
            if val and not val.startswith(('"', "'", '[', '{', '|', '>')) and ': ' in val:
                val = '"' + val.replace('"', '\\"') + '"'
                line = key + val
        out.append(line)
    new = '\n'.join(out)
    if new != p.read_text():
        p.write_text(new)
        changed.append(str(p))
print('quoted:', *changed, sep='\n')
