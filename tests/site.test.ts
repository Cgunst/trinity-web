import { describe, expect, it } from 'vitest';
import { centralDateKey } from '../src/lib/site';
import { buildIcs, googleCalendarLink } from '../src/lib/ics';
import { parseCalendarText, guessCategory } from '../src/lib/gcal';

describe('centralDateKey (America/Chicago grouping)', () => {
  it('files a 7 PM Central event on the same local day, not the next UTC day', () => {
    // 2026-12-14T19:00:00-06:00 == 2026-12-15T01:00:00Z
    expect(centralDateKey('2026-12-14T19:00:00-06:00')).toBe('2026-12-14');
  });

  it('files an early-morning Central event on the previous local day vs UTC', () => {
    // 2026-12-15T01:00:00Z is 2026-12-14 19:00 CST
    expect(centralDateKey('2026-12-15T01:00:00Z')).toBe('2026-12-14');
  });

  it('handles CDT (UTC-5) correctly in summer', () => {
    // 2027-06-06T08:00:00-05:00 == 13:00Z, local date June 6
    expect(centralDateKey('2027-06-06T08:00:00-05:00')).toBe('2027-06-06');
  });
});

describe('buildIcs', () => {
  it('escapes commas, semicolons and backslashes in text fields', () => {
    const ics = buildIcs({
      uid: 'x@y',
      title: 'Meat: A, B; C',
      startIso: '2027-01-17T14:00:00-06:00',
      summary: 'Bring \\ 1, 2; 3',
      url: 'https://example.com/e/',
    });
    expect(ics).toContain('SUMMARY:Meat: A\\, B\\; C');
    expect(ics).toContain('DESCRIPTION:Bring \\\\ 1\\, 2\\; 3');
  });

  it('folds long lines at 75 octets with a leading space on continuations', () => {
    const ics = buildIcs({
      uid: 'x@y',
      title: 'X',
      startIso: '2027-01-17T14:00:00-06:00',
      summary: 'w'.repeat(200),
      url: 'https://example.com/e/',
    });
    for (const line of ics.split('\r\n')) {
      expect(line.length).toBeLessThanOrEqual(75);
    }
    expect(ics).toMatch(/\r\n /);
  });

  it('writes all-day DTEND as the exclusive next day', () => {
    const ics = buildIcs({
      uid: 'x@y',
      title: 'All day',
      startIso: '2027-01-17',
      summary: 'd',
      url: 'https://example.com/e/',
      allDay: true,
    });
    expect(ics).toContain('DTSTART;VALUE=DATE:20270117');
    expect(ics).toContain('DTEND;VALUE=DATE:20270118');
  });

  it('emits UTC DTSTART/DTEND for timed events', () => {
    const ics = buildIcs({
      uid: 'x@y',
      title: 'T',
      startIso: '2026-12-14T19:00:00-06:00',
      endIso: '2026-12-14T20:00:00-06:00',
      summary: 's',
      url: 'https://example.com/e/',
    });
    expect(ics).toContain('DTSTART:20261215T010000Z');
    expect(ics).toContain('DTEND:20261215T020000Z');
  });

  it('emits UTC DTSTART/DTEND for timed events', () => {
    const link = googleCalendarLink({
      title: 'T',
      startIso: '2026-12-14T19:00:00-06:00',
      endIso: '2026-12-14T20:00:00-06:00',
      summary: 's',
    });
    expect(link).toContain('20261215T010000');
  });
});

const FIXTURE = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'PRODID:-//Test//EN',
  'BEGIN:VTIMEZONE',
  'TZID:America/Chicago',
  'BEGIN:DAYLIGHT',
  'TZOFFSETFROM:-0600',
  'TZOFFSETTO:-0500',
  'TZNAME:CDT',
  'DTSTART:19700308T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU',
  'END:DAYLIGHT',
  'BEGIN:STANDARD',
  'TZOFFSETFROM:-0500',
  'TZOFFSETTO:-0600',
  'TZNAME:CST',
  'DTSTART:19701101T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU',
  'END:STANDARD',
  'END:VTIMEZONE',
  'BEGIN:VEVENT',
  'UID:sunday-service@test',
  'SUMMARY:Sunday Worship',
  'DTSTART;TZID=America/Chicago:20261115T080000',
  'DTEND;TZID=America/Chicago:20261115T091500',
  'RRULE:FREQ=WEEKLY;BYDAY=SU',
  'DESCRIPTION:Weekly service',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:bible-study@test',
  'SUMMARY:Midweek Bible Study',
  'DTSTART;TZID=America/Chicago:20261202T190000',
  'DTEND;TZID=America/Chicago:20261202T200000',
  'RRULE:FREQ=WEEKLY;BYDAY=WE',
  'EXDATE;TZID=America/Chicago:20261223T190000',
  'DESCRIPTION:Study',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:potluck@test',
  'SUMMARY:Congregational Potluck',
  'DTSTART;VALUE=DATE:20270110',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

// "now" inside the window so the fixture's winter occurrences are covered.
const NOW = new Date('2026-12-05T18:00:00Z');

describe('gcal loader (node-ical + rrule + EXDATE)', () => {
  it('expands the weekly Sunday service with correct Chicago wall-clock time', async () => {
    const evs = await parseCalendarText(FIXTURE, { now: NOW });
    const sundays = evs.filter((e) => e.title === 'Sunday Worship');
    expect(sundays.length).toBeGreaterThanOrEqual(6);
    for (const e of sundays) {
      const d = new Date(e.start);
      expect(d.getUTCDay()).toBe(0); // Sunday
      // 08:00 America/Chicago: 14:00Z in winter (CST), 13:00Z after DST starts
      const iso = d.toISOString();
      if (iso < '2027-03-14') expect(iso).toMatch(/T14:00:00(\.\d{3})?Z/);
      else expect(iso).toMatch(/T13:00:00(\.\d{3})?Z/);
      expect(e.title).not.toContain('[from Google Calendar]');
    }
  });

  it('honors EXDATE (skips the canceled Bible study occurrence)', async () => {
    const evs = await parseCalendarText(FIXTURE, { now: NOW });
    const studies = evs.filter((e) => e.title === 'Midweek Bible Study');
    const canceled = studies.filter((e) => e.start.startsWith('2026-12-23'));
    expect(canceled).toHaveLength(0);
    expect(studies.length).toBeGreaterThanOrEqual(5);
  });

  it('keeps the single all-day potluck with a date-only start', async () => {
    const evs = await parseCalendarText(FIXTURE, { now: NOW });
    const potlucks = evs.filter((e) => e.title === 'Congregational Potluck');
    expect(potlucks).toHaveLength(1);
    expect(potlucks[0].allDay).toBe(true);
    expect(potlucks[0].start).toBe('2027-01-10');
  });

  it('bounds recurrence expansion to the 120-day window', async () => {
    const evs = await parseCalendarText(FIXTURE, { now: NOW });
    const max = evs.reduce((m, e) => Math.max(m, Date.parse(e.start)), 0);
    expect(max).toBeLessThanOrEqual(NOW.getTime() + 121 * 24 * 3600 * 1000);
  });
});

describe('sample/confirmed rules (schema-level guarantees are checked in build)', () => {
  it('guessCategory maps service titles to worship', () => {
    expect(guessCategory('Sunday Worship Service')).toBe('worship');
    expect(guessCategory('Town Board Meeting')).toBe('groups');
    expect(guessCategory('Farmers Market')).toBe('market');
  });
});
