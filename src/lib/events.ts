import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { centralDateKey } from './site';

/** Normalized event shape shared by Markdown and Google Calendar events. */
export interface NormalizedEvent {
  id: string;
  source: 'markdown' | 'gcal';
  body?: string;
  data: {
    title: string;
    start: string;
    end?: string;
    allDay: boolean;
    category: string;
    room?: CollectionEntry<'rooms'> | string;
    entrance?: string;
    summary: string;
    featured: boolean;
    outreachNote?: string;
    public: boolean;
    sample: boolean;
    dateConfirmed: boolean;
    dateLabel?: string;
  };
}

export type AnyEvent = NormalizedEvent;

/** All public events from Markdown + optional Google Calendar, soonest first. */
export async function getAllEvents(): Promise<AnyEvent[]> {
  const [md, gcal] = await Promise.all([
    getCollection('events'),
    getCollection('gcalEvents'),
  ]);
  const merged: AnyEvent[] = [
    ...md.filter((e) => e.data.public).map((e) => ({ ...e, source: 'markdown' as const }) as AnyEvent),
    ...gcal.map((e) => ({ ...e, body: undefined, source: 'gcal' as const }) as AnyEvent),
  ];
  const now = Date.now();
  return merged
    .filter((e) => new Date(e.data.start).getTime() >= now - 24 * 3600 * 1000)
    .sort((a, b) => new Date(a.data.start).getTime() - new Date(b.data.start).getTime());
}

export async function getEvent(slug: string) {
  return getEntry('events', slug);
}

export function eventDateKey(e: AnyEvent): string {
  // Group by the America/Chicago calendar date, not UTC — a 7 PM Central event
  // is on the same local day, even though its UTC instant is the next day.
  return centralDateKey(e.data.start);
}

export function groupByDate(events: AnyEvent[]): Array<[string, AnyEvent[]]> {
  const groups = new Map<string, AnyEvent[]>();
  for (const e of events) {
    const k = eventDateKey(e);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(e);
  }
  return [...groups.entries()];
}

export const CATEGORY_IDS = ['worship', 'bible-study', 'community', 'market', 'groups'] as const;

export const CATEGORY_LABELS: Record<string, string> = {
  worship: 'Worship',
  'bible-study': 'Bible Study',
  community: 'Community',
  market: 'Farmers Market',
  groups: 'Groups',
};
