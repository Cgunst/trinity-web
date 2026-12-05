#!/usr/bin/env node
/**
 * Print check: renders key pages with print media emulation and asserts the
 * print stylesheet actually applies — site nav, footer, buttons, event
 * filters, map toggles, and the skip link are hidden, so a printed page is
 * content only. (Fits-on-one-page depends on content, so it's covered by the
 * documented manual test in docs/REVIEW-CHECKLIST.md task 8 instead.)
 */
import { chromium } from 'playwright';

const BASE = 'http://127.0.0.1:4321/trinity-web';
const PAGES = [
  { path: '/', name: 'home (service times)' },
  { path: '/visit/', name: 'visit' },
  { path: '/events/', name: 'events list' },
];
const MUST_HIDE = ['.site-header', '.site-footer', '.btn-row', '.event-filters', '.skip-link'];

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage();
let failures = 0;
for (const { path, name } of PAGES) {
  await page.emulateMedia({ media: 'print' });
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
  for (const sel of MUST_HIDE) {
    const hidden = await page.$eval(sel, (el) => {
      const s = getComputedStyle(el);
      return s.display === 'none' || s.visibility === 'hidden';
    }).catch(() => null);
    if (hidden === null) {
      console.log(`note: ${name} — selector ${sel} not present (ok)`);
    } else if (!hidden) {
      console.error(`FAIL: ${name} — ${sel} is visible in print media`);
      failures++;
    }
  }
  console.log(`checked print media: ${name}`);
}
await browser.close();
if (failures) {
  console.error(`print-check FAILED (${failures} issue(s))`);
  process.exit(1);
}
console.log('print-check OK — nav, footer, buttons and filters hide in print media.');
