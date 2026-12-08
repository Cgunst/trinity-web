import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import ICAL from 'ical.js';
import { centralDateKey, shiftCivilDate, SITE } from './site';
import type { Brand } from './brand';
import type { EventCategory } from './events';

export interface GoogleOccurrence {
  id: string;
  uid: string;
  title: string;
  start: string;
  end?: string;
  allDay: boolean;
  location?: string;
  locationUnconfirmed?: boolean;
  summary: string;
  category: EventCategory;
  brand: Brand;
}
interface CalendarImport {
  occurrences: GoogleOccurrence[];
  redactedUids: Set<string>;
  duplicateUids: Set<string>;
}
interface CalendarAudit {
  excluded?: (entry: { start: string; allDay: boolean; title: string; reason: string }) => void;
  duplicate?: (kept: GoogleOccurrence, dropped: GoogleOccurrence) => void;
}
const MAX_BYTES = 2_000_000;
const MAX_STEPS = 160_000;
const MAX_EVENTS = 6000;
export const fixtureCalendarDate = () => process.env.GCAL_FIXTURE_PATH && process.env.GCAL_FIXTURE_NOW ? new Date(process.env.GCAL_FIXTURE_NOW) : new Date();
export const liveCalendarEnabled = () => process.env.GCAL_LIVE_APPROVED === 'true' && process.env.GCAL_ICS_URL === SITE.calendar.icsUrl;
export const googleWebCalendar = SITE.calendar.webUrl;
const marker = /(?:^|\s)(#public-details|#public|#tcc|\[TCC\])(?=\s|$)/gi;
const stripMarkers = (text: string) => text.replace(marker, '').trim();
const tokens = (text: string) => [...text.matchAll(marker)].map((m) => m[1].toLowerCase());
const personalContact = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?1[ .-]?)?(?:\(\d{3}\)|\b\d{3})[ .-]?\d{3}[ .-]\d{4}\b/i;
const escapeRegex = (term: string) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const terms = SITE.calendar.denylist.map((term) => term.trim()).filter(Boolean);
const denied = terms.length ? new RegExp(`\\b(?:${terms.map(escapeRegex).join('|')})\\b`, 'i') : /(?!)/;
const titleKey = (value: string) => value.normalize('NFKC').toLowerCase().trim();
const locationKey = (value: string) => titleKey(value).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const hiddenAllDay = new Set(SITE.calendar.hideAllDayTitles.map(titleKey));
const locationAliases = Object.entries(SITE.calendar.locationAliases)
  .map(([fragment, alias]) => [locationKey(fragment), alias] as const)
  .sort(([a], [b]) => b.length - a.length);
/** Canonical venue for display (pages) and ICS LOCATION. Unconfirmed addresses are withheld. */
export function displayLocation(value: string): { location?: string; locationUnconfirmed: boolean } {
  if (!value || personalContact.test(value)) return { location: undefined, locationUnconfirmed: false };
  const normalized = ` ${locationKey(value)} `;
  const match = locationAliases.find(([fragment]) => fragment && normalized.includes(` ${fragment} `));
  if (!match) return { location: value, locationUnconfirmed: false };
  return { location: match[1].display, locationUnconfirmed: !match[1].confirmed };
}
function category(title: string, tcc: boolean): EventCategory {
  if (/\b(market|farmers? market)\b/i.test(title)) return 'market';
  if (/\b(bible|catechism)\b/i.test(title)) return 'bible-study';
  if (/\b(worship|service|communion|vespers)\b/i.test(title)) return 'worship';
  if (/\b(group|groups|meeting|4-h|scouts|club)\b/i.test(title)) return 'groups';
  return tcc || /\b(community|open house|food drive|pantry|workshop|dedication)\b/i.test(title) ? 'community' : 'groups';
}

// Google usually includes a VTIMEZONE. Some exports and fixtures omit it.
// Chicago's current US DST rule is stable from 2007 onward; explicit feed definitions take precedence.
const chicagoZone = `BEGIN:VTIMEZONE
TZID:America/Chicago
BEGIN:DAYLIGHT
DTSTART:20070311T020000
TZOFFSETFROM:-0600
TZOFFSETTO:-0500
RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU
END:DAYLIGHT
BEGIN:STANDARD
DTSTART:20071104T020000
TZOFFSETFROM:-0500
TZOFFSETTO:-0600
RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU
END:STANDARD
END:VTIMEZONE`;

