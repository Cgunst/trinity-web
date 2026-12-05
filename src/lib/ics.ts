/** Build an RFC 5545 ICS file body. Times are treated as America/Chicago local. */
function esc(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

function fold(line: string): string {
  const out: string[] = [];
  let rest = line;
  while (rest.length > 73) {
    out.push(rest.slice(0, 73));
    rest = ' ' + rest.slice(73);
  }
  out.push(rest);
  return out.join('\r\n');
}

function stamp(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}${p(date.getUTCMonth() + 1)}${p(date.getUTCDate())}T${p(date.getUTCHours())}${p(date.getUTCMinutes())}00Z`;
}

export function buildIcs(opts: {
  uid: string;
  title: string;
  startIso: string;
  endIso?: string;
  summary: string;
  location?: string;
  url: string;
  allDay?: boolean;
}): string {
  const now = stamp(new Date());
  const start = new Date(opts.startIso);
  // All-day events: DTEND is exclusive, so default to start + 1 day.
  const end = opts.endIso
    ? new Date(opts.endIso)
    : new Date(start.getTime() + (opts.allDay ? 24 : 1) * 3600 * 1000);
  let dtstart: string;
  let dtend: string;
  if (opts.allDay) {
    const d = (x: Date) => `${x.getUTCFullYear()}${String(x.getUTCMonth() + 1).padStart(2, '0')}${String(x.getUTCDate()).padStart(2, '0')}`;
    dtstart = `DTSTART;VALUE=DATE:${d(start)}`;
    dtend = `DTEND;VALUE=DATE:${d(end)}`;
  } else {
    dtstart = `DTSTART:${stamp(start)}`;
    dtend = `DTEND:${stamp(end)}`;
  }
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Trinity Hartford WI//trinity-web//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${esc(opts.uid)}`,
    `DTSTAMP:${now}`,
    dtstart,
    dtend,
    `SUMMARY:${esc(opts.title)}`,
    `DESCRIPTION:${esc(opts.summary)}`,
    opts.location ? `LOCATION:${esc(opts.location)}` : null,
    `URL:${esc(opts.url)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean) as string[];
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function googleCalendarLink(opts: {
  title: string;
  startIso: string;
  endIso?: string;
  summary: string;
  location?: string;
}): string {
  const fmt = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const start = new Date(opts.startIso);
  const end = opts.endIso ? new Date(opts.endIso) : new Date(start.getTime() + 3600 * 1000);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: opts.title,
    dates: `${fmt(start)}/${fmt(end)}`,
    details: opts.summary,
  });
  if (opts.location) params.set('location', opts.location);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
