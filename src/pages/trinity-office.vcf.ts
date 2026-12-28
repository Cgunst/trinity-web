import type { APIRoute } from 'astro';
import { escapeText, fold } from '../lib/content-lines';
import { SITE } from '../lib/site';

// One shared office. Neither an address nor a pastor's personal contact belongs here.
export const GET: APIRoute = () => {
  const lines = [
    'BEGIN:VCARD', 'VERSION:3.0', 'FN:Trinity Office', 'N:Trinity Office;;;;',
    `ORG:${escapeText(SITE.church.name)}`,
    `TEL;TYPE=WORK,VOICE:${escapeText(SITE.phoneHref)}`,
    `EMAIL;TYPE=INTERNET,WORK:${escapeText(SITE.email)}`,
    'END:VCARD',
  ];
  return new Response(lines.map(fold).join('\r\n') + '\r\n', {
    headers: { 'Content-Type': 'text/vcard; charset=utf-8' },
  });
};
