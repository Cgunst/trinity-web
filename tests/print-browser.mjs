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

test('the visit handout prints one US Letter page with contact but no unconfirmed times or directions', async () => {
  const page = await browser.newPage({ colorScheme: 'dark' });
  try {
    assert.equal((await page.goto(`${base}/print/`)).status(), 200, 'printable route exists');
    await page.emulateMedia({ media: 'print' });
    const handout = page.getByRole('main');
    assert.match(await handout.textContent(), /Service times.*not confirmed/s);
    assert.match(await handout.textContent(), /Church address.*Hartford/s);
    assert.match(await handout.textContent(), /Community Center directions.*not confirmed/s);
    assert.match(await handout.textContent(), /262-525-1853/);
    assert.doesNotMatch(await handout.textContent(), /\b\d{1,2}:\d{2}\s*[AP]M/);
    assert.equal(await handout.locator('a[href*="maps.google"]').count(), 0);
    await page.evaluate(() => document.fonts.ready);
    assertLetterPage(await page.pdf({ format: 'Letter', preferCSSPageSize: true }));
  } finally {
    await page.close();
  }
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
