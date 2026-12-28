// Run against a production-mode or preview build served on loopback.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';

const base = process.env.TRINITY_TEST_BASE_URL || 'http://127.0.0.1:4321/trinity-web';
const landings = [['church', '/', 'Plan a Visit'], ['tcc', '/community-center/', 'Rent a Space']];
let browser;
before(async () => { browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] }); });
after(() => browser?.close());

function contrast(a, b) {
  const luminance = (hex) => {
    const srgb = hex.replace('#','').match(/../g).map((value) => Number.parseInt(value, 16) / 255);
    const lin = srgb.map((value) => value <= 0.04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
    return lin[0] * .2126 + lin[1] * .7152 + lin[2] * .0722;
  };
  const values = [luminance(a), luminance(b)].sort((x,y) => y-x);
  return (values[0] + .05) / (values[1] + .05);
}
const eps = .01;

test('church: worship times and confirmation note fit above the phone action bar without scrolling', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await page.goto(`${base}/`);
    await page.evaluate(() => document.fonts.ready);
    const schedule = page.locator('main .service-times:visible').first();
    assert.match(await schedule.innerText(), /Sunday worship:.*\d.*\d/i);
    assert.match(await schedule.innerText(), /being confirmed/i);
    const box = await schedule.boundingBox();
    const bar = await page.locator('.mobile-actions').boundingBox();
    const header = await page.locator('.site-header').boundingBox();
    assert.equal(await page.evaluate(() => scrollY), 0);
    const actions = await page.locator('.hero-copy .btn-row').boundingBox();
    assert.ok(actions.y + actions.height <= bar.y, 'Phone action bar overlaps the visit buttons');
    assert.ok(box.y >= header.y + header.height && box.y + box.height <= bar.y,
      `Schedule ends at ${box.y + box.height}, action bar starts at ${bar.y}`);
  } finally { await page.close(); }
});
for (const [brand, route, action] of landings) {
  test(`${brand}: design-token contrast in both system modes`, async () => {
    for (const colorScheme of ['light', 'dark']) {
      const page = await browser.newPage({ colorScheme });
      try {
        await page.goto(`${base}${route}`);
        const colors = await page.evaluate(() => {
          const style = getComputedStyle(document.documentElement);
          const keys = ['bg','surface','surface-alt','text','text-muted','link','focus','primary','accent','on-accent','tcc','on-tcc','border'];
          return Object.fromEntries(keys.map((key) => [key, style.getPropertyValue(`--color-${key}`).trim()]));
        });
        const check = (foreground, background, min) => {
          const ratio = contrast(colors[foreground], colors[background]);
          assert.ok(ratio >= min, `${brand}/${colorScheme}: ${foreground}/${background} ${ratio.toFixed(2)} < ${min}`);
        };
        for (const bg of ['bg','surface','surface-alt']) {
          check('text', bg, 7);
          for (const fg of ['text-muted','link','primary']) check(fg, bg, 4.5);
          for (const fg of ['focus','border']) check(fg, bg, 3);
        }
        check('on-accent','accent',4.5);
        check('on-tcc','tcc',4.5);
        check('bg','primary',4.5);
      } finally { await page.close(); }
    }
  });

  test(`${brand}: 320px at 200% text and 1440px, focus and fixed bars`, async () => {
    for (const width of [320, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      try {
        assert.equal((await page.goto(`${base}${route}`)).status(), 200);
        if (width === 320) await page.addStyleTag({ content: 'html { font-size: 200%; }' });
        await page.evaluate(() => document.fonts.ready);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${brand} overflows at ${width}`);
        assert.ok(await page.locator('header').getByRole('link', { name: action, exact: true }).isVisible());
        const main = page.getByRole('main');
        // The five arches yield to visitor information on very narrow screens.
        assert.equal(await main.locator('[data-mosaic-tile]:visible').count(), width === 320 ? 0 : 5);
        if (width === 320) {
          const menu = page.getByRole('button', { name: 'Menu' });
          await menu.click();
          assert.ok(await page.locator('header .cross-pill').isVisible());
          await page.keyboard.press('Escape');
          assert.equal(await menu.getAttribute('aria-expanded'), 'false');
        }
        for (const link of await main.getByRole('link').all()) {
          await link.evaluate((el) => { el.scrollIntoView({ block: 'nearest', behavior: 'instant' }); el.focus({ preventScroll: true }); });
          const state = await link.evaluate((el) => {
            const header = document.querySelector('.site-header');
            const bar = document.querySelector('.mobile-actions');
            const box = el.getBoundingClientRect();
            return { top: box.top, bottom: box.bottom, upper: Math.max(0, header.getBoundingClientRect().bottom), lower: bar.offsetHeight ? bar.getBoundingClientRect().top : innerHeight };
          });
          const fits = state.bottom - state.top <= state.lower - state.upper;
          assert.ok(state.top + 2 >= state.upper && (fits ? state.bottom <= state.lower + 2 : state.top < state.lower), `${brand}/${width} focused ${await link.textContent()} hidden: ${JSON.stringify(state)}`);
        }
        if (width === 320) {
          const bar = page.locator('.mobile-actions');
          for (const button of await bar.getByRole('link').all()) assert.ok((await button.boundingBox()).height >= 48);
          await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
          const clearance = await bar.evaluate((el) => el.getBoundingClientRect().top - document.querySelector('footer').getBoundingClientRect().bottom);
          assert.ok(clearance >= -eps, `${brand} bottom bar covers footer`);
        }
        assert.deepEqual(errors, []);
      } finally { await page.close(); }
    }
  });

  test(`${brand}: no JS and reduced motion preserve content; dismissal reserves its space`, async () => {
    for (const javaScriptEnabled of [false,true]) {
      const page = await browser.newPage({ javaScriptEnabled, reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
      try {
        await page.goto(`${base}${route}`);
        const heading = page.getByRole('heading', { level: 1 });
        assert.ok(await heading.isVisible());
        for (const section of await page.locator('main section').all()) {
          assert.ok(await section.isVisible());
          assert.ok(await section.evaluate((e) => Number(getComputedStyle(e).opacity) === 1 && Number(getComputedStyle(e.firstElementChild).opacity) === 1));
        }
        const bar = page.locator('[data-cross-site-bar]');
        assert.ok(await bar.getByRole('link').isVisible());
        if (!javaScriptEnabled) {
          assert.ok(await page.locator('header .cross-pill').isVisible());
        } else {
          const before = await heading.boundingBox();
          await bar.getByRole('button').click();
          assert.equal((await heading.boundingBox()).y, before.y);
          await bar.locator('a').waitFor({ state: 'hidden' });
          await page.reload();
          await bar.locator('a').waitFor({ state: 'hidden' });
        }
      } finally { await page.close(); }
    }
  });

  test(`${brand}: initial transfer fits the JS and stylesheet budget`, async () => {
    const page = await browser.newPage();
    const responses = new Map();
    try {
      page.on('response', (response) => {
        const type = response.request().resourceType();
        if (type === 'script' || type === 'stylesheet') responses.set(response.url(), { type, response });
      });
      await page.goto(`${base}${route}`);
      await page.waitForLoadState('networkidle');
      let js = await page.locator('script:not([src]):not([type="application/ld+json"])').evaluateAll((scripts) => scripts.reduce((n, script) => n + new TextEncoder().encode(script.textContent || '').length, 0));
      let css = gzipSync(await page.locator('style').evaluateAll((styles) => styles.map((style) => style.textContent).join('\n'))).length;
      for (const { type, response } of responses.values()) {
        const bytes = await response.body();
        if (type === 'script') js += bytes.length;
        else css += gzipSync(bytes).length;
      }
      assert.ok(js <= 100_000, `JS ${js} bytes`);
      assert.ok(css <= 50_000, `gzip CSS ${css} bytes`);
      console.log(`${brand}: JS ${js} bytes, gzip CSS ${css} bytes`);
    } finally { await page.close(); }
  });
}

test('navigation leaves room for the page and never offers unverified Center directions', async () => {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    try {
      for (const [, route] of landings) {
        await page.goto(`${base}${route}`);
        await page.evaluate(() => document.fonts.ready);
        const head = await page.locator('header').boundingBox();
        assert.ok(head.height <= 96, `${route} header takes ${head.height}px at ${width}`);
        assert.ok(head.y + head.height <= 205, `${route} notices and navigation push content too far down`);
      }
      const actions = page.locator('.mobile-actions');
      assert.doesNotMatch(await actions.textContent(), /Directions/i);
      assert.equal(await actions.getByRole('link', { name: 'Rooms', includeHidden: true }).getAttribute('href'),
        new URL(`${base}/community-center/spaces/`).pathname);
      await page.goto(`${base}/community-center/spaces/gym/`);
      assert.equal(await page.locator('.site-nav a[aria-current="location"]').innerText(), 'Spaces');
      await page.goto(`${base}/community-center/spaces/`);
      assert.equal(await page.locator('.site-nav a[aria-current="page"]').innerText(), 'Spaces');
    } finally { await page.close(); }
  }
});

test('the first screen offers the actual visit and community choices, not editorial notes or blank photo frames', async () => {
  for (const width of [390, 1024, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 } });
    try {
      for (const [brand, route] of landings) {
        await page.goto(`${base}${route}`);
        await page.evaluate(() => document.fonts.ready);
        const main = page.getByRole('main');
        const limit = (await page.locator('.mobile-actions').boundingBox())?.y ?? page.viewportSize().height;
        assert.equal(await main.locator('figure:not(:has(img))').count(), 0, `${brand}: do not render empty photo boxes`);
        assert.doesNotMatch(await main.innerText(), /\[\[(?:TODO|PHOTO)|photo coming/i);
        const destinations = brand === 'church'
          ? ['/visit/', 'https://www.youtube.com/', 'https://maps.google.com/']
          : ['/community-center/market/', '/community-center/pantry/', '/community-center/rent/', '/community-center/spaces/'];
        for (const path of destinations) {
          const match = path.startsWith('https:') ? `a[href^="${path}"]` : `a[href="${new URL(base + path).pathname}"]`;
          const box = await main.locator(match).first().boundingBox({ timeout: 2000 });
          assert.ok(box && box.height >= 44 && box.y + box.height <= limit, `${brand} ${path} unreachable at ${width}: ${JSON.stringify(box)}`);
        }
        if (brand === 'church') {
          const schedule = main.locator('.service-times');
          assert.equal(await schedule.count(), 1, 'one schedule in reading order for all breakpoints');
          const box = await schedule.boundingBox();
          assert.ok(box.y + box.height <= limit, `worship times not in viewport at ${width}`);
        }
      }
    } finally { await page.close(); }
  }
});

test('desktop navigation labels fit on one line at intermediate widths', async () => {
  const page = await browser.newPage();
  try {
    for (const [,route] of landings) {
      await page.goto(`${base}${route}`);
      await page.evaluate(() => document.fonts.ready);
      for (const width of [993, 1024, 1217, 1280, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const wrapping = await page.locator('header nav a').evaluateAll(links => links.filter(link => {
          const box = link.getBoundingClientRect();
          const text = new Range();
          text.selectNodeContents(link);
          return !box.width || box.right > innerWidth || text.getBoundingClientRect().height > parseFloat(getComputedStyle(link).lineHeight) + 2;
        }).map(link => link.textContent.trim()));
        assert.deepEqual(wrapping, [], `hidden or wrapped links at ${route} ${width}`);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }
    }
  } finally { await page.close(); }
});

// Playwright can resize text and measure layout even when site scripts are disabled.
async function doubleText(page) {
  const [before, after] = await page.evaluate(async () => {
    const root = document.documentElement;
    const before = parseFloat(getComputedStyle(root).fontSize);
    root.style.fontSize = '200%';
    const after = parseFloat(getComputedStyle(root).fontSize);
    await document.fonts.ready;
    return [before, after];
  });
  assert.equal(after, before * 2, `Text did not double on ${page.url()}`);
}

for (const javaScriptEnabled of [true, false]) {
  test(`all pages fit at 1024px and 200% text ${javaScriptEnabled ? 'with' : 'without'} JavaScript`, async t => {
    // Use the actual build, not a crawl: even unlinked events and the 404 page count.
    const dist = process.env.TRINITY_TEST_DIST || 'dist';
    const files = readdirSync(dist, { recursive: true }).filter(file => file.endsWith('.html')).sort();
    for (const required of ['index.html', join('community-center', 'index.html'), '404.html']) {
      assert.ok(files.includes(required), `Missing ${required} in ${dist}`);
    }
    const page = await browser.newPage({ viewport: { width: 1024, height: 768 }, javaScriptEnabled, reducedMotion: 'reduce' });
    const overflow = [];
    try {
      for (const file of files) {
        const route = '/' + file.split(sep).map(encodeURIComponent).join('/').replace(/(^|\/)index\.html$/, '$1');
        const response = await page.goto(`${base}${route}`);
        assert.equal(response?.status(), 200, route);
        assert.ok((await response.body()).equals(readFileSync(join(dist, file))), `Wrong build served at ${route}`);
        await doubleText(page);
        const widths = await page.evaluate(async () => {
          const root = document.documentElement;
          const measure = () => Math.max(root.scrollWidth, document.body.scrollWidth);
          const initial = measure();
          for (const detail of document.querySelectorAll('details')) detail.open = true;
          await document.fonts.ready;
          return { viewport: root.clientWidth, initial, expanded: measure() };
        });
        if (Math.max(widths.initial, widths.expanded) > widths.viewport) overflow.push({ route, ...widths });
      }
    } finally { await page.close(); }
    t.diagnostic(`Checked ${files.length} pages`);
    assert.deepEqual(overflow, [], 'Pages requiring horizontal scrolling');
  });
}

test('desktop header stays reachable at 200% text with and without scripts', async () => {
  const problems = [];
  for (const javaScriptEnabled of [true, false]) {
    const page = await browser.newPage({ javaScriptEnabled, reducedMotion: 'reduce' });
    try {
      for (const [brand, route] of landings) {
        await page.goto(`${base}${route}`);
        await doubleText(page);
        for (const [width, height] of [[1024, 768], [1265, 540], [1440, 900], [1440, 380]]) {
          await page.setViewportSize({ width, height });
          const label = `${brand} ${width}×${height} JS=${javaScriptEnabled}`;
          const links = page.locator('header a:not(.header-phone), header .header-phone:visible');
          const { pageWidth, misplaced } = await links.evaluateAll(nodes => {
            const boxes = nodes.map(el => el.getBoundingClientRect());
            const misplaced = nodes.filter((el, i) => {
              const r = boxes[i];
              // Each preceding control must be above this one or to its left in the same row.
              return !r.width || r.left < 0 || r.right > innerWidth || el.scrollWidth > el.clientWidth + 1 ||
                boxes.slice(0, i).some(b => b.bottom > r.top && (b.top >= r.bottom || b.right > r.left));
            }).map(el => el.textContent.trim());
            return { pageWidth: document.documentElement.scrollWidth, misplaced };
          });
          if (pageWidth > width || misplaced.length) {
            problems.push(`${label}: page width ${pageWidth}, collapsed, overflowing or overlapping: ${misplaced.join(', ')}`);
            continue;
          }
          await page.locator('#page-header').focus();
          for (const link of [...await links.all(), page.locator('main a:visible').first()]) {
            await page.keyboard.press('Tab');
            const visible = await link.evaluate(el => el.matches(':focus-visible') && [...el.getClientRects()].some(r =>
              el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))));
            if (!visible) problems.push(`${label}: Tab missed or obscured ${await link.innerText()}`);
          }
        }
      }
    } finally { await page.close(); }
  }
  assert.deepEqual(problems, []);
});

test('shortcuts scan in one line on a phone and calendar selection is clear', async () => {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  try {
    for (const [,route] of landings) {
      await page.goto(`${base}${route}`);
      await page.evaluate(() => document.fonts.ready);
      const wrapped = await page.locator('.pillar-band a').evaluateAll(links => links.filter(link => {
        const r = document.createRange();
        r.selectNodeContents(link);
        return r.getBoundingClientRect().height > 25;
      }).map(link => link.textContent.trim()));
      assert.deepEqual(wrapped, [], `${route} shortcuts wrap`);
      await page.goto(`${base}${route}events/`);
      const selected = page.locator('.event-filters [aria-current]');
      assert.equal(await selected.count(), 1);
      assert.ok(await selected.evaluate(el => {
        const css = getComputedStyle(el);
        return css.fontWeight === '700' && css.textDecorationLine.includes('underline');
      }), 'current filter is visibly identified without relying only on color');
    }
  } finally { await page.close(); }
});

test('market and pantry both fit on a short phone while room actions stay available', async () => {
  for (const [width, height] of [[320, 640], [375, 667], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    try {
      await page.goto(`${base}/community-center/`);
      await page.evaluate(() => document.fonts.ready);
      const main = page.getByRole('main');
      const actions = page.locator('.mobile-actions');
      const cutoff = (await actions.boundingBox()).y;
      for (const slug of ['market', 'pantry']) {
        const box = await main.locator(`a[href$="/${slug}/"]`).first().boundingBox();
        assert.ok(box && box.height >= 44 && box.y + box.height <= cutoff, `${slug} outside the first screen at ${width}`);
      }
      for (const slug of ['spaces', 'rent']) assert.ok(await actions.locator(`a[href$="/${slug}/"]`).isVisible());
    } finally { await page.close(); }
  }
});

test('reduced motion shows the skip link immediately and takes focus to main', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  try {
    for (const [, route] of landings) {
      await page.goto(`${base}${route}`);
      await page.evaluate(() => document.fonts.ready);
      await page.keyboard.press('Tab');
      const skip = page.locator('.skip-link');
      const state = await skip.evaluate(el => ({
        focused: el === document.activeElement,
        duration: getComputedStyle(el).transitionDuration,
        left: el.getBoundingClientRect().left,
      }));
      assert.ok(state.focused && state.left >= 0 && state.duration === '0s', JSON.stringify(state));
      await page.keyboard.press('Enter');
      assert.ok(await page.locator('main').evaluate(el => el === document.activeElement));
    }
  } finally { await page.close(); }
});

test('tabbing through the open menu at double text size never hides the next link', async () => {
  for (const [, route] of landings) {
    const page = await browser.newPage({ viewport: { width: 320, height: 670 }, reducedMotion: 'reduce' });
    try {
      await page.goto(`${base}${route}`);
      await page.addStyleTag({ content: 'html { font-size: 200%; }' });
      await page.evaluate(() => document.fonts.ready);
      const toggle = page.getByRole('button', { name: 'Menu' });
      await toggle.focus();
      await page.keyboard.press('Enter');
      assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
      let reachedMain = false;
      for (let i = 0; i < 16 && !reachedMain; i++) {
        await page.keyboard.press('Tab');
        const state = await page.evaluate(() => {
          const el = document.activeElement;
          // Test actual hit points, not just the bounding box of a wrapped link.
          const visible = [...el.getClientRects()].some(r =>
            el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)));
          return { visible, label: el.innerText, main: !!el.closest('main') };
        });
        assert.ok(state.visible, `${route} focused link obscured: ${state.label}`);
        reachedMain = state.main;
      }
      assert.ok(reachedMain, 'Tab must be able to leave the menu');
    } finally { await page.close(); }
  }
});

test('header keyboard order follows the visible links across wide and short screens', async () => {
  for (const [width, height] of [[1440, 900], [1024, 768], [1350, 380]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    try {
      for (const [, route] of landings) {
        await page.goto(`${base}${route}`);
        await page.evaluate(() => document.fonts.ready);
        const menu = page.locator('.menu-toggle');
        if (await menu.isVisible()) await menu.click();
        const controls = page.locator('header a:visible, header button:visible');
        const positions = await controls.evaluateAll(nodes => nodes.map((el, index) => {
          const r = el.getBoundingClientRect();
          return { index, x: r.x, y: Math.round(r.y + r.height / 2) };
        }));
        assert.ok(positions.length > 2);
        positions.sort((a, b) => a.y - b.y || a.x - b.x);
        await page.locator('header .brand').focus();
        for (const [i, position] of positions.entries()) {
          if (i) await page.keyboard.press('Tab');
          const focused = await controls.evaluateAll(nodes => nodes.indexOf(document.activeElement));
          assert.equal(focused, position.index, `${route} at ${width}×${height}, control ${i + 1}`);
        }
      }
    } finally { await page.close(); }
  }
});

test('Back to top leaves the bottom of a long page even with a sticky desktop header', async () => {
  for (const javaScriptEnabled of [true, false]) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, javaScriptEnabled, reducedMotion: 'reduce' });
    try {
      for (const [, root] of landings) {
        // The room page is long even in the fallback build without a calendar feed.
        const route = root === '/' ? '/visit/' : '/community-center/map/';
        assert.equal((await page.goto(`${base}${route}`)).status(), 200);
        await page.evaluate(() => document.fonts.ready);
        const top = page.locator('footer').getByRole('link', { name: 'Back to top' });
        await top.focus();
        const start = await page.evaluate(() => scrollY);
        assert.ok(start > 200, `${route}: footer must be below the first screen`);
        await page.keyboard.press('Enter');
        const end = await page.evaluate(() => scrollY);
        assert.equal(end, 0, `${route}: Back to top moved from ${start} to ${end}`);
        await page.keyboard.press('Tab');
        assert.ok(await page.locator('header .brand').evaluate(el => el === document.activeElement));
      }
    } finally { await page.close(); }
  }
});

test('a phone user can return from the footer to the navigation without scripts', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false, reducedMotion: 'reduce' });
  try {
    for (const [, route] of landings) {
      await page.goto(`${base}${route}`);
      const link = page.locator('footer').getByRole('link', { name: 'Back to top' });
      assert.equal(await link.count(), 1);
      await link.click();
      assert.ok(await page.locator('header .brand').evaluate(el => {
        const r = el.getBoundingClientRect();
        return r.top >= 0 && r.bottom < innerHeight;
      }));
      await page.keyboard.press('Tab');
      assert.ok(await page.locator('header .brand').evaluate(el => el === document.activeElement));
    }
  } finally { await page.close(); }
});

test('dismissing the switcher moves focus forward and keeps it in view', async () => {
  for (const [, route] of landings) {
    const page = await browser.newPage({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    try {
      await page.goto(`${base}${route}`);
      await page.evaluate(() => document.fonts.ready);
      const dismiss = page.locator('[data-cross-site-bar] button');
      await dismiss.focus();
      await page.keyboard.press('Enter');
      assert.ok(await page.locator('.pillar-band a').first().evaluate(el => {
        const rect = el.getBoundingClientRect();
        return el === document.activeElement && el.contains(document.elementFromPoint(rect.x + 12, rect.y + rect.height / 2));
      }), `${route} lost the next visible shortcut`);
      assert.equal(await page.locator('[data-cross-site-bar]').getAttribute('aria-hidden'), 'true');
      await page.reload();
      assert.equal(await page.locator('[data-cross-site-bar]').getAttribute('aria-hidden'), 'true');
      assert.ok(await page.locator('footer').getByRole('link', { name: /Trinity/ }).count() > 0);
    } finally { await page.close(); }
  }
});

test('office card downloads as a contact file without a script or form', async () => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  try {
    for (const [, route] of landings) {
      await page.goto(`${base}${route}contact/`);
      const save = page.getByRole('link', { name: /Save office contact/ });
      const resource = await page.request.get(new URL(await save.getAttribute('href'), base).href);
      assert.equal(resource.status(), 200);
      assert.match(resource.headers()['content-type'], /^text\/vcard\b/);
      const [file] = await Promise.all([page.waitForEvent('download'), save.click()]);
      assert.equal(file.suggestedFilename(), 'trinity-office.vcf');
      const received = [];
      for await (const chunk of await file.createReadStream()) received.push(chunk);
      assert.ok(Buffer.concat(received).equals(await resource.body()));
    }
  } finally { await page.close(); }
});

test('unconfirmed event warnings come before the title and stay distinct at phone width', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await page.goto(`${base}/community-center/events/`);
    await page.evaluate(() => document.fonts.ready);
    const labels = await page.locator('.event-card .badge--sample').all();
    assert.equal(labels.length, await page.getByText('Sample event — date not confirmed', { exact: true }).count());
    for (const label of labels) {
      const status = await label.evaluate(el => {
        const box = el.getBoundingClientRect();
        const category = el.previousElementSibling.getBoundingClientRect();
        const title = el.closest('article').querySelector('h3').getBoundingClientRect();
        return { emphasis: getComputedStyle(el).fontWeight, separate: box.top >= category.bottom, beforeTitle: box.bottom <= title.top };
      });
      assert.deepEqual(status, { emphasis: '700', separate: true, beforeTitle: true });
    }
  } finally { await page.close(); }
});

test('Center rental shortcuts share an inquiry symbol distinct from calendar and email', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await page.goto(`${base}/community-center/`);
    const icon = selector => page.locator(`${selector} svg path`).first().getAttribute('d');
    const rental = await icon('.pillar-band a[href$="/rent/"]');
    assert.equal(await icon('.mobile-actions a[href$="/rent/"]'), rental);
    assert.notEqual(await icon('.pillar-band a[href$="/events/"]'), rental);
    assert.notEqual(await icon('.office-details a[href^="mailto:"]'), rental);
    const phone = page.locator('.hero-copy a[href^="tel:"]');
    assert.match(await phone.getAttribute('aria-describedby') ?? '', /address-note/);
    assert.match(await page.locator('#address-note').innerText(), /confirm.*address/i);
  } finally { await page.close(); }
});

test('the building choice is visible before the church map, including on a short phone', async () => {
  const page = await browser.newPage({ viewport: { width: 375, height: 667 }, reducedMotion: 'reduce' });
  try {
    await page.goto(`${base}/`);
    await page.evaluate(() => document.fonts.ready);
    const main = page.getByRole('main');
    const choice = main.getByRole('link', { name: /Church or Community Center\? Check where your service meets/ });
    assert.equal(await choice.count(), 1, 'The link itself must name both buildings');
    assert.equal(await choice.getAttribute('href'), new URL(`${base}/visit/#service-locations`).pathname + '#service-locations');
    const cue = await choice.boundingBox();
    const address = await main.locator('a[href^="https://maps.google.com/"]').boundingBox();
    const bar = await page.locator('.mobile-actions').boundingBox();
    assert.ok(cue.height >= 44 && cue.y + cue.height <= address.y + eps, 'Locate the service before choosing a map');
    assert.ok(address.y + address.height <= bar.y + eps, `Church address ends at ${address.y + address.height}, phone bar starts at ${bar.y}`);
    await page.emulateMedia({ media: 'print' });
    const printed = await main.innerText();
    assert.match(printed, /Call the office to check where your service meets/);
    assert.doesNotMatch(printed, /Church or Community Center\?/);
  } finally { await page.close(); }
});

test('the Center links straight to worship locations without copying church events', async () => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 360, height: 740 } });
  try {
    for (const route of ['/community-center/', '/community-center/events/', '/community-center/events/all/']) {
      assert.equal((await page.goto(base + route)).status(), 200);
      const main = page.getByRole('main');
      const link = main.getByRole('link', { name: 'Worship times and locations', exact: true });
      assert.equal(await link.count(), 1, `One direct location link on ${route}`);
      assert.ok((await link.boundingBox()).height >= 44);
      assert.equal(await main.locator('.service-places, .service-times, a[href*="maps.google"]').count(), 0);
      await page.emulateMedia({ media: 'print' });
      assert.equal(await link.isVisible(), false, 'Do not print a dead link or a church address');
      await page.emulateMedia({ media: 'screen' });
      await link.press('Enter');
      await page.waitForURL(`${base}/visit/#service-locations`);
      const places = page.getByRole('region', { name: 'Where to meet' });
      assert.ok(await places.isVisible());
      assert.equal(await places.locator('a[href^="tel:"]').count(), 1, 'Office fallback even with no feed');
    }
  } finally { await page.close(); }
});

