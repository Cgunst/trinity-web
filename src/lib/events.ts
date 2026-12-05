import { siteUrl, type Brand } from './brand';
import { fixtureCalendarDate, loadCalendar } from './gcal';
import { getCollection, type CollectionEntry } from 'astro:content';
import type { IcsEvent } from './ics';
import { formatDate, isDuringChicagoWeek, isUpcomingSchedule, scheduleStartDay } from './site';
export { CATEGORY_LABELS } from './site';

type MarkdownEvent = CollectionEntry<'events'>;
export type AnyEvent = MarkdownEvent & { imported?: true; providerBrand?: Brand; explicitTcc?: boolean; location?: string; enrichment?: MarkdownEvent };
export type ConfirmedEvent = AnyEvent & { data: Extract<AnyEvent['data'], { dateConfirmed: true }> };

export const CATEGORY_IDS = ['worship', 'bible-study', 'community', 'market', 'groups'] as const;
export type EventCategory = (typeof CATEGORY_IDS)[number];
/** Groups are discoverable on both landings; an explicit provider route takes precedence. */
export function eventInBrand(event: AnyEvent, brand: Brand): boolean {
  if (event.providerBrand) return event.providerBrand === brand || (event.data.category === 'groups' && !event.explicitTcc && brand === 'tcc');
  const { category } = event.data;
  return (brand === 'tcc' ? ['community', 'market', 'groups'].includes(category) : ['worship', 'bible-study', 'groups'].includes(category));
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
  const [markdown, { occurrences: google, redactedUids }] = await Promise.all([getCollection('events'), loadCalendar(buildTime)]);
  const matches = new Map(markdown.filter((event) => event.data.googleUid).sort(compareIdentity).reverse().map((event) => [event.data.googleUid, event]));
  const imported: AnyEvent[] = google.flatMap((event) => {
    const enrichment = matches.get(event.uid);
    if (enrichment && !isPublicEvent(enrichment)) return [];
    const approved = enrichment && !enrichment.data.sample ? enrichment : undefined;
    const fields = { title: event.title, start: event.start, end: event.end, allDay: event.allDay,
      dateConfirmed: true as const, category: event.category, summary: approved?.data.summary || event.summary,
      public: true, sample: false as const, featured: approved?.data.featured ?? false,
      room: approved?.data.room, roomConfirmed: approved?.data.roomConfirmed ?? false,
      entrance: approved?.data.entrance, entranceConfirmed: approved?.data.entranceConfirmed ?? false,
      outreachConfirmed: false };
    const data: ConfirmedEvent['data'] = fields.allDay ? { ...fields, allDay: true } : { ...fields, allDay: false };
    return [{ collection: 'events', id: event.id, data, imported: true, providerBrand: event.brand,
      explicitTcc: event.explicitTcc, location: event.location, enrichment: approved }];
  });
  // Linked Markdown replaces the imported metadata, not the recurrence schedule.
  // If the feed is missing, a separately confirmed Markdown entry can still stand alone.
  const activeUids = new Set([...redactedUids, ...google.map((event) => event.uid)]);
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
    url: new URL(siteUrl(event.providerBrand ?? 'church', `/events/${event.id}/`), site).href,
    title: event.data.title,
    summary: event.data.summary,
    location: event.location,
    startIso: event.data.start,
    endIso: event.data.end,
    allDay: event.data.allDay,
  };
}
