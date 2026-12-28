import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';

function isCivilDate(date: string): boolean {
  if (!/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === date;
}

const civilDate = z.string().refine(isCivilDate, 'Use a real date in YYYY-MM-DD form');
const timedInstant = z.string().refine((value) => {
  return /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(value)
    && isCivilDate(value.slice(0, 10)) && Number.isFinite(Date.parse(value));
}, 'Use a real ISO date and time with an explicit offset or Z');

const eventBase = z.object({
  title: z.string(),
  brand: z.enum(['church', 'tcc']).default('church'),
  googleUid: z.string().trim().min(1).optional(),
  samplePageOnly: z.boolean().optional(),
  category: z.enum(['worship', 'bible-study', 'community', 'market', 'groups']),
  room: reference('rooms').optional(),
  roomConfirmed: z.boolean().default(false),
  entrance: z.string().optional(),
  entranceConfirmed: z.boolean().default(false),
  summary: z.string(),
  featured: z.boolean().default(false),
  outreachNote: z.string().optional(),
  outreachConfirmed: z.boolean().default(false),
  public: z.boolean().default(true),
});
const confirmed = eventBase.extend({
  dateConfirmed: z.literal(true), sample: z.literal(false).default(false), dateLabel: z.never().optional(),
});
const eventSchema = z.union([
  confirmed.extend({ allDay: z.literal(true), start: civilDate, end: civilDate.optional() }),
  confirmed.extend({ allDay: z.literal(false).default(false), start: timedInstant, end: timedInstant.optional() }),
  eventBase.extend({
    dateConfirmed: z.literal(false), sample: z.boolean().default(false),
    dateLabel: z.string().trim().min(1).optional(), allDay: z.literal(false).default(false),
    start: z.never().optional(), end: z.never().optional(),
  }),
]).superRefine((data, ctx) => {
  if (data.samplePageOnly && (!data.sample || data.googleUid !== undefined)) {
    ctx.addIssue({ code: 'custom', path: ['samplePageOnly'], message: 'Only unlinked samples can be kept as a bookmark' });
  }
  if (data.dateConfirmed && data.end) {
    const ordered = data.allDay ? data.end > data.start : Date.parse(data.end) > Date.parse(data.start);
    if (!ordered) ctx.addIssue({ code: 'custom', path: ['end'], message: 'End must be after start (exclusive for all-day events)' });
  }
  if (data.entrance && !data.entranceConfirmed) {
    ctx.addIssue({ code: 'custom', path: ['entrance'], message: 'An entrance requires explicit confirmation' });
  }
});

const events = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/events' }),
  schema: eventSchema,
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
    // Unknown is neither a guarantee nor a claim that the room is inaccessible.
    accessible: z.boolean().optional(),
    accessibleConfirmed: z.boolean().default(false),
    description: z.string(),
  }).refine(room => room.accessibleConfirmed === (room.accessible !== undefined), {
    message: 'Set accessible and accessibleConfirmed: true together, or omit accessible.',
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

export const collections = { events, rooms, tenants, pages };