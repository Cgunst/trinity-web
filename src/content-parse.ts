/** Standalone RFC 5545 parser/serializer used by src/content.config.ts (inlined there)
 *  and by link/build checks. Kept in sync manually. */

export function unfold(text: string): string[] {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((l) => l !== '')
    .reduce<string[]>((acc, line) => {
      if (line.startsWith(' ') || line.startsWith('\t')) {
        if (acc.length) acc[acc.length - 1] += line.slice(1);
      } else acc.push(line);
      return acc;
    }, []);
}

export interface IcsEvent {
  uid: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  description: string;
}

export function parseICS(text: string): IcsEvent[] {
  const lines = unfold(text);
  const events: IcsEvent[] = [];
  let cur: Partial<IcsEvent> | null = null;
  for (const line of lines) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).toUpperCase();
    const value = line.slice(idx + 1);
    if (key === 'BEGIN' && value === 'VEVENT') cur = {};
    else if (key === 'END' && value === 'VEVENT') {
      if (cur && cur.start && cur.title) {
        events.push({
          uid: cur.uid || '',
          title: cur.title,
          start: cur.start,
          end: cur.end || cur.start,
          allDay: cur.allDay || false,
          description: cur.description || '',
        });
      }
      cur = null;
    } else if (cur) {
      if (key.startsWith('UID')) cur.uid = value;
      else if (key.startsWith('SUMMARY')) cur.title = value.replace(/\\,/g, ',').replace(/\\n/g, ' ');
      else if (key.startsWith('DESCRIPTION')) cur.description = value.replace(/\\,/g, ',').replace(/\\n/g, ' ');
      else if (key.startsWith('DTSTART')) cur.start = value;
      else if (key.startsWith('DTEND')) cur.end = value;
    }
  }
  return events;
}
