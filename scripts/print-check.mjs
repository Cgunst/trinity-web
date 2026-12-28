#!/usr/bin/env node
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const BASE = process.env.TRINITY_TEST_BASE_URL || 'http://127.0.0.1:4321/trinity-web';
const PAGES = ['/', '/visit/', '/events/', '/community-center/map/', '/print/', '/community-center/print/'];
const REQUIRED_CHROME = ['.site-header', '.site-footer', '.skip-link'];
const OPTIONAL_CHROME = ['.btn-row', '.event-filters', '.seasonal-banner', '.no-print'];

export function assertLetterPage(buffer) {
  // Chromium writes an uncompressed /Type /Page dictionary for each sheet.
  const pdf = buffer.toString('latin1');
  assert.equal([...pdf.matchAll(/\/Type\s*\/Page\b/g)].length, 1, 'handout prints on exactly one page');
  assert.match(pdf, /\/MediaBox\s*\[0 0 612 792\]/, 'handout is US Letter');
}

async function checkPrint() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ colorScheme: 'dark' });
    for (const path of PAGES) {
      await page.emulateMedia({ media: 'screen' });
      const response = await page.goto(`${BASE}${path}`, { timeout: 15_000 });
      assert.equal(response?.status(), 200, `${path} exists`);
      if (path === '/community-center/map/') {
        await page.locator('#room-list button.room-pick').first().click();
        await page.locator('#floorplan #room-info-panel a[href^="mailto:"]').waitFor();
      }
      if (path.endsWith('/print/')) await page.locator('.visit-handout .print-instructions').waitFor();
      await page.emulateMedia({ media: 'print' });
      const mandatory = [...REQUIRED_CHROME];
      if (path === '/') mandatory.push('.btn-row');
      if (path === '/events/') mandatory.push('.event-filters');
      if (path === '/community-center/map/') mandatory.push('#floorplan', '#room-list .room-pick', '#room-help', '#room-info-link');
      if (path.endsWith('/print/')) mandatory.push('.visit-handout .print-instructions');
      for (const selector of mandatory) {
        assert.ok(await page.locator(selector).count(), `${path}: missing ${selector}`);
      }
      for (const selector of new Set([...mandatory, ...OPTIONAL_CHROME])) {
        for (const element of await page.locator(selector).all()) {
          assert.equal(await element.isVisible(), false, `${path}: ${selector} visible in print`);
        }
      }
      if (path === '/community-center/map/') {
        const directory = page.locator('#room-list');
        assert.ok(await directory.isVisible() && await directory.getByRole('link').count() > 0, 'map prints the textual room directory');
      }
      if (path.endsWith('/print/')) {
        const handout = page.locator('.visit-handout');
        assert.ok(await handout.isVisible(), 'handout text is visible in print');
        const headings = ['Community Center directions', 'Office contact', 'Notes for your visit'];
        if (path === '/print/') headings.push('Church address', 'Service times');
        else assert.doesNotMatch(await handout.innerText(), /County Rd S|Sunday worship|Bible class/);
        for (const heading of headings) {
          assert.ok(await handout.getByRole('heading', { name: heading }).isVisible(), `${heading} is visible in print`);
        }
        await page.evaluate(() => document.fonts.ready);
        assertLetterPage(await page.pdf({ format: 'Letter', preferCSSPageSize: true }));
      }
      const result = path.endsWith('/print/') ? 'one Letter page' : 'print media';
      process.stdout.write(`Checked ${result}: ${path}\n`);
    }
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await checkPrint();
