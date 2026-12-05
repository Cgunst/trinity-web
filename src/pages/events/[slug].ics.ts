import type { APIRoute } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import { buildIcs } from '../../lib/ics';

export async function getStaticPaths() {
  const events = await getCollection('events');
  // Unconfirmed dates get no .ics file at all.
  return events
    .filter((event) => event.data.dateConfirmed !== false)
    .map((event) => ({ params: { slug: event.id }, props: { event } }));
}

export const GET: APIRoute = async ({ props, site }) => {
  const event = props.event as CollectionEntry<'events'>;
  // Never generate calendar entries for invented dates/times.
  if (event.data.dateConfirmed === false) {
    return new Response('Date/time not yet confirmed — no calendar file available.', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  const url = new URL(`/events/${event.id}/`, site);
  const description = event.data.sample
    ? `[Sample event — date not confirmed] ${event.data.summary}`
    : event.data.summary;
  const ics = buildIcs({
    uid: `${event.id}@trinityhartfordwi.org`,
    title: event.data.title,
    startIso: event.data.start,
    endIso: event.data.end,
    summary: description,
    location: 'Trinity Community Center, W691 County Rd S, Hartford, WI 53027',
    url: url.toString(),
    allDay: event.data.allDay,
  });
  return new Response(ics, { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
};
