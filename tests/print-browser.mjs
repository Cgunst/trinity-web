// Run against a served build: node --test tests/print-browser.mjs
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { assertLetterPage } from '../scripts/print-check.mjs';

const base = process.env.TRINITY_TEST_BASE_URL || 'http://127.0.0.1:4321/trinity-web';
let browser;
before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] });
});
after(() => browser?.close());

test('the visit handout prints one US Letter page with attributed times and no unconfirmed directions', async () => {
  const page = await browser.newPage({ colorScheme: 'dark' });
  try {
    assert.equal((await page.goto(`${base}/print/`)).status(), 200, 'printable route exists');
    await page.emulateMedia({ media: 'print' });
    const handout = page.getByRole('main');
    assert.match(await handout.textContent(), /From our current website — being confirmed.*8:00 & 10:00 AM.*9:00 & 11:00 AM/s);
    assert.match(await handout.textContent(), /Church address.*Hartford/s);
    assert.match(await handout.textContent(), /Community Center directions.*not confirmed/s);
    assert.match(await handout.textContent(), /262-525-1853/);

    assert.equal(await handout.locator('a[href*="maps.google"]').count(), 0);
    await page.evaluate(() => document.fonts.ready);
    assertLetterPage(await page.pdf({ format: 'Letter', preferCSSPageSize: true }));
  } finally {
    await page.close();
  }
});

test('the printed market page keeps the office number when the action row is hidden', async () => {
  const page = await browser.newPage({ colorScheme: 'dark', javaScriptEnabled: false });
  try {
    assert.equal((await page.goto(`${base}/community-center/market/`)).status(), 200);
    const main = page.getByRole('main');
    const phone = (await page.locator('footer a[href^="tel:"]').innerText()).trim();
    assert.match(phone, /\d{3}-\d{3}-\d{4}/);
    assert.equal((await main.innerText()).split(phone).length, 2, 'one number on screen');
    await page.emulateMedia({ media: 'print' });
    assert.equal(await main.locator('.btn-row:visible').count(), 0);
    assert.equal((await main.innerText()).split(phone).length, 2, 'one readable office number on paper');
  } finally { await page.close(); }
});

test('a different phone link cannot remove the office number from a printout', async () => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  try {
    assert.equal((await page.goto(`${base}/community-center/market/`)).status(), 200);
    const phone = (await page.locator('footer a[href^="tel:"]').innerText()).trim();
    const main = page.getByRole('main');
    await page.emulateMedia({ media: 'print' });
    // A synthetic link, never dialed or written to the site. A telephone
    // destination alone does not make the office number readable on paper.
    await main.evaluate(el => {
      const other = document.createElement('a');
      other.href = 'tel:0';
      other.textContent = 'Test contact';
      el.append(other);
    });
    const text = await main.innerText();
    assert.match(text, /Test contact/);
    assert.equal(text.split(phone).length - 1, 1, 'The office number must survive');
  } finally { await page.close(); }
});

test('ordinary printouts keep one office number without printing hidden actions', async () => {
  const page = await browser.newPage({ colorScheme: 'dark', javaScriptEnabled: false });
  try {
    await page.goto(`${base}/community-center/map/`);
    const phone = (await page.locator('footer a[href^="tel:"]').innerText()).trim();
    const email = (await page.locator('footer a[href^="mailto:"]').innerText()).trim();
    const room = await page.locator('main .room-link').first().getAttribute('href');
    const routes = ['/visit/', '/worship/', '/contact/', '/events/', '/connect/', '/community-center/market/',
      '/community-center/pantry/', '/community-center/map/', '/community-center/rent/', '/community-center/spaces/'];
    await page.emulateMedia({ media: 'print' });
    for (const url of [...routes.map(route => base + route), new URL(room, base).href]) {
      assert.equal((await page.goto(url)).status(), 200);
      const main = page.getByRole('main');
      const text = await main.innerText();
      assert.equal(text.split(phone).length - 1, 1, url);
      assert.doesNotMatch(text, /draft above|draft opens|Select an event for details|Start an email draft/i);
      if (url.endsWith('/market/') || url.endsWith('/rent/')) assert.ok(text.includes(email));
      if (url.endsWith('/connect/')) assert.ok(!text.includes(email), 'no general email on the prayer request page');
      assert.equal(await page.locator('.btn-row:visible, .mobile-actions:visible, .site-footer:visible').count(), 0);
    }
  } finally { await page.close(); }
});

