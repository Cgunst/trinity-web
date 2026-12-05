#!/usr/bin/env python3
"""Depth-correct relative imports for components/ and lib/ in page files."""
import pathlib

pages = pathlib.Path('/home/hermes/wo/trinity-web/src/pages')
for p in pages.rglob('*.astro'):
    text = p.read_text()
    depth = len(p.parent.relative_to(pages).parts) + 1  # +1 to reach src/
    base = '../' * depth
    out = []
    for line in text.split('\n'):
        if ('/components/' in line or '/lib/' in line) and "from '" in line:
            start = line.index("from '") + 6
            end = line.index("'", start)
            target = line[start:end]
            # strip existing ../ prefixes
            stripped = target.lstrip('./')
            if stripped.startswith('components/') or stripped.startswith('lib/'):
                line = line[:start] + base + stripped + line[end:]
        out.append(line)
    new = '\n'.join(out)
    if new != text:
        p.write_text(new)
        print('fixed', p)