type Component = InstanceType<typeof ICAL.Component>;
type Time = InstanceType<typeof ICAL.Time>;
const property = (c: Component, key: string) => c.getFirstPropertyValue(key);
function text(c: Component, key: string): string {
  const val = property(c, key);
  return typeof val === 'string' ? val.trim() : '';
}
function time(c: Component, key: string): Time | undefined {
  const val = property(c, key);
  if (val === null) return undefined;
  if (!(val instanceof ICAL.Time) || (!val.isDate && val.zone.tzid === 'floating')) throw new Error('Unsupported date/time zone');
  return val;
}
const validTime = (t: Time) => t.isDate ? t.toString() : new Date(t.toUnixTime() * 1000).toISOString();
const countCal = (source: string, line: string) => source.match(new RegExp(`^${line}\\s*$`, 'gim'))?.length ?? 0;

export function parseGoogleCalendar(source: string, now = new Date(), audit?: CalendarAudit): CalendarImport {
  const clean = source.replace(/^\uFEFF/, '').trim();
  const eventCount = countCal(clean, 'BEGIN:VEVENT');
  if (Buffer.byteLength(clean) > MAX_BYTES || eventCount > MAX_EVENTS || countCal(clean, 'END:VEVENT') !== eventCount ||
      !/^BEGIN:VCALENDAR\r?\n/i.test(clean) || !/\r?\nEND:VCALENDAR$/i.test(clean) || countCal(clean, 'BEGIN:VCALENDAR') !== 1) throw new Error('Invalid calendar');
  const calendar = new ICAL.Component(ICAL.parse(clean));
  if (text(calendar, 'version') !== '2.0') throw new Error('Unsupported calendar version');
  if (!calendar.getAllSubcomponents('vtimezone').some((c) => text(c, 'tzid') === 'America/Chicago')) {
    calendar.addSubcomponent(new ICAL.Component(ICAL.parse(chicagoZone)));
  }
  const entries = calendar.getAllSubcomponents('vevent');
  if (entries.length !== eventCount) throw new Error('Incomplete calendar');
  const masters = new Map<string, Component>();
  const overrides = new Map<string, Map<string, Component>>();
  for (const entry of entries) {
    const uid = text(entry, 'uid');
    const recurrence = time(entry, 'recurrence-id');
    if (!uid) throw new Error('Missing event identifier');
    if (recurrence) {
      if (entry.getFirstProperty('recurrence-id')?.getParameter('range')) throw new Error('Unsupported recurrence range');
      const map = overrides.get(uid) ?? new Map();
      const key = validTime(recurrence);
      if (map.has(key)) throw new Error('Duplicate override');
      map.set(key, entry);
      overrides.set(uid, map);
    } else {
      if (masters.has(uid)) throw new Error('Duplicate series');
      masters.set(uid, entry);
    }
  }
  const today = centralDateKey(now);
  const firstDay = shiftCivilDate(today, -1);
  const lastDay = shiftCivilDate(today, 120);
  const day = (value: Time) => value.isDate ? validTime(value) : centralDateKey(validTime(value));
  const privateClass = (component: Component) => /^(PRIVATE|CONFIDENTIAL)$/i.test(text(component, 'class'));
  const cancelled = (component: Component) => /^CANCELLED$/i.test(text(component, 'status'));
  const inWindow = (start: Time, end?: Time) => day(start) <= lastDay && (day(start) >= firstDay || !!(end && day(end) >= firstDay));
  const exclude = (reason: string, record: Component, start: Time, end?: Time) => {
    if (audit?.excluded && inWindow(start, end)) audit.excluded({ start: validTime(start), allDay: start.isDate, title: stripMarkers(text(record, 'summary')), reason });
  };
  const redactedUids = new Set<string>();
  const isRedacted = (uid: string, component: Component) => {
    const title = stripMarkers(text(component, 'summary'));
    if (privateClass(component) || !title || /^busy$/i.test(title)) {
      redactedUids.add(uid);
      return true;
    }
    return false;
  };
  const results = new Map<string, GoogleOccurrence>();
  let steps = 0;
  function add(uid: string, record: Component, original: Time, start: Time, end?: Time, master?: Component) {
    if (cancelled(record) || privateClass(record) || (master && privateClass(master))) return;
    if (!inWindow(start, end)) return;
    const title = text(record, 'summary');
    const location = text(record, 'location') || (!record.hasProperty('location') && master && text(master, 'location')) || '';
    const desc = text(record, 'description'); // Never inherit approval to publish an override description.
    const marks = [...tokens(title), ...tokens(desc)];
    const publicTitle = stripMarkers(title);
    if (personalContact.test(publicTitle)) { exclude('Contact information in title', record, start, end); return; }
    const deniedWord = !marks.includes('#public') ? denied.exec(publicTitle)?.[0] : undefined;
    if (deniedWord) { exclude(`Denylist: ${deniedWord.toLowerCase()}`, record, start, end); return; }
    if (start.isDate && hiddenAllDay.has(titleKey(publicTitle))) {
      redactedUids.add(uid);
      exclude('All-day marker title', record, start, end);
      return;
    }
    const startIso = validTime(start);
    const endIso = end ? validTime(end) : undefined;
    if (end && (end.isDate !== start.isDate || !endIso || endIso <= startIso)) throw new Error('Invalid event duration');
    const explicitTcc = marks.includes('#tcc') || marks.includes('[tcc]');
    const cat = category(publicTitle, explicitTcc);
    const brand = explicitTcc ? 'tcc' : 'church';
    const summary = marks.includes('#public-details') && !personalContact.test(desc) ? stripMarkers(desc) : '';
    const id = `gcal-${createHash('sha256').update(JSON.stringify([uid, validTime(original)])).digest('hex').slice(0, 32)}`;
    const venue = displayLocation(location);
    results.set(id, { id, uid, title: publicTitle, start: startIso, end: endIso, allDay: start.isDate, summary,
      location: venue.location, locationUnconfirmed: venue.locationUnconfirmed, category: cat, brand });
  }
  const endOf = (component: Component, start: Time, master?: Component) => {
    // DTEND is an exact instant for timed events; DURATION can express nominal
    // civil days. Do not turn an explicit 03:30 into a nonexistent 02:30 at DST.
    const span = ['dtend','duration'].some((k) => component.hasProperty(k)) ? component : master;
    if (!span || !['dtend','duration'].some((k) => span.hasProperty(k))) return undefined;
    const explicit = time(span, 'dtend');
    const templateStart = time(span, 'dtstart');
    if (explicit) {
      if (explicit.isDate !== start.isDate) throw new Error('Mismatched event date types');
      if (span === component && (!templateStart || validTime(templateStart) === validTime(start))) return explicit;
      if (!templateStart) throw new Error('No start for inherited event end');
      if (!start.isDate) {
        const seconds = start.toUnixTime() + explicit.toUnixTime() - templateStart.toUnixTime();
        return ICAL.Time.fromJSDate(new Date(seconds * 1000), true);
      }
    }
    const finish = start.clone();
    finish.addDuration(new ICAL.Event(span).duration);
    return finish;
  };
  for (const [uid, master] of masters) {
    if (cancelled(master) || isRedacted(uid, master)) continue;
    const start = time(master, 'dtstart');
    if (!start) throw new Error('Missing event start');
    const byStart = overrides.get(uid);
    if (master.hasProperty('rrule') || master.hasProperty('rdate') || master.hasProperty('exdate')) {
      const iterator = new ICAL.Event(master).iterator();
      for (let occurrence = iterator.next(); occurrence; occurrence = iterator.next()) {
        if (++steps > MAX_STEPS) throw new Error('Recurrence safety limit');
        if (day(occurrence) > lastDay) break;
        if (!byStart?.has(validTime(occurrence))) add(uid, master, occurrence, occurrence, endOf(master, occurrence));
      }
    } else if (!byStart?.has(validTime(start))) add(uid, master, start, start, endOf(master, start));
  }
  for (const [uid, map] of overrides) {
    const master = masters.get(uid);
    if (master && (cancelled(master) || isRedacted(uid, master))) continue;
    for (const override of map.values()) {
      if (cancelled(override) || isRedacted(uid, override)) continue;
      const original = time(override, 'recurrence-id')!;
      const start = time(override, 'dtstart') ?? original;
      add(uid, override, original, start, endOf(override, start, master), master);
    }
  }
  const unique = new Map<string, GoogleOccurrence>();
  const duplicateUids = new Set<string>();
  // Sort first so the published ID and routing do not depend on feed record order.
  for (const event of [...results.values()].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)) {
    const key = JSON.stringify([event.title, event.start, locationKey(event.location ?? '')]);
    const kept = unique.get(key);
    if (kept) {
      duplicateUids.add(event.uid);
      audit?.duplicate?.(kept, event);
    } else unique.set(key, event);
  }
  return { occurrences: [...unique.values()], redactedUids, duplicateUids };
}
async function fetchCalendar(): Promise<string> {
  const response = await fetch(SITE.calendar.icsUrl, { redirect: 'error', signal: AbortSignal.timeout(12_000) });
  if (!response.ok || !response.body) throw new Error('Calendar fetch failed');
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if ((size += value.length) > MAX_BYTES) throw new Error('Calendar size limit');
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks));
}
export async function loadCalendar(now: Date): Promise<CalendarImport> {
  const fixture = process.env.GCAL_FIXTURE_PATH;
  const empty = { occurrences: [], redactedUids: new Set<string>(), duplicateUids: new Set<string>() };
  if (!fixture && !liveCalendarEnabled()) return empty;
  try {
    const source = fixture ? await readFile(fixture, 'utf8') : await fetchCalendar();
    return parseGoogleCalendar(source, now);
  } catch {
    // Never include URLs, titles, or raw parser diagnostics from the feed in CI logs.
    console.warn('[gcal-ics] Fetch or parse failed. Continuing with Markdown events only.');
    return empty;
  }
}
