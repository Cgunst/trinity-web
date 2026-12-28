import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';

let root: string;
let output: string;
let emptyOutput: string;
let fixtureDist: string;
const fixture = (slug: string, frontmatter: string) => writeFileSync(join(root, `src/content/events/${slug}.md`), `---\n${frontmatter}\n---\n`);
const entry = (title: string, fields: string, brand = 'tcc') => `title: ${title}\nbrand: ${brand}\ncategory: community\nsummary: Synthetic fixture.\n${fields}`;
const built = (path: string) => readFileSync(join(output, path), 'utf8');
const build = (outDir: string, gcal?: string, fixturePath?: string) => {
  const env: NodeJS.ProcessEnv = { ...process.env, TZ: 'Pacific/Kiritimati', SITE_PREVIEW: 'false' };
  // Vitest exports its own Vite base, which would mask Astro's real project base.
  delete env.BASE_URL;
  delete env.GCAL_ICS_URL;
  delete env.GCAL_FIXTURE_PATH;
  if (fixturePath) {
    env.GCAL_FIXTURE_PATH = fixturePath;
    env.GCAL_FIXTURE_NOW = '2027-03-01T12:00:00Z';
  }
  if (gcal) env.GCAL_ICS_URL = gcal;
  const result = spawnSync(process.execPath, [resolve('node_modules/astro/astro.js'), 'build', '--outDir', outDir], { cwd: root, env, encoding: 'utf8', timeout: 60_000 });
  if (result.error || result.status !== 0) throw new Error(result.error?.message ?? result.stderr ?? 'Build failed');
  return result.stdout + result.stderr;
};

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'trinity-calendar-'));
  output = join(root, 'dist');
  emptyOutput = join(root, 'dist-empty');
  for (const path of ['src', 'public', 'astro.config.mjs', 'package.json', 'tsconfig.json']) {
    cpSync(resolve(path), join(root, path), { recursive: true });
  }
  mkdirSync(join(root, 'node_modules'));
  for (const name of readdirSync('node_modules').filter((name) => !name.startsWith('.'))) {
    symlinkSync(resolve('node_modules', name), join(root, 'node_modules', name), 'dir');
  }
  const events = join(root, 'src/content/events');
  rmSync(events, { recursive: true });
  mkdirSync(events);
  fixture('dedication-fixture', entry('Dedication fixture', 'sample: true\ndateConfirmed: false\ndateLabel: "Mid-January 2027"'));
  // Use the market category without relying on editable real-world schedule content.
  fixture('market-fixture', 'title: Market fixture\ncategory: market\nsummary: Synthetic fixture.\ndateConfirmed: false');
  fixture('hidden-fixture', entry('Unpublished fixture', 'start: "2090-03-12T23:00:43-06:00"\npublic: false\ndateConfirmed: true'));
  build(emptyOutput);
  writeFileSync(join(root, 'src/content/rooms/fixture-room.md'),
    '---\nid: fixture-room\nname: Fixture Room\nnameConfirmed: true\ndescription: Synthetic fixture.\n---\n');
  fixture('all-day-fixture', entry('Public all-day fixture', 'start: "2090-03-12"\nend: "2090-03-15"\nallDay: true\npublic: true\ndateConfirmed: true\nroom: fixture-room\nroomConfirmed: true', 'church'));
  fixture('timed-fixture', entry('Public timed fixture', 'start: "2090-03-12T23:00:43-05:00"\npublic: true\ndateConfirmed: true', 'church'));
  for (const [kind, fields] of Object.entries({
    'all-day': 'start: "2090-03-13"\nallDay: true\ndateConfirmed: true',
    'timed': 'start: "2090-03-13T23:00:43-05:00"\ndateConfirmed: true',
    'undated': 'dateConfirmed: false',
  })) {
    for (const [id, title] of [['a', 'Zulu tie'], ['c', 'Alpha tie'], ['b', 'Alpha tie']]) {
      fixture(`ties-${kind}-${id}`, entry(title, fields, 'church'));
    }
  }
  const now = Date.now();
  const instant = (minutes: number) => new Date(now + minutes * 60_000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  fixture('ended-fixture', entry('Ended fixture', `start: "${instant(-120)}"\nend: "${instant(-60)}"\ndateConfirmed: true`));
  fixture('ongoing-fixture', entry('Ongoing fixture', `start: "${instant(-60)}"\nend: "${instant(120)}"\ndateConfirmed: true`));
  fixture('ended-church-fixture', entry('Ended fixture', `start: "${instant(-120)}"\nend: "${instant(-60)}"\ndateConfirmed: true`, 'church'));
  fixture('ongoing-church-fixture', entry('Ongoing fixture', `start: "${instant(-60)}"\nend: "${instant(120)}"\ndateConfirmed: true`, 'church'));
  const importedStart = new Date(Date.now() + 2 * 86_400_000).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const imported = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fixture//EN', 'BEGIN:VEVENT',
    'UID:deferred-google-import@example.test', `DTSTAMP:${importedStart}`, `DTSTART:${importedStart}`,
    'SUMMARY:Deferred Google import fixture', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  build(output, `data:text/calendar,${encodeURIComponent(imported)}`);

  // Both sets of assertions inspect the same March calendar. Build it once,
  // independently of test order, after capturing the no-feed and empty cases.
  fixture('enrich-google-fixture', entry('Markdown enrichment only', 'googleUid: weekly-test@example.test\nentrance: Synthetic confirmed entrance\nentranceConfirmed: true\ndateConfirmed: false'));
  fixture('redacted-markdown-fallback', entry('Fixture redacted Markdown fallback', 'googleUid: class-private@example.test\nstart: "2027-03-08T20:00:00Z"\ndateConfirmed: true'));
  fixture('brand-church-fixture', 'title: Fixture Markdown Church\ncategory: community\nsummary: Synthetic fixture.\ndateConfirmed: false');
  const service = (name: string, fields: string, brand = 'church') =>
    fixture(name, entry(name, fields, brand).replace('category: community', 'category: worship'));
  service('later-service', 'dateConfirmed: true\nstart: "2027-03-08T00:15:00Z"');
  service('center-service', 'dateConfirmed: true\nstart: "2027-03-07T20:00:00Z"', 'tcc');
  service('draft-service', 'dateConfirmed: false\nsample: true');
  fixture('same-title', 'title: Worship\ncategory: worship\nsummary: Synthetic fixture.\ndateConfirmed: true\nstart: "2027-04-30T14:00:00Z"');
  fixture('same-draft', 'title: Worship\ncategory: worship\nsummary: Synthetic fixture.\ndateConfirmed: false\nsample: true');
  service('date-only-service', 'dateConfirmed: true\nallDay: true\nstart: "2027-03-14"');
  fixtureDist = join(root, 'fixture-dist');
  build(fixtureDist, undefined, resolve('tests/fixtures/google-calendar.ics'));
}, 120_000);
afterAll(() => { if (root) rmSync(root, { recursive: true, force: true }); });

