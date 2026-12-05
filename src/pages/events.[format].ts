import type { APIRoute, GetStaticPaths } from 'astro';
import { getUpcomingConfirmedEvents, toIcsEvent, type ConfirmedEvent } from '../lib/events';
import { buildCalendar } from '../lib/ics';

// Keep /events.ics, but do not generate a file (or a pretend 404 file) when empty.
export const getStaticPaths: GetStaticPaths = async () => {
  const events = await getUpcomingConfirmedEvents();
  return events.length > 0 ? [{ params: { format: 'ics' }, props: { events } }] : [];
};

export const GET: APIRoute = ({ props, site }) => {
  if (!site) throw new Error('Set Astro site to export calendar URLs');
  const events = props.events as ConfirmedEvent[];
  return new Response(buildCalendar(events.map((event) => toIcsEvent(event, site))), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8' },
  });
};
