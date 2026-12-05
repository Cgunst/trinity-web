import type { APIRoute } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import { buildIcs } from '../../lib/ics';

export async function getStaticPaths() {
  const events = await getCollection('events');
  return events.map((event) => ({ params: { slug: event.id }, props: { event } }));
}

export const GET: APIRoute = async ({ props, site }) => {
  const event = props.event as CollectionEntry<'events'>;
  const url = new URL(`/events/${event.id}/`, site);
  const ics = buildIcs({
    uid: `${event.id}@trinityhartfordwi.org`,
    title: event.data.title,
    startIso: event.data.start,
    endIso: event.data.end,
    summary: event.data.summary,
    location: 'Trinity Community Center, W691 County Rd S, Hartford, WI 53027',
    url: url.toString(),
    allDay: event.data.allDay,
  });
  return new Response(ics, { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
};
