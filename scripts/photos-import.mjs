#!/usr/bin/env node
/**
 * Import approved originals from PHOTOS_INBOX (outside the repo), without
 * changing them. Usage: npm run photos:import -- FILE SLUG [FILE SLUG ...]
 * With no arguments, import recognized inbox files using filename-based slugs.
 * PHOTOS_DEST overrides src/assets/photos for isolated fixtures.
 */
import { linkSync, lstatSync, mkdirSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { assertClean, inspectRaster, isRaster, readRegularFile, requireRasterFormat, sanitizeRaster } from './strip-exif.mjs';

const inbox = process.env.PHOTOS_INBOX;
const dest = process.env.PHOTOS_DEST || 'src/assets/photos';
const filenameSlug = (name) => basename(name, extname(name));

async function main(args) {
  if (!inbox) throw new Error('Set PHOTOS_INBOX to the approved private intake directory outside the repository');
  if (args.length % 2 !== 0) throw new Error('usage: photos:import -- FILE SLUG [FILE SLUG ...]');
  if (!lstatSync(inbox).isDirectory()) throw new Error(`${inbox} — inbox must be a directory, not a symbolic link`);
  const pairs = [];
  if (args.length) {
    for (let i = 0; i < args.length; i += 2) pairs.push([args[i], args[i + 1]]);
  } else {
    for (const file of readdirSync(inbox).filter(isRaster)) {
      pairs.push([file, filenameSlug(file).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')]);
    }
  }
  if (!pairs.length) {
    console.log(`Nothing to import — put approved photos in ${inbox} first.`);
    return;
  }

  const seen = new Set();
  for (const [file, slug] of pairs) {
    if (!file || /[/\\]/.test(file) || file === '.' || file === '..') {
      throw new Error(`invalid inbox filename ${JSON.stringify(file)}; provide a basename, not a path`);
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error(`invalid slug ${JSON.stringify(slug)}; use lowercase letters, digits and single hyphens`);
    }
    if (seen.has(slug)) throw new Error(`duplicate slug ${JSON.stringify(slug)} in import batch`);
    seen.add(slug);
  }

  if (!lstatSync(dest).isDirectory()) throw new Error(`${dest} — output must be a directory, not a symbolic link`);
  if (realpathSync(inbox) === realpathSync(dest)) throw new Error('inbox and output must be separate directories');
  const lock = join(dest, '.photo-import.lock');
  // Serialize cooperating imports, even when they would choose different
  // output extensions for the same slug. Never remove another import's lock.
  try {
    mkdirSync(lock, { mode: 0o700 });
  } catch (err) {
    if (err.code === 'EEXIST') throw new Error(`${lock} is already held; confirm no import is active before removing a stale lock`);
    throw err;
  }
  try {
    const assertNoCollisions = () => {
      for (const entry of readdirSync(dest)) {
        const slug = filenameSlug(entry).toLowerCase();
        if (isRaster(entry) && seen.has(slug)) throw new Error(`slug ${JSON.stringify(slug)} already exists: ${entry}`);
      }
    };
    assertNoCollisions();
    const ready = [];
    for (const [file, slug] of pairs) {
      try {
        const options = { intake: true };
        requireRasterFormat(file, options);
        const input = join(inbox, file);
        if (!lstatSync(input).isFile()) throw new Error('inbox entry must be a regular file, not a symbolic link');
        const { bytes } = readRegularFile(input);
        const { isOpaque } = await inspectRaster(file, bytes, options);
        const name = `${slug}.${isOpaque ? 'jpg' : 'png'}`;
        const clean = await sanitizeRaster(bytes, name);
        const { width, height } = await assertClean(name, clean);
        const temporary = join(lock, name);
        writeFileSync(temporary, clean, { flag: 'wx' });
        ready.push({ file, temporary, output: join(dest, name), width, height, size: clean.length });
      } catch (err) {
        throw new Error(`${JSON.stringify(file)} — ${err.message}`, { cause: err });
      }
    }
    // All inputs passed and no raw files were written. Atomic hard links
    // publish complete files and refuse to replace even a racing destination.
    assertNoCollisions();
    for (const { file, temporary, output, width, height, size } of ready) {
      linkSync(temporary, output);
      console.log(`imported: ${file} → ${output} (${width}×${height}, ${size} bytes, no photo metadata)`);
    }
  } finally {
    rmSync(lock, { recursive: true, force: true });
  }
  console.log('Originals remain untouched. Write checked alt text describing the actual photo before referencing its slug.');
}

try {
  await main(process.argv.slice(2));
} catch (err) {
  console.error(`FAIL: photos:import — ${err.message}`);
  process.exitCode = 1;
}