test('service locations come before the church map and work without scripts', async () => {
  for (const javaScriptEnabled of [true, false]) {
    const page = await browser.newPage({ javaScriptEnabled, reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
    try {
      await page.goto(`${base}/`);
      await page.evaluate(() => document.fonts.ready);
      const lookUp = page.locator('main a[href$="/visit/#service-locations"]');
      const address = page.locator('main a[href^="https://maps.google.com/"]');
      const linkBox = await lookUp.boundingBox();
      const mapBox = await address.boundingBox();
      assert.ok(linkBox.height >= 44 && linkBox.y + linkBox.height <= mapBox.y + eps);
      await lookUp.click();
      await page.waitForURL(`${base}/visit/#service-locations`);
      await page.evaluate(() => document.fonts.ready);
      const target = page.locator('#service-locations');
      const box = await target.boundingBox();
      const head = await page.locator('.site-header').boundingBox();
      const bar = await page.locator('.mobile-actions').boundingBox();
      assert.ok(box.y >= Math.max(0,head.y + head.height) - 1 && box.y + box.height <= bar.y,
        `Location heading should be clear of navigation: ${JSON.stringify({ box, head, bar })}`);
      const section = page.getByRole('region', { name: 'Where to meet' });
      assert.equal(await section.locator('a[href^="tel:"]').count(), 1);
      assert.equal(await section.locator('a[href^="https://maps.google"]').count(), 0);
      assert.equal(await section.locator('a[href$="/events/category/worship/"]').count(), 1);
      for (const day of await section.locator('.day').all()) {
        const date = await day.getByRole('heading').innerText();
        const count = await day.locator('li a').count();
        assert.ok(count > 0);
        assert.equal(await day.getByRole('link', { name: date }).count(), count,
          'A service link needs its own date outside the day grouping');
      }
    } finally { await page.close(); }
  }
});
