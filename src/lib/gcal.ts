/**
 * Parse a public Google Calendar ICS feed into normalized event data.
 * Uses node-ical (ical.js) with rrule expansion over a bounded window and
 * EXDATE support. TZID times are converted to UTC instants by ical.js.
 */
import * as nodeIcal from 'node-ical';

export interface GcalEvent {
  uid: string;
  title: string;
  start: string; // ISO instant (UTC) or YYYY-MM-DD for all-day
  end: string;
  allDay: boolean;
  description: string;
}

/** Loose structural view of a VEVENT (node-ical's types are too narrow here). */
interface VEventLike {
  uid?: string;
  summary?: string;
  description?: string;
  start?: string | Date;
  end?: string | Date;
  datetype?: string;
  rrule?: { between(...a: unknown[]): Date[] };
  exdate?: Record<string, Date>;
}

const WINDOW_DAYS = 120;

/** Expand a recurring VEVENT into concrete occurrences inside the window. */
function expandOccurrences(ev: VEventLike, windowStart: Date, windowEnd: Date): Date[] {
  const dtstart = new Date(ev.start ?? 0);
  if (!ev.rrule) {
    return dtstart >= windowStart && dtstart <= windowEnd ? [dtstart] : [];
  }
  let occ = ev.rrule.between(windowStart, windowEnd, true);
  // The first DTSTART is always an occurrence, even if before the window.
  if (occ.length && dtstart < occ[0]) occ = [dtstart, ...occ];
  // EXDATE support: drop occurrences matching an EXDATE instant, or on the
  // same UTC calendar date (covers date-only exdates produced by ical.js).
  const exdates = Object.values(ev.exdate ?? {}).map((d) => new Date(d));
  const exKeys = new Set(exdates.map((d) => d.toISOString()));
  const exDayKeys = new Set(exdates.map((d) => d.toISOString().slice(0, 10)));
  occ = occ.filter((d) => {
    const iso = d.toISOString();
    if (exKeys.has(iso)) return false;
    return !exDayKeys.has(iso.slice(0, 10));
  });
  return occ;
}

export async function parseCalendarUrl(url: string, opts?: { now?: Date }): Promise<GcalEvent[]> {
  const res = await fetch(url, { headers: { Accept: 'text/calendar' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parseCalendarText(await res.text(), opts);
}

export async function parseCalendarText(text: string, opts?: { now?: Date }): Promise<GcalEvent[]> {
  const now = opts?.now ?? new Date();
  const windowStart = new Date(now.getTime() - 7 * 24 * 3600 * 1000); // keep this week's past days
  const windowEnd = new Date(now.getTime() + WINDOW_DAYS * 24 * 3600 * 1000);

  const cal = (await nodeIcal.async.parseICS(text)) as Record<string, { type?: string } & VEventLike>;
  const out: GcalEvent[] = [];
  for (const key of Object.keys(cal)) {
    const ev = cal[key];
    if (ev?.type !== 'VEVENT') continue;
    const allDay = ev.datetype === 'date';
    const occ = expandOccurrences(ev, windowStart, windowEnd);
    const startRaw = ev.start ? new Date(ev.start) : undefined;
    const endRaw = ev.end ? new Date(ev.end) : undefined;
    const dur =
      startRaw && endRaw && !allDay ? endRaw.getTime() - startRaw.getTime() : 3600 * 1000;
    for (const start of occ) {
      out.push({
        uid: String(ev.uid ?? key),
        title: String(ev.summary ?? 'Event'),
        start: allDay ? start.toISOString().slice(0, 10) : start.toISOString(),
        end: allDay ? '' : new Date(start.getTime() + dur).toISOString(),
        allDay,
        description: String(ev.description ?? ''),
      });
    }
  }
  out.sort((a, b) => a.start.localeCompare(b.start));
  return out;
}

/** Guess a site category from the event title. */
export function guessCategory(title: string): string {
  const t = title.toLowerCase();
  if (/worship|service|advent|lent|christmas|easter|holy/.test(t)) return 'worship';
  if (/bible|study|devotion/.test(t)) return 'bible-study';
  if (/market/.test(t)) return 'market';
  if (/board|council|committee|4-h|meeting/.test(t)) return 'groups';
  return 'community';
}
