import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';

let root: string;
let output: string;
let emptyOutput: string;
const fixture = (slug: string, frontmatter: string) => writeFileSync(join(root, `src/content/events/${slug}.md`), `---\n${frontmatter}\n---\n`);
const entry = (title: string, fields: string) => `title: ${title}\ncategory: community\nsummary: Synthetic fixture.\n${fields}`;
const built = (path: string) => readFileSync(join(output, path), 'utf8');
const build = (outDir: string, gcal?: string) => {
  const env: NodeJS.ProcessEnv = { ...process.env, TZ: 'Pacific/Kiritimati', SITE_PREVIEW: 'false' };
  // Vitest exports its own Vite base, which would mask Astro's real project base.
  delete env.BASE_URL;
  delete env.GCAL_ICS_URL;
  if (gcal) env.GCAL_ICS_URL = gcal;
  return execFileSync(process.execPath, [resolve('node_modules/astro/astro.js'), 'build', '--outDir', outDir], { cwd: root, env, stdio: 'pipe', timeout: 60_000 });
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
  fixture('all-day-fixture', entry('Public all-day fixture', 'start: "2090-03-12"\nend: "2090-03-15"\nallDay: true\npublic: true\ndateConfirmed: true'));
  fixture('timed-fixture', entry('Public timed fixture', 'start: "2090-03-12T23:00:43-05:00"\npublic: true\ndateConfirmed: true'));
  for (const [kind, fields] of Object.entries({
    'all-day': 'start: "2090-03-13"\nallDay: true\ndateConfirmed: true',
    'timed': 'start: "2090-03-13T23:00:43-05:00"\ndateConfirmed: true',
    'undated': 'dateConfirmed: false',
  })) {
    for (const [id, title] of [['a', 'Zulu tie'], ['c', 'Alpha tie'], ['b', 'Alpha tie']]) {
      fixture(`ties-${kind}-${id}`, entry(title, fields));
    }
  }
  const now = Date.now();
  const instant = (minutes: number) => new Date(now + minutes * 60_000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  fixture('ended-fixture', entry('Ended fixture', `start: "${instant(-120)}"\nend: "${instant(-60)}"\ndateConfirmed: true`));
  fixture('ongoing-fixture', entry('Ongoing fixture', `start: "${instant(-60)}"\nend: "${instant(120)}"\ndateConfirmed: true`));
  const importedStart = new Date(Date.now() + 2 * 86_400_000).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const imported = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fixture//EN', 'BEGIN:VEVENT',
    'UID:deferred-google-import@example.test', `DTSTAMP:${importedStart}`, `DTSTART:${importedStart}`,
    'SUMMARY:Deferred Google import fixture', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  build(output, `data:text/calendar,${encodeURIComponent(imported)}`);
}, 120_000);
afterAll(() => { if (root) rmSync(root, { recursive: true, force: true }); });

it('excludes an explicitly unpublished event from every built path and document', () => {
  const files = readdirSync(output, { recursive: true, encoding: 'utf8' });
  expect(files.some((path) => path.includes('hidden-fixture'))).toBe(false);
  for (const path of files.filter((path) => /\.(html|xml|ics)$/.test(path))) {
    expect(built(path), path).not.toMatch(/hidden-fixture|Unpublished fixture/);
    expect(built(path), path).not.toMatch(/deferred-google-import|Deferred Google import fixture/);
  }
  expect(existsSync(join(output, 'sitemap-0.xml'))).toBe(true);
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
    expect(ics).toContain('URL:https://cgunst.github.io/trinity-web/events/timed-fixture/');
    expect(ics).not.toContain('LOCATION:');
  }
  expect(individual).not.toContain('DTEND:');
  expect(built('events/index.html')).toContain('href="/trinity-web/events.ics"');
});

it('displays date-only ranges on their actual civil dates, with an inclusive last day to readers', () => {
  const detail = built('events/all-day-fixture/index.html');
  expect(detail).toContain('March 12, 2090');
  expect(detail).toContain('March 14, 2090');
  expect(built('events/index.html')).toMatch(/<h2[^>]*>[^<]*March 12, 2090/);
});

it('keeps ongoing entries but drops recently ended ones from the lists and feed', () => {
  for (const path of ['index.html', 'community-center/index.html', 'events/index.html', 'events.ics']) {
    expect(built(path), path).toContain('Ongoing fixture');
    expect(built(path), path).not.toContain('Ended fixture');
  }
  expect(built('index.html')).toContain('This week at Trinity');
});

it('keeps the approximate dedication outside exact date headings and calendar files', () => {
  const index = built('events/index.html');
  expect(index).toContain('Mid-January 2027');
  expect(index).not.toMatch(/January 17, 2027|2027-01-17/);
  expect(existsSync(join(output, 'events/dedication-fixture.ics'))).toBe(false);
  expect(built('events.ics')).not.toContain('Dedication fixture');
});

it('breaks date and time ties by title then ID and sorts undated cards the same way', () => {
  const index = built('events/index.html');
  for (const kind of ['all-day', 'timed', 'undated']) {
    const slugs = [...index.matchAll(new RegExp(`/trinity-web/events/(ties-${kind}-[abc])/`, 'g'))].map((match) => match[1]);
    expect(slugs).toEqual(['b', 'c', 'a'].map((id) => `ties-${kind}-${id}`));
  }
});

it('filters with real static category links and keeps category selection on the destination', () => {
  const index = built('events/index.html');
  expect(index).toContain('href="/trinity-web/events/category/market/"');
  const market = built('events/category/market/index.html');
  expect(market).toMatch(/href="\/trinity-web\/events\/category\/market\/" aria-current="page"/);
  expect(market).toContain('Market fixture');
  expect(market).not.toContain('Public timed fixture');
});

const invalid = {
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