it('builds the exact synthetic Google occurrences and falls back atomically on malformed input', () => {
  const file = (p: string) => readFileSync(join(fixtureDist, p), 'utf8');
  const all = file('events.ics').replace(/\r\n[ \t]/g, '');
  const imported = [...all.matchAll(/BEGIN:VEVENT\r?\n([\s\S]*?)END:VEVENT/g)].map(([, item]) => item).filter((item) => /SUMMARY:Fixture /.test(item));
  expect(imported.map((item) => [item.match(/SUMMARY:(.*)/)?.[1], item.match(/DTSTART(?:;VALUE=DATE)?:(.*)/)?.[1]])).toEqual([
    ['Fixture Sunday Worship','20270307T150000Z'], ['Fixture Council','20270310T170000Z'], ['Fixture Workshop','20270311T220000Z'],
    ['Fixture Market Weekend','20270313'], ['Fixture DST Span','20270314T073000Z'], ['Fixture Sunday Worship','20270314T140000Z'],
    ['Fixture Shared Worship','20270320T140000Z'], ['Fixture Holiday Worship','20270321'],
    ['Fixture Mayville Service','20270322T150000Z'], ['Fixture Second Tag','20270322T180000Z'],
    ['Fixture Shared Worship','20270327T140000Z'], ['Fixture Moved Worship','20270329T160000Z'],
  ]);
  expect(all).toContain('DTEND;VALUE=DATE:20270316');
  expect(imported.find((item) => item.includes('Fixture DST Span'))).toContain('DTEND:20270314T083000Z');
  expect(all).toContain('LOCATION:Fixture Hall');
  expect(all).toContain('DESCRIPTION:Fixture explicitly approved details');
  expect(all).not.toMatch(/Fixture unpublished|Fixture Private Rental/);
  const documents = readdirSync(fixtureDist, { recursive: true, encoding: 'utf8' });
  const suppressed = [
    ['busy-redacted@example.test', '2027-03-08T18:00:00.000Z'],
    ['blank-redacted@example.test', '2027-03-08T19:00:00.000Z'],
    ['class-private@example.test', '2027-03-08T20:00:00.000Z'],
    ['class-confidential@example.test', '2027-03-08T21:00:00.000Z'],
    ['circuit-test@example.test', '2027-03-08T23:00:00.000Z'],
    ['override-privacy@example.test', '2027-03-16T17:00:00.000Z'],
  ].map((key) => `gcal-${createHash('sha256').update(JSON.stringify(key)).digest('hex').slice(0, 32)}`);
  expect(documents.filter((path) => suppressed.some((id) => path.includes(id)))).toEqual([]);
  expect(documents.some((path) => path.includes('redacted-markdown-fallback'))).toBe(false);
  for (const doc of documents.filter((path) => /\.(html|ics|xml)$/.test(path))) {
    expect(file(doc), doc).not.toMatch(/Fixture Private Rental|Fixture Circuit Meeting|Fixture unpublished|Fixture redacted|\bbusy\b/i);
    expect(suppressed.some((id) => file(doc).includes(id)), doc).toBe(false);
  }
  const uids = imported.map((item) => item.match(/UID:(.*)/)?.[1]);
  expect(new Set(uids).size).toBe(imported.length);
  for (const uid of uids) {
    const id = uid?.split('@')[0];
    expect(file(`events/${id}.ics`).replace(/\r\n[ \t]/g, '')).toContain(`UID:${uid}`);
    expect(file('sitemap-0.xml')).toContain(`/events/${id}/`);
  }
  expect(file(`events/${uids[0]?.split('@')[0]}/index.html`)).toContain('Synthetic confirmed entrance');
  expect(documents.some((path) => path.startsWith('events/enrich-google-fixture'))).toBe(false);
  expect(file('events/index.html')).toContain('Fixture Sunday Worship');
  expect(file('events/index.html')).not.toContain('Fixture Workshop');
  expect(file('community-center/events/index.html')).toContain('Fixture Workshop');
  // The two front pages must announce the local start, not just a day or a UTC instant.
  const centerHome = file('community-center/index.html').split('<main')[1].split('</main>')[0];
  expect(centerHome).toContain('Fixture Workshop');
  expect(centerHome.includes('4:00 PM CST'), 'Community Center workshop start in Chicago time').toBe(true);
  expect(centerHome).not.toMatch(/Fixture Sunday Worship|Dedication fixture/);
  const churchHome = file('index.html').split('<main')[1].split('</main>')[0];
  expect(churchHome).toContain('9:00 AM CST');
  expect(churchHome).not.toContain('Fixture Workshop');
  // A church event may meet at the Center or off site. A brand is not an event address.
  expect(churchHome).toContain('Fixture Hall');
  const churchList = file('events/index.html');
  const venueCard = [...churchList.matchAll(/<article\b[\s\S]*?<\/article>/g)]
    .find(([card]) => card.includes('Fixture Mayville Service'))?.[0];
  const venuePath = venueCard?.match(/href="\/trinity-web\/(events\/[^"/]+\/)"/)?.[1];
  expect(venuePath).toBeTruthy();
  const details = file(`${venuePath}index.html`);
  const visit = details.split('<main')[1].split('</main>')[0];
  expect(visit).toContain('Trinity Community Center (address being confirmed)');
  expect(venueCard).not.toContain('Location not listed');
  expect(visit).not.toMatch(/Location not listed|Call the office for the location/);
  expect(visit).toMatch(/href="tel:[^"]+"[^>]*>[^<]*Call the office to confirm the address/);
  expect(visit).not.toMatch(/6409 County Rd P|W691 County Rd S|maps\.google/);
  expect(visit).toMatch(/confirm the address: <span class="phone-number">[^<]+<\/span><\/a>/);
  for (const doc of [churchList, file('events/category/worship/index.html'), details]) {
    const quick = doc.split('class="mobile-actions')[1].split('</nav>')[0];
    expect(quick).not.toMatch(/maps\.google|Directions/);
    expect(quick).toContain('href="/trinity-web/visit/"');
  }
  const churchQuick = file('index.html').split('class="mobile-actions')[1].split('</nav>')[0];
  expect(churchQuick).toContain('Church map');
  expect(churchQuick).toContain('maps.google.com');
  expect(churchHome).toMatch(/class="hero-location"[^>]*>[\s\S]*?Church: /);
  expect(file('community-center/events/index.html')).not.toContain('Fixture Sunday Worship');
  const lowId = (start: string) => ['overlap-one@example.test','overlap-two@example.test'].map((uid) =>
    `gcal-${createHash('sha256').update(JSON.stringify([uid,start])).digest('hex').slice(0,32)}`).sort()[0];
  for (const start of ['2027-03-20T14:00:00.000Z','2027-03-27T14:00:00.000Z']) {
    expect(file(`events/${lowId(start)}.ics`)).toContain('SUMMARY:Fixture Shared Worship');
  }
  expect(file('events/index.html')).toContain('Time to be announced');
  const dateOnly = [...churchList.matchAll(/<article\b[\s\S]*?<\/article>/g)]
    .find(([card]) => card.includes('Fixture Holiday Worship'))?.[0];
  expect(dateOnly).toMatch(/<details[^]*all-day entry[^]*\.ics[^]*<\/details>/);
  expect(venueCard).not.toContain('all-day entry');
  expect(churchList).toContain('Download both calendars (.ics)');
  expect(churchList).toContain('does not update');
  expect(churchList).toContain('subscribe using the link');
  expect(file('events/index.html')).toContain('Trinity Community Center (address being confirmed)');
  expect(file('events/index.html')).not.toContain('6409 County Rd P');
  expect(file('events/index.html')).toContain('Trinity Ev. Lutheran Church, W691 County Rd S, Hartford');
  expect(all).toContain('LOCATION:Trinity Community Center');
  expect(all).not.toMatch(/LOCATION:.*6409/);
  expect(all).toContain('DTSTART;VALUE=DATE:20270321');
  expect(all.match(/SUMMARY:New Year's Day/g)).toHaveLength(1);
  expect(all).toContain('DTSTART:20270322T140000Z');
  for (const path of ['community-center/events/index.html','community-center/events/all/index.html','community-center/events/category/market/index.html','community-center/events/category/groups/index.html']) {
    expect(file(path)).not.toMatch(/Fixture Market Weekend|Fixture Council|Fixture Markdown Church|Fixture Mayville Service/);
  }
  expect(file('community-center/events/index.html')).toContain('Fixture Second Tag');
  expect(file('community-center/events/index.html')).toContain('Dedication fixture');
  expect(file('events/index.html')).toContain('Fixture Markdown Church');
  expect(file('events/index.html')).toContain('Fixture Market Weekend');
  // Brand leakage: church list routes show church events only, and vice versa.
  for (const path of ['events/all/index.html', 'events/category/community/index.html', 'events/category/market/index.html', 'events/category/groups/index.html']) {
    expect(file(path), path).not.toMatch(/Dedication fixture|Fixture Second Tag|Fixture Workshop/);
  }
  expect(existsSync(join(fixtureDist, 'events/dedication-fixture/index.html'))).toBe(false);
  expect(existsSync(join(fixtureDist, 'community-center/events/dedication-fixture/index.html'))).toBe(true);
  // Each brand's list links onward to the other brand's events.
  expect(file('events/all/index.html')).toContain('href="/trinity-web/community-center/events/"');
  expect(file('community-center/events/all/index.html')).toContain('href="/trinity-web/events/"');
  const bad = join(root, 'fixture-bad.ics');
  writeFileSync(bad, 'BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:must never publish\n');
  const badDist = join(root, 'bad-dist');
  expect(build(badDist, undefined, bad).toString()).toMatch(/Markdown events only/);
  expect(readFileSync(join(badDist, 'events/all/index.html'), 'utf8')).toContain('Public timed fixture');
  expect(readFileSync(join(badDist, 'events.ics'), 'utf8')).not.toMatch(/Fixture Sunday|must never publish/);
}, 120_000);

it('excludes an explicitly unpublished event from every built path and document', () => {
  const files = readdirSync(output, { recursive: true, encoding: 'utf8' });
  expect(files.some((path) => path.includes('hidden-fixture'))).toBe(false);
  for (const path of files.filter((path) => /\.(html|xml|ics)$/.test(path))) {
    expect(built(path), path).not.toMatch(/hidden-fixture|Unpublished fixture/);
    expect(built(path), path).not.toMatch(/deferred-google-import|Deferred Google import fixture/);
  }
  expect(existsSync(join(output, 'sitemap-0.xml'))).toBe(true);
});

it('distinguishes unconfirmed dates from an empty calendar and keeps useful local filters', () => {
  for (const prefix of ['', 'community-center/']) {
    const read = (suffix: string) => readFileSync(join(emptyOutput, prefix, 'events', suffix, 'index.html'), 'utf8');
    const home = readFileSync(join(emptyOutput, prefix, 'index.html'), 'utf8');
    const empty = home.split('class="landing-events"')[1].split('</section>')[0];
    expect(empty).toContain('No confirmed');
    expect(empty).toContain(`href="/trinity-web/${prefix}contact/"`);
    expect(empty).toContain(`href="/trinity-web/${prefix}events/"`);
    expect(empty).not.toContain('<time');
    const root = read('');
    const filters = root.split('aria-label="Event categories"')[1].split('</nav>')[0];
    const populated = prefix ? 'community' : 'market';
    expect(filters).toContain(`/${prefix}events/category/${populated}/`);
    expect(filters).not.toContain('category/worship');
    expect(root).toContain('No confirmed dates');
    expect(root).toContain('Dates not confirmed');
    expect(root).toContain(`href="/trinity-web/${prefix}contact/"`);
    const noWorship = read('category/worship');
    expect(noWorship).toContain('No confirmed dates');
    expect(noWorship).not.toContain('Dates not confirmed');
    expect(noWorship).toContain(`href="/trinity-web/${prefix}events/category/worship/" aria-current="page"`);
    const populatedPage = built(`${prefix}events/index.html`);
    expect(populatedPage).not.toContain('No confirmed dates');
    expect(populatedPage).toContain('Times are Central');
  }
});

it('does not publish an empty aggregate calendar or a subscribe link', () => {
  expect(existsSync(join(emptyOutput, 'events.ics'))).toBe(false);
  expect(readFileSync(join(emptyOutput, 'events/index.html'), 'utf8')).not.toContain('/events.ics');
});

it('uses the same base-aware event URL and UID on both ICS exports', () => {
  const individual = built('events/timed-fixture.ics');
  const aggregate = built('events.ics');
  for (const ics of [individual, aggregate]) {
    expect(ics).toContain('UID:timed-fixture@trinityhartfordwi.org');
    expect(ics.replace(/\r\n[ \t]/g, '')).toContain('URL:https://cgunst.github.io/trinity-web/events/timed-fixture/');
    expect(ics).not.toContain('LOCATION:');
  }
  expect(individual).not.toContain('DTEND:');
  expect(built('events/all/index.html')).toContain('href="/trinity-web/events.ics"');
});

it('displays date-only ranges on their actual civil dates, with an inclusive last day to readers', () => {
  const detail = built('events/all-day-fixture/index.html');
  expect(detail).toContain('March 12, 2090');
  expect(detail).toContain('March 14, 2090');
  expect(built('events/all/index.html')).toMatch(/<h2[^>]*>[^<]*March 12, 2090/);
});

it('keeps ongoing entries but drops recently ended ones from the lists and feed', () => {
  for (const path of ['community-center/index.html', 'events/all/index.html', 'events.ics']) {
    expect(built(path), path).toContain('Ongoing fixture');
    expect(built(path), path).not.toContain('Ended fixture');
  }
  // Brand scoping on the landing This-Week strips: each side shows only its own events.
  expect(built('index.html')).not.toContain('Dedication fixture');
  expect(built('community-center/index.html')).not.toContain('Public timed fixture');
});

it('keeps the approximate dedication outside exact date headings and calendar files', () => {
  const index = built('community-center/events/all/index.html');
  expect(index).toContain('Mid-January 2027');
  expect(index).not.toMatch(/January 17, 2027|2027-01-17/);
  expect(built('events/all/index.html')).not.toContain('Mid-January 2027');
  expect(existsSync(join(output, 'events/dedication-fixture.ics'))).toBe(false);
  expect(built('events.ics')).not.toContain('Dedication fixture');
});

it('breaks date and time ties by title then ID and sorts undated cards the same way', () => {
  const index = built('events/all/index.html');
  for (const kind of ['all-day', 'timed', 'undated']) {
    const slugs = [...index.matchAll(new RegExp(`/trinity-web/events/(ties-${kind}-[abc])/`, 'g'))].map((match) => match[1]);
    expect(slugs).toEqual(['b', 'c', 'a'].map((id) => `ties-${kind}-${id}`));
  }
});

it('filters with real static category links and keeps category selection on the destination', () => {
  const index = built('events/all/index.html');
  expect(index).toContain('href="/trinity-web/events/category/market/"');
  const market = built('events/category/market/index.html');
  expect(market).toMatch(/href="\/trinity-web\/events\/category\/market\/" aria-current="page"/);
  expect(market).toContain('Market fixture');
  expect(market).not.toContain('Public timed fixture');
});

const invalid = {
    'confirmed-bookmark': 'start: "2090-03-12"\nallDay: true\ndateConfirmed: true\nsamplePageOnly: true',
    'unconfirmed-bookmark': 'dateConfirmed: false\nsamplePageOnly: true',
    'linked-bookmark': 'dateConfirmed: false\nsample: true\nsamplePageOnly: true\ngoogleUid: "sample-link@example.invalid"',
    'no-confirmation': 'start: "2090-03-12T19:00:00-05:00"',
    'invalid-civil-date': 'start: "2090-02-30"\nallDay: true\ndateConfirmed: true',
    'invalid-timed-date': 'start: "2090-02-30T19:00:00-05:00"\ndateConfirmed: true',
    'no-offset': 'start: "2090-03-12T19:00:00"\ndateConfirmed: true',
    'mixed-date-formats': 'start: "2090-03-12"\nend: "2090-03-13T00:00:00-05:00"\nallDay: true\ndateConfirmed: true',
    'invalid-end': 'start: "2090-03-12"\nend: "2090-03-12"\nallDay: true\ndateConfirmed: true',
    'contradictory-sample': 'start: "2090-03-12"\nallDay: true\nsample: true\ndateConfirmed: true',
};
it.each(Object.entries(invalid))('rejected Markdown event: %s', (slug, fields) => {
  fixture(slug, entry(slug, fields));
  try {
    expect(() => build(join(root, 'invalid'))).toThrow('InvalidContentEntryDataError');
  } finally {
    rmSync(join(root, `src/content/events/${slug}.md`));
  }
}, 60_000);

it('jumps to the first Central day of each month in this list, with a separate undated destination', () => {
  for (const path of ['events/', 'events/all/', 'events/category/community/']) {
    const main = built(`${path}index.html`).split('<main')[1].split('</main>')[0];
    expect(main).toContain('aria-label="Jump to a month"');
    const jumps = main.split('aria-label="Jump to a month"')[1].split('</nav>')[0];
    // Two days in March, with a late local start that falls on the next UTC day.
    expect(jumps.match(/href="#events-2090-03"/g)).toHaveLength(1);
    expect(jumps).toContain('Mar 2090');
    expect(main.match(/id="events-2090-03"/g)).toHaveLength(1);
    expect(main).toMatch(/<h2[^>]*id="events-2090-03"[^>]*>[^<]*March 12, 2090/);
    expect(jumps).toContain('href="#events-undated"');
    expect(main).toMatch(/<h2[^>]*id="events-undated"[^>]*>Dates not confirmed/);
    expect(main).toContain('href="#month-index"');
    expect(main).toContain('id="month-index"');
    for (const [, fragment] of jumps.matchAll(/href="#([^"]+)"/g)) {
      expect(main.split(`id="${fragment}"`)).toHaveLength(2);
    }
  }
  expect(built('community-center/events/index.html')).not.toContain('href="#events-2090-03"');
  expect(readFileSync(join(emptyOutput, 'events/index.html'), 'utf8')).not.toContain('aria-label="Jump to a month"');
});

