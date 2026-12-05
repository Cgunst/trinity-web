#!/usr/bin/env node
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parse } from 'parse5';
import config from '../astro.config.mjs';

const args = process.argv.slice(2);
const distFlag = args.indexOf('--dist');
const dist = resolve(distFlag >= 0 ? args[distFlag + 1] ?? '' : 'dist');
const preview = args.includes('--preview');
const origin = new URL(config.site).origin;
const base = (config.base ?? '').replace(/\/$/, '');
const files = new Set(readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name).slice(dist.length + 1)));
const pages = [...files].filter((file) => file.endsWith('.html')).sort();
if (!pages.length || !files.has('index.html')) throw new Error('No built HTML homepage found');

function* walk(node) {
  yield node;
  for (const child of node.childNodes ?? []) yield* walk(child);
}
function text(node) {
  return [...walk(node)].filter((n) => n.nodeName === '#text').map((n) => n.value).join('');
}
const errors = [];
function checkUrl(raw, page, context) {
  if (!raw || raw.startsWith('#')) return;
  try {
    const url = new URL(raw, `${origin}${base}/${page.replace(/(^|\/)index\.html$/, '$1')}`);
    if (!['http:', 'https:'].includes(url.protocol) || url.origin !== origin) return;
    // Separate public GitHub Pages project linked by the Giving page.
    if (url.pathname === '/tcc-projects/') return;
    if (base && url.pathname !== base && !url.pathname.startsWith(`${base}/`)) throw new Error('wrong base path');
    const entry = decodeURIComponent(url.pathname.slice(base.length)).replace(/^\/+/, '').replace(/\/+$/, '');
    if (!files.has(entry) && !files.has(entry ? `${entry}/index.html` : 'index.html')) throw new Error('no matching file');
  } catch (error) {
    errors.push(`${page}: ${context} ${raw} (${error.message})`);
  }
}
for (const page of pages) {
  const html = readFileSync(join(dist, page), 'utf8');
  let tag = false;
  let note = false;
  for (const node of walk(parse(html))) {
    const attrs = Object.fromEntries((node.attrs ?? []).map(({ name, value }) => [name, value]));
    if (node.tagName === 'meta' && attrs.name === 'robots') {
      const directives = attrs.content?.toLowerCase().split(',').map((value) => value.trim()) ?? [];
      tag ||= directives.includes('noindex') && directives.includes('nofollow');
    }
    if (attrs.role === 'note' && attrs.class?.split(/\s+/).includes('preview-note') &&
        !Object.hasOwn(attrs, 'hidden') && attrs['aria-hidden'] !== 'true' &&
        text(node).includes('Preview — not yet the official Trinity website')) note = true;
    for (const attr of ['href', 'src', 'poster', 'action']) checkUrl(attrs[attr], page, attr);
    if (node.tagName === 'meta' && ['og:url', 'og:image'].includes(attrs.property)) checkUrl(attrs.content, page, attrs.property);
    for (const attr of ['srcset', 'imagesrcset']) {
      for (const match of (attrs[attr] ?? '').matchAll(/(?:^|,\s*)(data:\S+|[^\s,]+)(?:\s+[^,]*)?(?=,|$)/g)) {
        checkUrl(match[1], page, attr);
      }
    }
  }
  if (preview && (!tag || !note)) errors.push(`${page}: expected preview robots directives and preview notice`);
}
for (const file of [...files].filter((name) => /sitemap[^/]*\.xml$/.test(name))) {
  const xml = readFileSync(join(dist, file), 'utf8');
  for (const match of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) checkUrl(match[1].replaceAll('&amp;', '&'), file, 'sitemap loc');
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else console.log(`Checked ${pages.length} pages${preview ? ' including preview directives and notice' : ''}.`);
