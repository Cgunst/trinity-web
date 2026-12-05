import site from '../data/site.json';

export const SITE = site;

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

export function formatDate(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(`${iso.slice(0, 10)}T12:00:00`) : iso;
  return d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Chicago' });
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' });
}

export const CATEGORY_LABELS: Record<string, string> = {
  worship: 'Worship',
  'bible-study': 'Bible Study',
  community: 'Community',
  market: 'Farmers Market',
  groups: 'Groups',
};
