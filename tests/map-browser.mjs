// Run against a served build: node --test tests/map-browser.mjs
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';

const base = process.env.TRINITY_TEST_BASE_URL || 'http://127.0.0.1:4321/trinity-web';
const map = `${base}/community-center/map/`;
let browser;
before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] });
});
after(() => browser?.close());

async function withPage(work, options) {
  const page = await browser.newPage(options);
  try { await work(page); } finally { await page.close(); }
}

async function open(page, url = map) {
  assert.equal((await page.goto(url)).status(), 200);
}

test('map room selection works using keyboard, mouse and a bare-ID deep link', () => withPage(async (page) => {
  const scriptErrors = [];
  page.on('pageerror', error => scriptErrors.push(error.message));
  await open(page);
  await page.keyboard.press('Tab');
  assert.equal(await page.locator('.skip-link').evaluate(el => el === document.activeElement), true);
  const great = page.getByRole('button', { name: /Great Room/ });
  const gym = page.getByRole('button', { name: /Gymnasium/ });
  const playground = page.getByRole('button', { name: /Playground/ });
  const panel = page.locator('#room-info-panel');
  await great.press('Enter', { timeout: 3000 });
  assert.match(await panel.innerText(), /Great Room/);
  assert.equal(await great.getAttribute('aria-pressed'), 'true');
  assert.match(await great.ariaSnapshot(), /button "Great Room Draft name" \[pressed\]/);
  assert.match(await panel.ariaSnapshot(), /status: Great Room\. Draft room name\. Capacity not confirmed\./);
  assert.equal(await great.evaluate(el => el === document.activeElement), true);
  await gym.press('Space');
  assert.match(await panel.innerText(), /Gymnasium/);
  assert.equal(await great.getAttribute('aria-pressed'), 'false');
  await playground.click();
  assert.match(await panel.innerText(), /Playground/);
  assert.equal(await playground.getAttribute('aria-pressed'), 'true');
  await open(page, `${map}?room=great-room#listed-great-room`);
  await great.and(page.locator('[aria-pressed=true]')).waitFor();
  assert.match(await panel.innerText(), /Great Room/);
  assert.equal(await great.evaluate(el => el === document.activeElement), false, 'a deep link must not steal keyboard focus');
  await open(page, `${map}?room=${encodeURIComponent('weird"]<script>')}`);
  assert.equal(await page.locator('[aria-pressed=true]').count(), 0);
  assert.equal(await panel.getByRole('link').count(), 0);
  assert.deepEqual(scriptErrors, []);
}));

test('map preview provides named room links without JS, not actionable directions', () => withPage(async (page) => {
  await open(page, `${map}?room=great-room#listed-great-room`);
  const main = page.getByRole('main');
  assert.match(await main.locator('p.lede').textContent(), /do not use.*for directions/i);
  const room = main.getByRole('link', { name: /Great Room/ });
  assert.equal(await room.count(), 1);
  assert.equal(await room.isVisible(), true);
  assert.equal(await page.locator('#listed-great-room').count(), 1);
  assert.equal(await main.getByRole('button').count(), 0, 'no dead controls');
  assert.equal(await main.getByRole('checkbox').count(), 0, 'no unverified layers');
  assert.equal(await main.locator('a[href*="maps.google"]').count(), 0);
  await open(page, new URL(await room.getAttribute('href'), base).href);
  assert.match(await page.getByRole('heading', { level: 1 }).innerText(), /Great Room/);
  assert.doesNotMatch(await main.textContent(), /Accessible\s*Yes|Features:|available for/);
}, { javaScriptEnabled: false }));

test('home, map and room pages reflow at 320 CSS px and 200% text', () => withPage(async (page) => {
  for (const route of ['/', '/community-center/map/', '/community-center/spaces/', '/community-center/spaces/great-room/', '/print/']) {
    await open(page, `${base}${route}`);
    for (const percent of [100, 200]) {
      const widths = await page.evaluate(percent => {
        document.documentElement.style.fontSize = `${percent}%`;
        return [document.documentElement.scrollWidth, document.documentElement.clientWidth];
      }, percent);
      assert.equal(widths[0], widths[1], `${route} at ${percent}% text`);
      if (route.endsWith('/map/')) {
        const target = await page.getByRole('button', { name: /Great Room/ }).boundingBox();
        assert.ok(target.width >= 44 && target.height >= 44, 'room tile has a 44px tap target');
        const roomLink = await page.locator('#room-list a').first().boundingBox();
        assert.ok(roomLink.width >= 44 && roomLink.height >= 44, 'directory link has a 44px tap target');
      }
    }
  }
}, { viewport: { width: 320, height: 800 } }));

test('TCC primary actions and seasonal banner text meet AA in dark mode', () => withPage(async (page) => {
  await open(page, `${base}/community-center/`);
  const ratios = await page.evaluate(() => {
    if (!document.querySelector('.seasonal-banner')) {
      // The built banner is seasonal. Exercise the stylesheet even off-season.
      const banner = document.createElement('div');
      banner.className = 'seasonal-banner';
      const link = document.createElement('a');
      link.href = '#main';
      link.textContent = 'Seasonal link';
      banner.append(link);
      document.body.prepend(banner);
    }
    function luminance(color) {
      const rgb = color.match(/\d+/g).slice(0, 3).map(n => Number(n) / 255)
        .map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
      return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
    }
    return [...document.querySelectorAll('.header-cta, .hero-copy .btn:not(.btn--ghost), .seasonal-banner a')].map(el => {
      const bg = el.closest('.seasonal-banner') ?? el;
      const vals = [luminance(getComputedStyle(el).color), luminance(getComputedStyle(bg).backgroundColor)];
      return [el.textContent.trim(), (Math.max(...vals) + .05) / (Math.min(...vals) + .05)];
    });
  });
  assert.ok(ratios.length >= 2, 'found dark contrast targets');
  for (const [label, ratio] of ratios) assert.ok(ratio >= 4.5, `${label} contrast ${ratio}:1`);
}, { colorScheme: 'dark' }));

test('a public trace is an external illustration, not inline map controls', {
  skip: process.env.TRINITY_TEST_TRACE !== '1' && 'requires the isolated synthetic trace build',
}, () => withPage(async (page) => {
  await open(page, `${map}?room=meeting-room-a`);
  const image = page.getByRole('img', { name: /building reference illustration/i });
  assert.equal(await image.count(), 1);
  assert.ok(await image.evaluate(img => img.complete && img.naturalWidth > 0));
  const src = new URL(await image.getAttribute('src'), base);
  assert.equal(src.origin, new URL(base).origin);
  assert.match(src.pathname, /\/trinity-web\/.+\.svg$/);
  assert.equal(await page.locator('main svg').count(), 0);
  const meeting = page.getByRole('button', { name: /Meeting Room A/ });
  assert.equal(await meeting.getAttribute('aria-pressed'), 'true');
  assert.match(await page.locator('#room-info-panel').ariaSnapshot(), /status: Meeting Room A\./);
}));
