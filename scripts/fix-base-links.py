#!/usr/bin/env python3
"""Replace hardcoded /trinity-web/ internal links with withBase() calls in .astro templates."""
import re, pathlib, sys

root = pathlib.Path('/home/hermes/wo/trinity-web')
files = [
    'src/pages/404.astro',
    'src/pages/visit/index.astro',
    'src/pages/about/pastor.astro',
    'src/pages/events/[slug].astro',
    'src/pages/events.ics.ts',
    'src/pages/events/[slug].ics.ts',
    'src/components/FormBlock.astro',
]

# href="/trinity-web/foo/bar/" -> href={withBase('/foo/bar/')}
astro_re = re.compile(r'href="/trinity-web(/[^"]*)?"')
# new URL('/events/...', site) -> new URL(withBase('/events/...'), site)
url_re = re.compile(r"new URL\('(/[^']+)'")

changed = []
for f in files:
    p = root / f
    text = p.read_text()
    orig = text
    text = astro_re.sub(lambda m: "href={withBase('" + (m.group(1) or '') + "')}", text)
    text = url_re.sub(lambda m: "new URL(withBase('" + m.group(1) + "')", text)
    if text != orig:
        p.write_text(text)
        changed.append(f)
        # ensure withBase import exists
        if 'withBase' in text and "lib/site'" not in text and 'from ' in text and "withBase" not in text.split('\n\n')[0]:
            pass
print('changed:', changed)

# ensure imports
import_targets = {
    'src/pages/404.astro': "../layouts/BaseLayout.astro",
    'src/pages/visit/index.astro': None,
    'src/pages/about/pastor.astro': None,
    'src/pages/events/[slug].astro': None,
    'src/pages/events.ics.ts': None,
    'src/pages/events/[slug].ics.ts': None,
    'src/components/FormBlock.astro': None,
}
