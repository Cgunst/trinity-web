import type { APIRoute } from 'astro';

/** Full calendar feed of all public upcoming events with confirmed dates. */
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
    // Location comes from the event's room (building included), not a hardcoded string.
    const room = data.room && typeof data.room === 'object' ? data.room : undefined;
    const location = room ? `${room.data.name}, ${room.data.building}` : undefined;
    const ics = buildIcs({
      uid: `${e.id}@trinityhartfordwi.org`,
      title: data.title,
      startIso: data.start,
      endIso: data.end,
      summary: description,
      location,
      url: new URL(`/events/${e.id}/`, site).toString(),
      allDay: data.allDay,
    });
    // Reuse buildIcs (folding + escaping live there); strip its VCALENDAR wrapper
    // because this feed emits one VCALENDAR around all VEVENTs.
    lines.push(
      ics
        .split('\r\n')
        .filter((l) => !/^(BEGIN:VCALENDAR|END:VCALENDAR|VERSION:|PRODID:|CALSCALE:|METHOD:)/.test(l))
        .join('\r\n'),
    );
  }
  lines.push('END:VCALENDAR');
  return new Response(lines.join('\r\n') + '\r\n', {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8' },
  });
};