it('flags a missing venue on both calendars and gives visitors an office call on the event page', () => {
  const main = (route: string) => built(`${route}/index.html`).split('<main')[1].split('</main>')[0];
  const missing = 'Location not listed';
  for (const [path, slug] of [['events', 'timed-fixture'], ['community-center/events', 'ongoing-fixture']]) {
    const card = [...main(path).matchAll(/<article\b[\s\S]*?<\/article>/g)]
      .find(([html]) => html.includes(`href="/trinity-web/${path}/${slug}/"`))?.[0];
    expect(card).toContain(missing);
    const detail = main(`${path}/${slug}`);
    expect(detail).toContain(missing);
    expect(detail).toMatch(/href="tel:[^"]+"[^>]*>Call the office for the location: <span class="phone-number">[^<]+<\/span><\/a>/);
    expect(detail).not.toMatch(/maps\.google|confirm the address/);
    expect(detail).toContain(`href="/trinity-web/events/${slug}.ics"`);
    expect(built(`events/${slug}.ics`)).not.toContain('LOCATION:');
  }
  const room = main('events/all-day-fixture');
  expect(room).toContain('Fixture Room');
  expect(room).not.toContain(missing);
  expect(main('community-center/events/dedication-fixture')).not.toContain(missing);
});

it('returns to the event’s own day on the right calendar, even across a Central midnight', () => {
  const main = (page: string) => page.split('<main')[1].split('</main>')[0];
  const frozen = (path: string) => readFileSync(join(fixtureDist, path), 'utf8');
  for (const [read, path, slug, date] of [
    [built, 'events', 'timed-fixture', '2090-03-12'],
    [built, 'events', 'all-day-fixture', '2090-03-12'],
    [frozen, 'events', 'later-service', '2027-03-07'], // March 8 in UTC
    [frozen, 'community-center/events', 'center-service', '2027-03-07'],
    [frozen, 'events', 'date-only-service', '2027-03-14'],
  ] as const) {
    const calendar = `/trinity-web/${path}/`;
    const detail = main(read(`${path}/${slug}/index.html`));
    expect(detail.split('<article')[0], slug).toContain(`href="${calendar}#day-${date}"`);
    const groups = main(read(`${path}/index.html`)).split(`id="day-${date}"`);
    expect(groups, slug).toHaveLength(2);
    const group = groups[1].split('</section>')[0];
    expect(group).toContain('tabindex="-1"');
    expect(group).toContain(`href="${calendar}${slug}/"`);
  }
});

