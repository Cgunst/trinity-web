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
}

if (errors.length) {
  console.error('check-facts FAILED:');
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}
console.log('check-facts OK — no invented facts presented as confirmed.');
