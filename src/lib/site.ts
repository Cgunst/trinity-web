import site from '../data/site.json';

export const SITE = site;

/** Only links that show the actual office number replace the print fallback. */
export const officePhoneLink = { href: `tel:${SITE.phoneHref}`, 'data-office-phone': true } as const;

/** Prefix an internal path with the configured base (default '/trinity-web'). */
export function withBase(path: string): string {
  if (/^https?:|^mailto:|^tel:/.test(path)) return path;
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  if (!path.startsWith('/')) return `${base}/${path}`;
  return `${base}${path}`;
}

export function yearsSince1852(): number {
  return new Date().getFullYear() - 1852;
}

/** Calendar date (YYYY-MM-DD) of an instant in America/Chicago. */
export function centralDateKey(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Chicago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

export function formatDate(iso: string | Date): string {
  const day = typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : centralDateKey(iso);
  return new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
  });
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago', timeZoneName: 'short' });
}

/** Date-only strings are civil dates; timed strings must carry a UTC offset. */
export type EventSchedule =
  | { allDay: true; start: string; end?: string }
  | { allDay: false; start: string; end?: string };

export function shiftCivilDate(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function scheduleStartDay(event: EventSchedule): string {
  return event.allDay ? event.start : centralDateKey(event.start);
}

/** Without a known end, a timed event only has a start instant. */
export function isUpcomingSchedule(event: EventSchedule, now: Date): boolean {
  if (event.allDay) return (event.end ?? shiftCivilDate(event.start, 1)) > centralDateKey(now);
  return event.end ? Date.parse(event.end) > now.getTime() : Date.parse(event.start) >= now.getTime();
}

/** Today and the next six calendar dates in Chicago, excluding ended events. */
export function isDuringChicagoWeek(event: EventSchedule, now: Date): boolean {
  return isUpcomingSchedule(event, now) && scheduleStartDay(event) < shiftCivilDate(centralDateKey(now), 7);
}

export const CATEGORY_LABELS: Record<string, string> = {
  worship: 'Worship',
  'bible-study': 'Bible Study',
  community: 'Community',
  market: 'Farmers Market',
  groups: 'Groups',
};
