import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { guessCategory, parseCalendarUrl } from './lib/gcal';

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
    const events = await parseCalendarUrl(envUrl);
    return events.map((ev) => {
      const category = guessCategory(ev.title);
      return {
        id: ev.uid,
        data: {
          title: ev.title,
          start: ev.start,
          end: ev.end || undefined,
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
    /** Room names are draft until Cody confirms them from the building. */
    nameConfirmed: z.boolean().optional(),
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
