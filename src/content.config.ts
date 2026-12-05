import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';

/** Minimal RFC 5545 parser — enough for Google Calendar public ICS feeds. */
function unfold(text: string): string[] {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((l) => l !== '')
    .reduce<string[]>((acc, line) => {
      if (line.startsWith(' ') || line.startsWith('\t')) {
        if (acc.length) acc[acc.length - 1] += line.slice(1);
      } else acc.push(line);
      return acc;
    }, []);
}

function icsDate(value: string): { iso: string; allDay: boolean } | null {
  if (!value) return null;
  const m = value.match(/(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2}))?/);
  if (!m) return null;
  const [, y, mo, d, h, mi, s] = m;
  if (h === undefined) return { iso: `${y}-${mo}-${d}`, allDay: true };
  const dt = new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s));
  dt.setUTCHours(dt.getUTCHours() - 6); // CST; DST drift tolerated — confirmed events use Markdown
  return { iso: dt.toISOString(), allDay: false };
}

interface IcsEvent {
  uid: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  description: string;
}

function parseICS(text: string): IcsEvent[] {
  const lines = unfold(text);
  const events: IcsEvent[] = [];
  let cur: Partial<IcsEvent> | null = null;
  for (const line of lines) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).toUpperCase();
    const value = line.slice(idx + 1);
    if (key === 'BEGIN' && value === 'VEVENT') cur = {};
    else if (key === 'END' && value === 'VEVENT') {
      if (cur && cur.start && cur.title) {
        events.push({
          uid: cur.uid || '',
          title: cur.title,
          start: cur.start,
          end: cur.end || cur.start,
          allDay: cur.allDay || false,
          description: cur.description || '',
        });
      }
      cur = null;
    } else if (cur) {
      if (key.startsWith('UID')) cur.uid = value;
      else if (key.startsWith('SUMMARY')) cur.title = value.replace(/\\,/g, ',').replace(/\\n/g, ' ');
      else if (key.startsWith('DESCRIPTION')) cur.description = value.replace(/\\,/g, ',').replace(/\\n/g, ' ');
      else if (key.startsWith('DTSTART')) {
        const d = icsDate(value);
        if (d) { cur.start = d.iso; cur.allDay = d.allDay; }
      } else if (key.startsWith('DTEND')) {
        const d = icsDate(value);
        if (d) cur.end = d.iso;
      }
    }
  }
  return events;
}

/**
 * Optional Google Calendar source: if GCAL_ICS_URL is set at build time,
 * merge the calendar's public ICS events into the gcalEvents collection
 * (merged with Markdown events at query time in src/lib/events.ts).
 */
async function gcalEntries(): Promise<Array<{ id: string; data: Record<string, unknown> }>> {
  // Read the env var without `process` (not guaranteed inside the content config VM).
  const envUrl =
    (typeof process !== 'undefined' && process.env && process.env.GCAL_ICS_URL) || undefined;
  if (!envUrl) return [];
  try {
    const res = await fetch(envUrl, { headers: { Accept: 'text/calendar' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    return parseICS(text).map((ev, i) => {
      const title = (ev.title || 'Event').replace(/\s+/g, ' ').trim();
      const t = title.toLowerCase();
      let category = 'community';
      if (/worship|service|advent|lent|christmas|easter|holy/.test(t)) category = 'worship';
      else if (/bible|study|devotion/.test(t)) category = 'bible-study';
      else if (/market/.test(t)) category = 'market';
      else if (/board|council|committee|4-h|meeting/.test(t)) category = 'groups';
      return {
        id: ev.uid || `gcal-${i}`,
        data: {
          title: `${title} [from Google Calendar]`,
          start: ev.start,
          end: ev.end,
          allDay: ev.allDay,
          category,
          summary: ev.description || '',
          featured: false,
          public: true,
          room: undefined,
          entrance: undefined,
          outreachNote: undefined,
          sample: false,
          dateConfirmed: true,
          dateLabel: undefined,
        },
      };
    });
  } catch (err) {
    console.warn(`[gcal-ics] Failed to load GCAL_ICS_URL (${envUrl}): ${err}. Continuing with Markdown events only.`);
    return [];
  }
}

const eventBaseSchema = z.object({
  title: z.string(),
  start: z.string(),
  end: z.string().optional(),
  allDay: z.boolean().default(false),
  category: z.enum(['worship', 'bible-study', 'community', 'market', 'groups']),
  room: reference('rooms').optional(),
  entrance: z.string().optional(),
  entranceConfirmed: z.boolean().optional(),
  summary: z.string(),
  featured: z.boolean().default(false),
  outreachNote: z.string().optional(),
  public: z.boolean().default(true),
  /** Sample/placeholder event — rendered with a visible "not confirmed" badge. */
  sample: z.boolean().default(false),
  /** False when the date/time is invented: no .ics is generated and the date shows as unconfirmed. */
  dateConfirmed: z.boolean().default(true),
  /** Optional human date label overriding the rendered date/time (e.g. "Mid-January 2027"). */
  dateLabel: z.string().optional(),
});

/** Markdown events: `sample: true` implies `dateConfirmed: false`. */
const eventSchema = eventBaseSchema.transform((data) => ({
  ...data,
  // A sample event is by definition unconfirmed: it can never produce an .ics,
  // a Google Calendar link, a /events.ics entry, or a This-Week placement.
  dateConfirmed: data.dateConfirmed && !data.sample,
}));

const events = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/events' }),
  schema: eventSchema,
});

const gcalEvents = defineCollection({
  loader: async () => (await gcalEntries()).map((e) => ({ id: e.id, data: e.data })),
  schema: eventBaseSchema.omit({ room: true }),
});

const rooms = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/rooms' }),
  schema: z.object({
    id: z.string(),
    name: z.string(),
    roomNumber: z.string().optional(),
    building: z.string().default('Trinity Community Center'),
    capacity: z.number().optional(),
    /** Capacity may only be published from posted occupancy limits. */
    capacityConfirmed: z.boolean().optional(),
    features: z.array(z.string()).default([]),
    photo: z.string().optional(),
    mapId: z.string().optional(),
    accessible: z.boolean().default(true),
    description: z.string(),
  }),
});

const tenants = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/tenants' }),
  schema: z.object({
    name: z.string(),
    description: z.string().optional(),
    website: z.string().url().optional(),
    contact: z.string().optional(),
    room: reference('rooms').optional(),
    listed: z.boolean().default(false),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    updated: z.string().optional(),
  }),
});

export const collections = { events, gcalEvents, rooms, tenants, pages };
