import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import site from '../src/data/site.json';

let output: string;
const html = (name: string) => readFileSync(join(output, name, 'index.html'), 'utf8');

beforeAll(() => {
  output = mkdtempSync(join(tmpdir(), 'trinity-public-build-'));
  const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: 'production', SITE_PREVIEW: 'true' };
  // Vitest sets a Vite base for its own runner, not this Astro child build.
  delete env.BASE_URL;
  execFileSync(process.execPath, ['node_modules/astro/astro.js', 'build', '--outDir', output], {
    env, stdio: 'pipe',
  });
}, 60_000);
afterAll(() => { if (output) rmSync(output, { recursive: true, force: true }); });

it('preserves the approved phone URI in the source and every rendered click-to-call link', () => {
  const expected = '+12625251853';
  expect(site.phoneHref).toBe(expected);
  const pages = readdirSync(output, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.html'));
  expect(pages.length).toBeGreaterThan(0);
  for (const page of pages) {
    const rendered = readFileSync(join(output, page), 'utf8');
    const phones = [...rendered.matchAll(/href="tel:([^"]+)"/g)].map((match) => match[1]);
    expect(phones.length, page).toBeGreaterThan(0);
    expect(phones.every((phone) => phone === expected), page).toBe(true);
  }
});

it('builds the real Pages base and passes the exact preview artifact check', () => {
  expect(html('')).toContain('href="https://cgunst.github.io/trinity-web/"');
  execFileSync(process.execPath, ['scripts/check-links.mjs', '--preview', '--dist', output], { stdio: 'pipe' });
});

it('renders the route brand, opposite-brand header pill and footer on every page', () => {
  const pages = readdirSync(output, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.html'));
  for (const page of pages) {
    const rendered = readFileSync(join(output, page), 'utf8');
    const tcc = page.startsWith('community-center/');
    const other = tcc ? '/trinity-web/' : '/trinity-web/community-center/';
    expect(rendered, page).toMatch(new RegExp(`<html[^>]*data-brand="${tcc ? 'tcc' : 'church'}"`));
    const header = rendered.split('<header')[1]?.split('</header>')[0];
    expect(header, page).toMatch(new RegExp(`<a[^>]*class="[^"]*cross-pill[^"]*"[^>]*href="${other}"`));
    const footer = rendered.split('<footer')[1]?.split('</footer>')[0];
    expect(footer, page).toContain('Our other home');
    expect(footer, page).toContain(`href="${other}"`);
    expect(rendered.includes('data-cross-site-bar'), page).toBe(['index.html', 'community-center/index.html'].includes(page));
  }
});

it('uses a church-only front door with an explicit second path to the Community Center', () => {
  const main = html('').split('<main')[1].split('</main>')[0];
  expect(main).toMatch(/<h1[^>]*>Trinity Lutheran<\/h1>/);
  expect(main.match(/data-mosaic-tile/g)).toHaveLength(5);
  expect(main).toContain('Watch on YouTube');
  expect(main).not.toContain('<iframe');
  expect(main).toContain('href="/trinity-web/community-center/"');
});

it('keeps rental, event, contact and handout paths inside the Community Center brand', () => {
  const main = html('community-center').split('<main')[1].split('</main>')[0];
  expect(main).toMatch(/<h1[^>]*>Trinity Community Center<\/h1>/);
  expect(main.match(/data-mosaic-tile/g)).toHaveLength(5);
  expect(main).toContain('href="/trinity-web/community-center/rent/"');
  expect(html('community-center/contact')).toContain('Contact the Community Center');
  expect(html('community-center/print')).not.toContain('Sunday worship');
  expect(html('community-center/events')).toContain('href="/trinity-web/community-center/events/all/"');
  expect(html('events')).toContain('href="/trinity-web/events/all/"');
});

it('does not promise private routing or offer general email in the prayer notice', () => {
  const content = html('connect').split('<main')[1]?.split('</main>')[0] ?? '';
  expect(content).toContain('Private online prayer requests are not available');
  expect(content).not.toMatch(/mailto:|<form\b|it is confidential|goes only/i);
  expect(html('about/pastor')).not.toContain('go only to him');
});

it('labels the Sunday times on every shared page and omits them from structured data and calendar exports', () => {
  for (const route of ['', 'visit', 'worship', 'print']) {
    const rendered = html(route);
    expect(rendered).toMatch(/From our current website — being confirmed.*Sunday worship.*8:00 &amp; 10:00 AM.*Bible class.*9:00 &amp; 11:00 AM/s);
    for (const match of rendered.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
      expect(match[1]).not.toMatch(/8:00|9:00|10:00|11:00|openingHours|startDate/);
    }
  }
  expect(readdirSync(output, { recursive: true, encoding: 'utf8' }).some((f) => f.endsWith('.ics'))).toBe(false);
});

it('does not publish invented service, pantry or arrival instructions', () => {
  expect(html('worship')).not.toMatch(/same order of service/);
  expect(html('community-center/pantry')).not.toMatch(/rear entrance|no paperwork/);
  expect(html('visit')).not.toContain('accessible entrance are marked');
});
