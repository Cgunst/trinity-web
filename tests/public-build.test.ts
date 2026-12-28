import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parse } from 'yaml';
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
    expect(footer, page).toContain(`href="${other}events/"`);
    expect(footer, page).not.toMatch(/\[\[TODO|photo pending/i);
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

it('links the dedication notice to its clearly unconfirmed detail instead of the Center home', () => {
  if (!site.seasonalBanner.text.includes('Community Room Dedication')) return;
  const destination = 'community-center/events/community-room-dedication';
  expect(site.seasonalBanner.link).toBe(`/${destination}/`);
  const detail = html(destination).split('<main')[1].split('</main>')[0];
  expect(detail).toContain('Sample event — date not confirmed');
  expect(detail).toContain('Mid-January 2027');
  expect(detail).not.toMatch(/\[\[TODO|\.ics|calendar.google/);
  for (const route of ['', 'community-center']) {
    const banner = html(route).match(/<div[^>]*data-seasonal-banner[^>]*>(.*?)<\/div>/s);
    if (banner) expect(banner[1]).toContain(`href="/trinity-web/${destination}/"`);
  }
});

it('gives each visitor a usable contact route without substituting the church address for the Center', () => {
  for (const route of ['', 'community-center', 'community-center/contact', 'contact']) {
    const page = html(route);
    const center = route.startsWith('community-center');
    const footer = page.split('<footer')[1].split('</footer>')[0];
    expect(footer, route).not.toMatch(/\[\[TODO/);
    expect(footer, route).toContain(`href="mailto:${site.email}"`);
    if (center && site.tcc.address.includes('[[')) {
      expect(footer).toContain('Address not yet confirmed');
      expect(page).not.toContain(site.church.addressUrl);
      expect(page).not.toContain(site.tcc.address);
    }
    if (!center) expect(footer).toContain(`href="${site.church.addressUrl}"`);
    if (route.endsWith('contact')) {
      const main = page.split('<main')[1].split('</main>')[0];
      expect(main).not.toMatch(/\[\[TODO/);
      expect(main).toContain('href="/trinity-web/community-center/map/"');
      expect(main).toContain('href="/trinity-web/community-center/rent/"');
    }
  }
});

it('offers a reviewable rental email draft without claiming an online booking', () => {
  const rent = html('community-center/rent').split('<main')[1].split('</main>')[0];
  const draft = rent.match(/href="(mailto:[^" ]+\?subject=[^" ]+)"/);
  expect(draft, 'email template, even without scripts').not.toBeNull();
  const email = new URL(draft![1].replace(/&(?:amp|#38);/g, '&'));
  expect(email.pathname).toBe(site.email);
  expect([...email.searchParams.keys()]).toEqual(['subject', 'body']);
  expect(email.searchParams.get('subject')).toMatch(/rental/i);
  expect(email.searchParams.get('body')).toMatch(/date.*time[\s\S]*guests[\s\S]*room/i);
  expect(rent).toContain('does not reserve a room');
  expect(rent).toContain(`href="tel:${site.phoneHref}"`);
  expect(rent).not.toMatch(/\[\[TODO|send the inquiry below|coming soon/i);
  const sample = html('community-center/spaces/gym').split('<main')[1].split('</main>')[0];
  expect(sample).toContain('href="/trinity-web/community-center/rent/"');
  expect(sample).not.toContain('[[PHOTO');
});

it('gives pantry and market visitors a real first step, not unconfirmed directions or forms', () => {
  for (const name of ['pantry', 'market', 'wifi']) {
    const main = html(`community-center/${name}`).split('<main')[1].split('</main>')[0];
    expect(main.includes(`href="tel:${site.phoneHref}"`), name).toBe(true);
    expect(main).not.toMatch(/\[\[(?:TODO|PHOTO)|Find your way around|coming soon/i);
    if (name === 'pantry') {
      expect(main).toMatch(/hours.*not confirmed/i);
      expect(main).not.toMatch(/<form\b|mailto:/);
      expect(main.indexOf('href="tel:')).toBeLessThan(main.indexOf('donat'));
    }
    if (name === 'market') expect(main).toContain('href="/trinity-web/community-center/events/category/market/"');
  }
});

it('keeps first visits useful while guidance and office hours await approval', () => {
  const visit = html('visit').split('<main')[1].split('</main>')[0];
  expect(visit.includes(`href="tel:${site.phoneHref}"`)).toBe(true);
  expect(visit.indexOf('href="tel:')).toBeLessThan(visit.indexOf('id="visit-form"'));
  expect(visit).toContain(`href="${site.church.addressUrl}"`);
  expect(visit).toContain('href="/trinity-web/about/pastor/"');
  expect(visit).toContain('href="/trinity-web/print/"');
  expect(html('worship')).toContain(`href="${site.youtube.channel}"`);
  for (const route of ['visit', 'worship', 'worship/watch', 'connect', 'give', 'about', 'about/pastor', 'about/beliefs']) {
    const page = html(route);
    expect(page, route).not.toMatch(/\[\[(?:TODO|PHOTO)|coming soon|reviewed by Pastor Gorte/i);
  }
  expect(html('about/beliefs')).toContain('href="/trinity-web/about/pastor/"');
});

it('never ships internal editing notes or empty photo frames on any visitor page', () => {
  const pages = readdirSync(output, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.html'));
  const leaks = pages.filter(page => {
    const text = readFileSync(join(output, page), 'utf8');
    return /\[\[(?:TODO|PHOTO)|CONTENT-TODO\.md|photo pending|photo coming soon/i.test(text);
  });
  expect(leaks).toEqual([]);
});

it('offers the next Center task without routing pantry visitors into a rental pitch', () => {
  for (const section of ['pantry', 'market', 'rent', 'wifi']) {
    const main = html(`community-center/${section}`).split('<main')[1].split('</main>')[0];
    expect(main, section).toContain('href="/trinity-web/community-center/events/"');
    expect(main, section).toContain('href="/trinity-web/community-center/contact/"');
    if (['pantry', 'market'].includes(section)) {
      expect(main, section).toContain('href="/trinity-web/community-center/map/"');
      expect(main, section).toMatch(/map preview/i);
    }
    if (section === 'pantry') expect(main).not.toContain('/rent/');
    if (section === 'market') {
      expect(main).toContain('href="/trinity-web/community-center/pantry/"');
      expect(main).toContain('href="/trinity-web/community-center/rent/"');
    }
  }
  expect(html('community-center/directory')).not.toMatch(/coming soon/i);
});

it('explains the saved shortcut preference and keeps personal details out of the general inbox', () => {
  for (const prefix of ['', 'community-center/']) {
    const contact = html(`${prefix}contact`).split('<main')[1].split('</main>')[0];
    expect(contact.match(/href="tel:/g)).toHaveLength(1);
    expect(contact).toContain(`href="mailto:${site.email}"`);
    expect(contact).toMatch(/not (?:send|include) .*sensitive/i);
    expect(contact).toContain(`href="/trinity-web/${prefix}privacy/"`);
    expect(contact).toContain('href="/trinity-web/community-center/spaces/"');
    const privacy = html(`${prefix}privacy`).split('<main')[1].split('</main>')[0];
    expect(privacy).toMatch(/browser.*shortcut/i);
    expect(privacy).toContain('email app');
    expect(privacy).not.toContain('<form');
  }
});

it('exports just the office contact, with no address or pastor inbox, for either brand', () => {
  for (const route of ['contact', 'community-center/contact']) {
    const main = html(route).split('<main')[1].split('</main>')[0];
    expect(main).toMatch(/<a[^>]*href="\/trinity-web\/trinity-office\.vcf"[^>]*download[^>]*>Save office contact/);
  }
  // Whitelist all fields, including their order, and the CRLF required by vCard.
  const card = readFileSync(join(output, 'trinity-office.vcf'), 'utf8');
  expect(card.split('\r\n')).toEqual([
    'BEGIN:VCARD', 'VERSION:3.0', 'FN:Trinity Office', 'N:Trinity Office;;;;',
    `ORG:${site.church.name}`, `TEL;TYPE=WORK,VOICE:${site.phoneHref}`,
    `EMAIL;TYPE=INTERNET,WORK:${site.email}`, 'END:VCARD', '',
  ]);
});

it('recovers from a missing page with both calendars and a tappable office number', () => {
  const notFound = readFileSync(join(output, '404.html'), 'utf8');
  const main = notFound.split('<main')[1].split('</main>')[0];
  for (const path of ['/', '/visit/', '/events/', '/community-center/', '/community-center/events/', '/community-center/rent/', '/contact/']) {
    expect(main, path).toContain(`href="/trinity-web${path}"`);
  }
  expect(main).toContain(`href="tel:${site.phoneHref}"`);
  expect(main).not.toMatch(/redirect|cutover|Wix/i);
});

it('keeps the annual meeting sample bookmark without advertising another meeting', () => {
  for (const route of ['events', 'events/all', 'events/category/groups']) {
    const main = html(route).split('<main')[1].split('</main>')[0];
    expect(main, route).not.toContain('href="/trinity-web/events/annual-meeting/"');
  }
  const bookmark = html('events/annual-meeting').split('<main')[1].split('</main>')[0];
  expect(bookmark).toContain('Sample event — date not confirmed');
  expect(bookmark).toContain('not a meeting notice');
  expect(bookmark).toContain('href="/trinity-web/events/"');
  expect(bookmark).toContain('href="/trinity-web/contact/"');
  expect(bookmark).not.toMatch(/<time\b|\.ics|calendar\.google/);
  expect(html('community-center/events')).toContain('href="/trinity-web/community-center/events/community-room-dedication/"');
});

it('keeps retired group bookmarks useful without announcing an unlisted group', () => {
  const pages = readdirSync(output, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.html'));
  const routes = ['community-center/events', 'community-center/events/all', 'community-center/events/category/groups'];
  // Directory permission and event approval are different: these examples are not announcements.
  for (const [slug, tenant] of [['4h-meeting', 'herman-hornets-4h'], ['town-board-meeting', 'town-of-herman-board']]) {
    const text = readFileSync(join('src/content/tenants', `${tenant}.md`), 'utf8');
    const frontmatter = parse(text.split(/^---\s*$/m)[1]);
    expect(frontmatter.name).toBeTruthy();
    if (frontmatter.listed !== true) {
      const mentions = pages.filter(page => readFileSync(join(output, page), 'utf8').toLowerCase()
        .includes(frontmatter.name.toLowerCase()));
      expect(mentions, 'unlisted group in page text or metadata').toEqual([]);
    }
    for (const route of routes) {
      expect(html(route).includes(`/events/${slug}/`), route).toBe(false);
    }
    const main = html(`community-center/events/${slug}`).split('<main')[1].split('</main>')[0];
    expect(main).toContain('Sample event — date not confirmed');
    expect(main).toContain('organizer');
    expect(main).toContain('href="/trinity-web/community-center/events/"');
    expect(main).toContain('href="/trinity-web/community-center/contact/"');
    expect(main).not.toMatch(/<time\b|\.ics|calendar\.google|class="event-save"/);
  }
  expect(html('community-center/events')).toContain('href="/trinity-web/community-center/events/farmers-market/"');
});
