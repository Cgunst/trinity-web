import { shiftCivilDate } from './site';

function escapeText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|[\r\n]/g, '\\n');
}

const utf8 = new TextEncoder();

function fold(line: string): string {
  const lines: string[] = [];
  let chunk = '';
  let bytes = 0;
  // Iteration is by Unicode code point rather than UTF-16 code unit.
  for (const char of line) {
    const size = utf8.encode(char).length;
    if (bytes + size > 75) {
      lines.push(chunk);
      chunk = ' ';
      bytes = 1;
    }
    chunk += char;
    bytes += size;
  }
  return [...lines, chunk].join('\r\n');
}

const stamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '');
const dateStamp = (day: string) => day.replaceAll('-', '');

interface CalendarDates {
  startIso: string;
  endIso?: string;
  allDay?: boolean;
}
interface CalendarDetails extends CalendarDates {
  title: string;
  summary: string;
  location?: string;
}
export interface IcsEvent extends CalendarDetails {
  uid: string;
  url: string;
}

function values(event: CalendarDates): [start: string, end?: string] {
  if (event.allDay) {
    return [dateStamp(event.startIso), dateStamp(event.endIso ?? shiftCivilDate(event.startIso, 1))];
  }
  return [stamp(new Date(event.startIso)), event.endIso ? stamp(new Date(event.endIso)) : undefined];
}

export function buildCalendar(events: readonly IcsEvent[], now = new Date()): string {
  if (events.length === 0) throw new Error('A calendar must have at least one event');
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Trinity Hartford WI//trinity-web//EN', 'CALSCALE:GREGORIAN',
  ];
  for (const event of events) {
    const [start, end] = values(event);
    const dateType = event.allDay ? ';VALUE=DATE' : '';
    lines.push('BEGIN:VEVENT', `UID:${escapeText(event.uid)}`, `DTSTAMP:${stamp(now)}`, `DTSTART${dateType}:${start}`);
    if (end) lines.push(`DTEND${dateType}:${end}`);
    lines.push(`SUMMARY:${escapeText(event.title)}`);
    if (event.summary) lines.push(`DESCRIPTION:${escapeText(event.summary)}`);
    if (event.location) lines.push(`LOCATION:${escapeText(event.location)}`);
    lines.push(`URL:${event.url}`, 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function buildIcs(event: IcsEvent): string {
  return buildCalendar([event]);
}

export function googleCalendarLink(event: CalendarDetails): string | undefined {
  const [start, end] = values(event);
  // Google needs both bounds; don't invent a timed duration.
  if (!end) return undefined;
  const params = new URLSearchParams({
    action: 'TEMPLATE', text: event.title, dates: `${start}/${end}`, details: event.summary,
  });
  if (event.location) params.set('location', event.location);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
