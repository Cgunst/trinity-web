import { describe, expect, it } from 'vitest';
import { buildIcs, googleCalendarLink } from '../src/lib/ics';
import { centralDateKey, formatDate, formatTime, isDuringChicagoWeek } from '../src/lib/site';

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
      summary: 'é📅'.repeat(100),
      url: 'https://example.com/e/',
    });
    for (const line of ics.split('\r\n')) {
      expect(Buffer.byteLength(line, 'utf8')).toBeLessThanOrEqual(75);
    }
    expect(ics).toMatch(/\r\n /);
    expect(ics.replaceAll('\r\n ', '')).toContain(`DESCRIPTION:${'é📅'.repeat(100)}`);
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
      startIso: '2026-12-14T19:00:17-06:00',
      endIso: '2026-12-14T20:00:00-06:00',
      summary: 's',
      url: 'https://example.com/e/',
    });
    expect(ics).toContain('DTSTART:20261215T010017Z');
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

it('uses DATE values and an exclusive end for all-day Google Calendar links', () => {
  const link = googleCalendarLink({ title: 'All day', startIso: '2027-03-13', endIso: '2027-03-16', summary: 's', allDay: true });
  expect(new URL(link!).searchParams.get('dates')).toBe('20270313/20270316');
});

it('does not offer a prefilled Google Calendar link for a timed event without a known end', () => {
  expect(googleCalendarLink({ title: 'T', startIso: '2027-03-14T09:00:00-05:00', summary: 's' })).toBeUndefined();
});

it('formats civil dates independently of the host timezone and of Chicago midnight', () => {
  expect(formatDate('2027-03-13')).toBe('Saturday, March 13, 2027');
  expect(formatDate('2027-03-14T01:05:00Z')).toBe('Saturday, March 13, 2027');
});

it('makes the two occurrences of a repeated fall-back wall time distinguishable', () => {
  expect(formatTime('2027-11-07T06:30:00Z')).toBe('1:30 AM CDT');
  expect(formatTime('2027-11-07T07:30:00Z')).toBe('1:30 AM CST');
});

it('uses seven Chicago calendar dates across the spring DST boundary', () => {
  const now = new Date('2027-03-13T06:15:00Z'); // March 13, 00:15 CST
  expect(isDuringChicagoWeek({ allDay: false, start: '2027-03-20T04:59:00Z' }, now)).toBe(true);
  expect(isDuringChicagoWeek({ allDay: false, start: '2027-03-20T05:00:00Z' }, now)).toBe(false);
});

it('excludes ended events but keeps ongoing ranges across local midnight', () => {
  const now = new Date('2027-03-14T06:30:00Z'); // March 14, 00:30 CST
  expect(isDuringChicagoWeek({ allDay: false, start: '2027-03-14T03:00:00Z', end: '2027-03-14T06:00:00Z' }, now)).toBe(false);
  expect(isDuringChicagoWeek({ allDay: false, start: '2027-03-14T03:00:00Z', end: '2027-03-14T07:00:00Z' }, now)).toBe(true);
  expect(isDuringChicagoWeek({ allDay: true, start: '2027-03-13', end: '2027-03-14' }, now)).toBe(false);
  expect(isDuringChicagoWeek({ allDay: true, start: '2027-03-13', end: '2027-03-15' }, now)).toBe(true);
});
