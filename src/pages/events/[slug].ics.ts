import type { APIRoute, GetStaticPaths } from 'astro';
import { getPublicEvents, isCalendarEvent, toIcsEvent, type ConfirmedEvent } from '../../lib/events';
import { buildIcs } from '../../lib/ics';

export const getStaticPaths: GetStaticPaths = async () => {
  return (await getPublicEvents()).filter(isCalendarEvent)
    .map((event) => ({ params: { slug: event.id }, props: { event } }));
};

export const GET: APIRoute = ({ props, site }) => {
  if (!site) throw new Error('Set Astro site to export calendar URLs');
  return new Response(buildIcs(toIcsEvent(props.event as ConfirmedEvent, site)), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8' },
  });
};
