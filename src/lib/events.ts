import { siteUrl, type Brand } from './brand';
import { fixtureCalendarDate, loadCalendar } from './gcal';
import { getCollection, type CollectionEntry } from 'astro:content';
import type { IcsEvent } from './ics';
import { formatDate, formatTime, isDuringChicagoWeek, isUpcomingSchedule, scheduleStartDay } from './site';
export { CATEGORY_LABELS } from './site';

type MarkdownEvent = CollectionEntry<'events'>;
export type AnyEvent = MarkdownEvent & { imported?: true; location?: string; locationUnconfirmed?: boolean; enrichment?: MarkdownEvent };
export type ConfirmedEvent = AnyEvent & { data: Extract<AnyEvent['data'], { dateConfirmed: true }> };

export const CATEGORY_IDS = ['worship', 'bible-study', 'community', 'market', 'groups'] as const;
export type EventCategory = (typeof CATEGORY_IDS)[number];
export function eventInBrand(event: AnyEvent, brand: Brand): boolean {
  return event.data.brand === brand;
}
export function isDateOnlyService(event: AnyEvent): boolean {
  return event.data.allDay && /\b(?:worship|services?)\b/i.test(event.data.title);
}
export function allDayEventLabel(event: AnyEvent): string {
  return isDateOnlyService(event) ? 'Time to be announced' : 'All day';
}
export function eventStartLabel(event: ConfirmedEvent): string {
  return event.data.allDay ? allDayEventLabel(event) : formatTime(event.data.start);
}
export const EVENT_FEED_PATH = '/events.ics';
export const buildTime = fixtureCalendarDate();

export const isPublicEvent = (event: AnyEvent): boolean => event.data.public === true;

export function isCalendarEvent(event: AnyEvent): event is ConfirmedEvent {
  return isPublicEvent(event) && event.data.dateConfirmed === true;
}

let merged: Promise<AnyEvent[]> | undefined;
export function getPublicEvents(): Promise<AnyEvent[]> {
  return merged ??= mergePublicEvents();
}
async function mergePublicEvents(): Promise<AnyEvent[]> {
  const [markdown, { occurrences: google, redactedUids, duplicateUids }] = await Promise.all([getCollection('events'), loadCalendar(buildTime)]);
  const matches = new Map(markdown.filter((event) => event.data.googleUid).sort(compareIdentity).reverse().map((event) => [event.data.googleUid, event]));
  const imported: AnyEvent[] = google.flatMap((event) => {
    const enrichment = matches.get(event.uid);
    if (enrichment && !isPublicEvent(enrichment)) return [];
    const approved = enrichment && !enrichment.data.sample ? enrichment : undefined;
    const fields = { title: event.title, start: event.start, end: event.end, allDay: event.allDay,
      dateConfirmed: true as const, category: event.category, brand: event.brand, summary: approved?.data.summary || event.summary,
      public: true, sample: false as const, featured: approved?.data.featured ?? false,
      room: approved?.data.room, roomConfirmed: approved?.data.roomConfirmed ?? false,
      entrance: approved?.data.entrance, entranceConfirmed: approved?.data.entranceConfirmed ?? false,
      outreachConfirmed: false };
    const data: ConfirmedEvent['data'] = fields.allDay ? { ...fields, allDay: true } : { ...fields, allDay: false };
    return [{ collection: 'events', id: event.id, data, imported: true, location: event.location, locationUnconfirmed: event.locationUnconfirmed, enrichment: approved }];
  });
  // Linked Markdown replaces the imported metadata, not the recurrence schedule.
  // If the feed is missing, a separately confirmed Markdown entry can still stand alone.
  const activeUids = new Set([...redactedUids, ...duplicateUids, ...google.map((event) => event.uid)]);
  return [...markdown.filter((event) => isPublicEvent(event) && (!event.data.googleUid || !activeUids.has(event.data.googleUid))), ...imported];
}

const byTitle = new Intl.Collator('en-US');
function compareIdentity(a: AnyEvent, b: AnyEvent): number {
  return byTitle.compare(a.data.title, b.data.title) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

function compareEvents(a: ConfirmedEvent, b: ConfirmedEvent): number {
  const day = scheduleStartDay(a.data).localeCompare(scheduleStartDay(b.data));
  if (day) return day;
  if (a.data.allDay !== b.data.allDay) return a.data.allDay ? -1 : 1;
  const time = a.data.allDay ? 0 : Date.parse(a.data.start) - Date.parse(b.data.start);
  return time || compareIdentity(a, b);
}

// A detail page can outlive its listing. Only point back to a day the agenda contains.
export function isListedDate(event: AnyEvent, now = buildTime): event is ConfirmedEvent {
  return isCalendarEvent(event) && isUpcomingSchedule(event.data, now);
}

function upcomingConfirmed(events: AnyEvent[], now: Date): ConfirmedEvent[] {
  return events.filter((event): event is ConfirmedEvent => isListedDate(event, now)).sort(compareEvents);
}

export async function getUpcomingConfirmedEvents(now = buildTime): Promise<ConfirmedEvent[]> {
  return upcomingConfirmed(await getPublicEvents(), now);
}

export function isThisWeekEvent(event: AnyEvent, now = buildTime): event is ConfirmedEvent {
  return isCalendarEvent(event) && isDuringChicagoWeek(event.data, now);
}

/** Public event lists show upcoming dates first, followed by undated entries. */
export async function getAllEvents(now = buildTime): Promise<AnyEvent[]> {
  const events = await getPublicEvents();
  return [
    ...upcomingConfirmed(events, now),
    // A retired sample can still explain an old bookmark. Never match or hide real items by title.
    ...events.filter((event) => !isCalendarEvent(event) && !event.data.samplePageOnly).sort(compareIdentity),
  ];
}

// Only the imported and already filtered venue can identify a meeting place.
// The church and the Community Center can each host a church calendar event.
export function eventLocationLabel(event: AnyEvent): string | undefined {
  if (!event.location) return undefined;
  return event.locationUnconfirmed ? `${event.location} (address being confirmed)` : event.location;
}

export function eventDateLabel(event: AnyEvent): string {
  return event.data.dateConfirmed ? formatDate(event.data.start) : event.data.dateLabel ?? 'Date not confirmed';
}

// Details, the service date picker and their destinations use the same Central day key.
export function agendaDayId(day: string): string {
  return `day-${day}`;
}

export function worshipDayId(day: string): string {
  return `service-${day}`;
}

export function groupByDate<T extends AnyEvent>(events: T[]): Array<[string | undefined, T[]]> {
  const groups = new Map<string | undefined, T[]>();
  for (const event of events) {
    const key = event.data.dateConfirmed ? scheduleStartDay(event.data) : undefined;
    const entries = groups.get(key) ?? [];
    entries.push(event);
    groups.set(key, entries);
  }
  return [...groups.entries()];
}

export function toIcsEvent(event: ConfirmedEvent, site: URL): IcsEvent {
  return {
    uid: `${event.id}@trinityhartfordwi.org`,
    url: new URL(siteUrl(event.data.brand, `/events/${event.id}/`), site).href,
    title: event.data.title,
    summary: event.data.summary,
    location: event.location,
    startIso: event.data.start,
    endIso: event.data.end,
    allDay: event.data.allDay,
  };
}
