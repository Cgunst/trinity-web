#!/usr/bin/env node
/**
 * Fact checker: fails the build if content presents invented facts as confirmed.
 * Rules:
 *  1. A sample event must not claim dateConfirmed: true (sample ⇒ unconfirmed).
 *  2. An event with an `entrance` must have `entranceConfirmed: true`.
 *  3. A room with a `capacity` must have `capacityConfirmed: true`.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { parseFragment } from 'parse5';

function parseFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!m) throw new Error('Missing Markdown front matter');
  const data = parse(m[1]);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Expected a YAML mapping');
  return data;
}

const errors = [];

const eventsDir = 'src/content/events';
for (const f of readdirSync(eventsDir)) {
  if (!f.endsWith('.md')) continue;
  const fm = parseFrontmatter(readFileSync(join(eventsDir, f), 'utf8'));
  if (fm.sample === true && fm.dateConfirmed !== false) {
    errors.push(`${f}: sample event must have dateConfirmed: false`);
  }
  if (fm.entrance && fm.entranceConfirmed !== true) {
    errors.push(`${f}: has entrance "${fm.entrance}" without entranceConfirmed: true`);
  }
}

const roomsDir = 'src/content/rooms';
const mapIds = new Set();
for (const f of readdirSync(roomsDir)) {
  if (!f.endsWith('.md')) continue;
  const fm = parseFrontmatter(readFileSync(join(roomsDir, f), 'utf8'));
  if (fm.capacity !== undefined && fm.capacityConfirmed !== true) {
    errors.push(`${f}: has capacity ${fm.capacity} without capacityConfirmed: true`);
  }
  if (typeof fm.nameConfirmed !== 'boolean') {
    errors.push(`${f}: missing nameConfirmed (true/false) — room names are draft until confirmed`);
  }
  if (typeof fm.roomNumber === 'string' && fm.roomNumber && !fm.roomNumber.startsWith('[[') && fm.nameConfirmed !== true) {
    errors.push(`${f}: has roomNumber "${fm.roomNumber}" but the room name is not confirmed`);
  }
  if (fm.mapId !== undefined) {
    if (typeof fm.mapId !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(fm.mapId) || fm.mapId.startsWith('room-')) {
      errors.push(`${f}: mapId must be a bare lowercase room slug without the room- prefix`);
    } else if (fm.mapId !== f.slice(0, -3)) errors.push(`${f}: mapId must match the room filename slug`);
    else if (mapIds.has(fm.mapId)) errors.push(`${f}: duplicate mapId ${fm.mapId}`);
    else mapIds.add(fm.mapId);
  }
}

// Floor plan intake: if a traced SVG exists, its room ids must match content rooms.
import { existsSync } from 'node:fs';
const svgPath = 'src/assets/floorplan.svg';
if (existsSync(svgPath)) {
  const svg = readFileSync(svgPath, 'utf8');
  if (/<\?|<!DOCTYPE|<!ENTITY|<!--/i.test(svg)) errors.push('floorplan.svg: omit processing instructions, declarations, comments and metadata');
  const svgNs = 'http://www.w3.org/2000/svg';
  const doc = parseFragment(svg, { onParseError: ({ code }) => errors.push(`floorplan.svg: ${code}`) });
  const roots = doc.childNodes.filter((child) => child.nodeName !== '#text' || child.value.trim());
  if (roots.length !== 1 || roots[0].nodeName !== 'svg') errors.push('floorplan.svg: expected a single SVG root');
  const tags = new Set(['svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan', 'title', 'desc']);
  const attrs = new Set('xmlns id viewBox width height x y x1 x2 y1 y2 cx cy r rx ry points d transform fill fill-rule fill-opacity stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-opacity opacity font-size font-weight text-anchor dominant-baseline'.split(' '));
  const ids = new Map();
  function inspect(node) {
    if (node.nodeName === '#text') return;
    if (node.namespaceURI !== svgNs || !tags.has(node.nodeName)) errors.push(`floorplan.svg: unsupported element ${node.nodeName}`);
    for (const attr of node.attrs ?? []) {
      if (!attrs.has(attr.name) || (attr.name !== 'xmlns' && attr.namespace) || /url\s*\(/i.test(attr.value)) {
        errors.push(`floorplan.svg: unsupported attribute ${attr.name}`);
      }
      if (attr.name === 'id') {
        if (ids.has(attr.value)) errors.push(`floorplan.svg: duplicate id ${attr.value}`);
        ids.set(attr.value, node.nodeName);
      }
    }
    for (const child of node.childNodes ?? []) inspect(child);
  }
  for (const node of roots) inspect(node);
  for (const mid of mapIds) {
    if (ids.get(`room-${mid}`) !== 'g') errors.push(`floorplan.svg: expected a group with id="room-${mid}"`);
  }
  for (const id of ids.keys()) {
    if (id.startsWith('room-') && !mapIds.has(id.slice(5))) {
      errors.push(`floorplan.svg: id "${id}" has no matching room in src/content/rooms`);
    }
  }
}

if (errors.length) {
  console.error('check-facts FAILED:');
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}
console.log('check-facts OK — checked declared confirmation and floor-plan constraints. Editorial approval remains manual.');
