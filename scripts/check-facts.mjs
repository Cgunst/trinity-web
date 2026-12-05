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

function parseFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const out = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^(\w[\w-]*):\s*(.*)$/);
    if (!kv) continue;
    let [, k, v] = kv;
    v = v.trim().replace(/^["']|["']$/g, '');
    if (v === 'true') out[k] = true;
    else if (v === 'false') out[k] = false;
    else out[k] = v;
  }
  return out;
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
for (const f of readdirSync(roomsDir)) {
  if (!f.endsWith('.md')) continue;
  const fm = parseFrontmatter(readFileSync(join(roomsDir, f), 'utf8'));
  if (fm.capacity !== undefined && fm.capacityConfirmed !== true) {
    errors.push(`${f}: has capacity ${fm.capacity} without capacityConfirmed: true`);
  }
  if (!('nameConfirmed' in fm)) {
    errors.push(`${f}: missing nameConfirmed (true/false) — room names are draft until confirmed`);
  }
  if (fm.roomNumber && fm.roomNumber.startsWith('[[') === false && fm.nameConfirmed !== true && !String(fm.name).includes('TODO')) {
    // roomNumber present as a real number is only allowed with a confirmed name
    // or a TODO-carrying name; otherwise it's an unverified claim.
    errors.push(`${f}: has roomNumber "${fm.roomNumber}" but the room name is not confirmed`);
  }
}

// Floor plan intake: if a traced SVG exists, its room ids must match content rooms.
import { existsSync } from 'node:fs';
const svgPath = 'src/assets/floorplan.svg';
if (existsSync(svgPath)) {
  const svg = readFileSync(svgPath, 'utf8');
  const ids = new Set([...svg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const mapIds = new Set();
  for (const f of readdirSync(roomsDir)) {
    if (!f.endsWith('.md')) continue;
    const fm = parseFrontmatter(readFileSync(join(roomsDir, f), 'utf8'));
    if (fm.mapId) mapIds.add(fm.mapId);
  }
  for (const mid of mapIds) {
    if (!ids.has(`room-${mid}`)) errors.push(`floorplan.svg: missing block for room mapId "${mid}" (expected id="room-${mid}")`);
  }
  for (const id of ids) {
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
console.log('check-facts OK — no invented facts presented as confirmed.');