test('printed service information keeps the schedule but not navigation to other sheets', async () => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  try {
    await page.emulateMedia({ media: 'print' });
    for (const route of ['/visit/', '/worship/']) {
      assert.equal((await page.goto(base + route)).status(), 200);
      const main = page.getByRole('main');
      assert.match(await main.innerText(), /being confirmed[\s\S]*Where to meet[\s\S]*Check with the office/);
      assert.doesNotMatch(await main.innerText(), /Worship calendar|Printable church visit handout/);
      assert.equal(await main.locator('.day time').count(), await main.locator('.day time:visible').count());
      const points = await main.locator('.times-source').evaluate(el => parseFloat(getComputedStyle(el).fontSize) * 72 / 96);
      assert.ok(points >= 12, 'readable attribution');
    }
  } finally { await page.close(); }
});

test('the print gate rejects a real two-sheet PDF', async () => {
  const page = await browser.newPage();
  try {
    await page.setContent('<p>First sheet</p><p style="break-before:page">Second sheet</p>');
    const pdf = await page.pdf({ format: 'Letter' });
    assert.throws(() => assertLetterPage(pdf), /exactly one page/);
  } finally {
    await page.close();
  }
});

test('both visit sheets keep room for handwritten answers and never print a false destination', async () => {
  for (const route of ['/print/', '/community-center/print/']) {
    const page = await browser.newPage({ colorScheme: 'dark', javaScriptEnabled: false });
    try {
      assert.equal((await page.goto(`${base}${route}`)).status(), 200);
      const pageBody = page.getByRole('main');
      assert.equal(await pageBody.locator('a[href^="tel:"]').count(), 1, 'call link works on screen');
      await page.emulateMedia({ media: 'print' });
      await page.evaluate(() => document.fonts.ready);
      const text = await pageBody.innerText();
      assert.match(text, /entrance/i);
      assert.match(text, /date and time/i);
      assert.equal(await pageBody.locator('.visit-notes li:visible').count(), 3);
      if (route.includes('community-center')) {
        assert.doesNotMatch(text, /W691|County Rd|Sunday worship|Bible class|\[\[TODO/);
      }
      const colors = await page.locator('main h1, .visit-notes li').evaluateAll(items => items.map(item => getComputedStyle(item).color));
      assert.ok(colors.length && colors.every(value => value === 'rgb(0, 0, 0)'));
      assertLetterPage(await page.pdf({ format: 'Letter', preferCSSPageSize: true }));
    } finally { await page.close(); }
  }
});

test('printing a sample keeps its warning and never offers an event plan', async () => {
  const page = await browser.newPage();
  try {
    for (const route of ['/events/annual-meeting/', '/community-center/events/community-room-dedication/']) {
      await page.emulateMedia({ media: 'screen' });
      assert.equal((await page.goto(base + route)).status(), 200);
      assert.equal(await page.locator('main [data-print]').count(), 0);
      await page.emulateMedia({ media: 'print' });
      const text = await page.getByRole('main').innerText();
      assert.match(text, /Sample event — date not confirmed/);
      assert.doesNotMatch(text, /Back to events|Notes for your visit/);
    }
  } finally { await page.close(); }
});

test('handout print control opens the browser print dialog only on request', async () => {
  const page = await browser.newPage();
  try {
    await page.addInitScript(() => { window.printRequests = 0; window.print = () => window.printRequests++; });
    await page.goto(`${base}/community-center/print/`);
    const button = page.getByRole('button', { name: 'Print this handout' });
    assert.equal(await button.count(), 1);
    assert.equal(await page.evaluate(() => window.printRequests), 0);
    await button.click();
    assert.equal(await page.evaluate(() => window.printRequests), 1);
    await page.emulateMedia({ media: 'print' });
    assert.equal(await button.isVisible(), false);
  } finally { await page.close(); }
});
