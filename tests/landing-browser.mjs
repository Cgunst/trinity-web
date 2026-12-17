// Run against a production-mode or preview build served on loopback.
import assert from 'node:assert/strict';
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
        // Phones hide the placeholder photo mosaic so service times reach the
        // first screenful (mobile first-screenful work); desktop keeps all 5.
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