it('keeps a plain calendar link on ended and unconfirmed bookmarks without inviting a visit', () => {
  for (const [path, slug] of [['events', 'ended-church-fixture'], ['community-center/events', 'ended-fixture'], ['events', 'ties-undated-a'], ['community-center/events', 'dedication-fixture']]) {
    const main = built(`${path}/${slug}/index.html`).split('<main')[1].split('</main>')[0];
    expect(main.split('<article')[0], slug).toContain(`href="/trinity-web/${path}/"`);
    expect(main, slug).not.toMatch(/#day-|Print this event|Notes for your visit/);
  }
});

it('offers a printable plan only for an individual dated event, on either calendar', () => {
  const main = (route: string) => built(`${route}/index.html`).split('<main')[1].split('</main>')[0];
  for (const path of ['events/timed-fixture', 'events/all-day-fixture', 'community-center/events/ongoing-fixture']) {
    const detail = main(path);
    expect(detail, path).toContain('Print this event');
    expect(detail).toContain('Notes for your visit');
    expect(detail).toContain('Entrance and parking');
    expect(detail).toContain('Use your browser’s Print command');
    expect(detail).not.toMatch(/W691|maps\.google/);
  }
  for (const path of ['events', 'community-center/events', 'events/ties-undated-b', 'community-center/events/dedication-fixture']) {
    expect(main(path), path).not.toMatch(/Print this event|Notes for your visit/);
  }
});

it('presents a compact daily agenda with a clear way to save each confirmed occurrence', () => {
  const mainOf = (file: string) => built(file).split('<main')[1].split('</main>')[0];
  for (const [prefix, other] of [['', 'community-center/'], ['community-center/', '']]) {
    const main = mainOf(`${prefix}events/index.html`);
    const beforeDates = main.split('class="event-group"')[0];
    expect(beforeDates).toContain(`href="/trinity-web/${other}events/"`);
    expect(beforeDates).toContain('href="#calendar-subscriptions"');
    expect(main.match(/id="calendar-subscriptions"/g)).toHaveLength(1);
  }
  const none = readFileSync(join(emptyOutput, 'events/index.html'), 'utf8');
  expect(none).not.toMatch(/href="#calendar-subscriptions"|id="calendar-subscriptions"/);
  const list = mainOf('events/index.html');
  const rows = [...list.matchAll(/<article\b[\s\S]*?<\/article>/g)].map(([html]) => html);
  const row = (id: string) => rows.find(html => html.includes(`href="/trinity-web/events/${id}/"`))!;
  const brief = row('timed-fixture');
  expect(brief).toMatch(/<time [^>]*>11:00 PM CDT<\/time>/);
  expect(brief).not.toMatch(/<time [^>]*>[^<]*March 12, 2090/);
  expect(brief).toMatch(/<a [^>]*aria-label="Public timed fixture[^"<>]*March 12, 2090[^"<>]*11:00 PM CDT"/);
  expect(brief).toMatch(/<details\b[^>]*>\s*<summary[^>]*>Save[^]*timed-fixture\.ics"[^]*<\/details>/);
  expect(brief).not.toContain('calendar.google.com'); // no invented end
  const multi = row('all-day-fixture');
  expect(multi).toMatch(/All day[^]*March 14, 2090/);
  expect(multi).toContain('calendar.google.com');
  expect(multi).toContain('all-day-fixture.ics');
  expect(row('ties-undated-b')).not.toMatch(/<time\b|<details\b|\.ics|calendar.google/);
  const detail = mainOf('events/all-day-fixture/index.html');
  expect(detail).toMatch(/<time [^>]*>[^<]*March 12, 2090/);
  expect(detail).not.toContain('<details');
  expect(detail).toContain('calendar.google.com');
  expect(detail).toContain('all-day-fixture.ics');
});

it('shows every service on each of the first two worship dates with its own time and place', () => {
  const page = (folder: string, route: string) => readFileSync(join(folder, route, 'index.html'), 'utf8').split('<main')[1].split('</main>')[0];
  const home = page(fixtureDist, '');
  expect(home).toContain('href="/trinity-web/visit/#service-locations"');
  expect(home.indexOf('#service-locations')).toBeLessThan(home.indexOf('maps.google'));
  for (const route of ['visit', 'worship']) {
    const main = page(fixtureDist, route);
    const places = main.split('id="service-locations"')[1]?.split('</section>')[0];
    expect(places).toBeTruthy();
    expect(places).toMatch(/Sunday, March 7, 2027[^]*9:00 AM CST[^]*Fixture Hall[^]*6:15 PM CST[^]*Check with the office/);
    expect(places).toMatch(/Sunday, March 14, 2027[^]*Time to be announced[^]*9:00 AM CDT/);
    expect(places).toContain('href="/trinity-web/events/later-service/"');
    expect(places).not.toMatch(/center-service|draft-service|Fixture Council|Fixture Workshop|March 20|maps\.google|W691/);
    expect(places).toContain('href="/trinity-web/events/category/worship/"');
    const empty = page(emptyOutput, route).split('id="service-locations"')[1]?.split('</section>')[0];
    expect(empty).toContain('Check with the office');
    expect(empty).toContain('href="tel:');
    expect(empty).not.toMatch(/<time\b|\.ics|maps\.google/);
    const later = main.match(/<details\b[^>]*>\s*<summary[^>]*>Find a later service date<\/summary>[^]*?<\/details>/)?.[0];
    expect(later, route).toBeTruthy();
    expect(later).not.toMatch(/\bopen\b|maps\.google|service-2027-03-(07|08|14|28)|service-2027-04-04/);
    const ids = [...later!.matchAll(/href="\/trinity-web\/events\/category\/worship\/#(service-\d{4}-\d\d-\d\d)"/g)].map(hit => hit[1]);
    expect(ids).toContain('service-2027-03-29'); // a moved service, not its original date
    expect(ids).toContain('service-2027-04-30');
    expect(ids).toEqual([...new Set(ids)].sort());
    const calendar = page(fixtureDist, 'events/category/worship');
    for (const id of ids) expect(calendar.split(`id="${id}"`), id).toHaveLength(2);
    expect(calendar).toMatch(/id="service-2027-03-29"[^>]*>\s*<h2[^>]*>Monday, March 29, 2027<\/h2>[^]*?Fixture Moved Worship/);
    expect(page(emptyOutput, route)).not.toContain('Find a later service date');
  }
  expect(page(fixtureDist, 'community-center')).not.toContain('id="service-locations"');
  const plain = page(fixtureDist, 'events/same-title');
  expect(plain).toContain('<h1>Worship</h1>');
  expect(plain).not.toContain('class="event-labels"');
  expect(page(fixtureDist, 'events/later-service')).toContain('class="badge">Worship</span>');
  const draft = page(fixtureDist, 'events/same-draft');
  expect(draft).toContain('Sample event — date not confirmed');
  expect(draft).not.toContain('class="badge">Worship</span>');
});
