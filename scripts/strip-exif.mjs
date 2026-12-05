#!/usr/bin/env node
/**
 * EXIF guard: phone photos carry GPS and device metadata. Any image under
 * src/assets/ or public/ must arrive with NO EXIF metadata.
 *
 * Behavior: images WITH EXIF are stripped in place (sharp re-encode, EXIF and
 * all other metadata dropped) and the script reports them. The script exits 1
 * (failing the build) if any image still carries EXIF after stripping.
 * Run automatically in the quality gate; safe to run locally before committing.
 *
 * Usage: node scripts/strip-exif.mjs [--check]
 *   --check  don't modify files; just fail if EXIF is present
 */
import { readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import sharp from 'sharp';

const IMG_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.tif', '.tiff']);
const DIRS = ['src/assets', 'public'];
const checkOnly = process.argv.includes('--check');

function* walk(dir) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const e of entries) {
    const p = join(dir, e);
    const s = statSync(p);
    if (s.isDirectory()) yield* walk(p);
    else if (IMG_EXT.has(extname(e).toLowerCase())) yield p;
  }
}

const withExif = [];
for (const file of [...DIRS.flatMap((d) => [...walk(d)])]) {
  try {
    const meta = await sharp(file).metadata();
    // Any EXIF block (incl. GPS) or other metadata segments counts.
    if (meta.exif || meta.iptc || meta.xmp || meta.tifftagPhotoshop) {
      withExif.push(file);
      if (checkOnly) continue;
      // Strip: re-encode without any metadata. withMetadata() is NOT called,
      // so sharp drops EXIF/IPTC/XMP/GPS entirely.
      const buf = await sharp(file).toBuffer();
      const before = statSync(file).size;
      const { writeFileSync } = await import('node:fs');
      writeFileSync(file, buf);
      console.log(`stripped EXIF: ${file} (${before} → ${buf.length} bytes)`);
      // Verify
      const recheck = await sharp(file).metadata();
      if (recheck.exif || recheck.iptc || recheck.xmp) {
        console.error(`FAIL: ${file} still has EXIF after stripping`);
        process.exitCode = 1;
      }
    }
  } catch (err) {
    console.error(`WARN: could not read ${file}: ${err.message}`);
  }
}

if (withExif.length && checkOnly) {
  console.error(`FAIL: ${withExif.length} image(s) contain EXIF metadata (GPS/device data):`);
  for (const f of withExif) console.error(`  - ${f}`);
  console.error('Run `node scripts/strip-exif.mjs` to strip them, then re-commit.');
  process.exit(1);
}
if (!process.exitCode) console.log(`strip-exif OK — ${checkOnly ? 'no' : 'no remaining'} EXIF metadata in src/assets or public.`);
