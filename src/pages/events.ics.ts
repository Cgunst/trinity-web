import type { APIRoute } from 'astro';

/** Full calendar feed of all public upcoming events. */
export const GET: APIRoute = async ({ site }) => {
  const { getAllEvents } = await import('./../lib/events');
  const { buildIcs } = await import('./../lib/ics');
  const events = await getAllEvents();
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Trinity Hartford WI//trinity-web//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Trinity Hartford WI — Events',
  ];
  for (const e of events) {
    const { data } = e;
    // Never publish invented dates/times to the feed.
    if (data.dateConfirmed === false) continue;
    const description = data.sample ? `[Sample event — date not confirmed] ${data.summary}` : data.summary;
    const start = new Date(data.start);
    const end = data.end ? new Date(data.end) : new Date(start.getTime() + 3600 * 1000);
    const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.id}@trinityhartfordwi.org`,
      `DTSTAMP:${stamp(new Date())}`,
      data.allDay
        ? `DTSTART;VALUE=DATE:${start.toISOString().slice(0, 10).replace(/-/g, '')}`
        : `DTSTART:${stamp(start)}`,
      data.allDay
        ? `DTEND;VALUE=DATE:${end.toISOString().slice(0, 10).replace(/-/g, '')}`
        : `DTEND:${stamp(end)}`,
      `SUMMARY:${data.title.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,')}`,
      `DESCRIPTION:${description.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,')}`,
      `URL:${new URL(`/events/${e.id}/`, site).toString()}`,
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return new Response(lines.join('\r\n') + '\r\n', {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8' },
  });
};
