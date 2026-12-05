import { getCollection, type CollectionEntry } from 'astro:content';
import type { IcsEvent } from './ics';
import { formatDate, isDuringChicagoWeek, isUpcomingSchedule, scheduleStartDay, withBase } from './site';
export { CATEGORY_LABELS } from './site';

export type AnyEvent = CollectionEntry<'events'>;
export type ConfirmedEvent = AnyEvent & { data: Extract<AnyEvent['data'], { dateConfirmed: true }> };

export const CATEGORY_IDS = ['worship', 'bible-study', 'community', 'market', 'groups'] as const;
export type EventCategory = (typeof CATEGORY_IDS)[number];
export const EVENT_FEED_PATH = '/events.ics';
const buildTime = new Date();

export const isPublicEvent = (event: AnyEvent): boolean => event.data.public === true;

export function isCalendarEvent(event: AnyEvent): event is ConfirmedEvent {
  return isPublicEvent(event) && event.data.dateConfirmed === true;
}

export function getPublicEvents() {
  return getCollection('events', isPublicEvent);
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

function upcomingConfirmed(events: AnyEvent[], now: Date): ConfirmedEvent[] {
  return events.filter(isCalendarEvent).filter(({ data }) => isUpcomingSchedule(data, now)).sort(compareEvents);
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
    ...events.filter((event) => !isCalendarEvent(event)).sort(compareIdentity),
  ];
}

export function eventDateLabel(event: AnyEvent): string {
  return event.data.dateConfirmed ? formatDate(event.data.start) : event.data.dateLabel ?? 'Date not confirmed';
}

export function groupByDate(events: AnyEvent[]): Array<[string | undefined, AnyEvent[]]> {
  const groups = new Map<string | undefined, AnyEvent[]>();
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
    url: new URL(withBase(`/events/${event.id}/`), site).href,
    title: event.data.title,
    summary: event.data.summary,
    startIso: event.data.start,
    endIso: event.data.end,
    allDay: event.data.allDay,
  };
}
