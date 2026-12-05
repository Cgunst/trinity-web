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

const IMG_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.tif', '.tiff', '.heic', '.heif']);
// HEIC/HEIF are rejected outright: iPhone default format, unsupported for publishing.
const REJECT_EXT = new Set(['.heic', '.heif']);
const DIRS = ['src/assets', 'public'];
const checkOnly = process.argv.includes('--check');
// Explicit file arguments (used by the pre-commit hook) narrow the scan.
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const scope = args.length ? args : DIRS;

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
const rejected = [];
const residual = [];
for (const file of [...scope.flatMap((d) => (statSync(d).isDirectory() ? [...walk(d)] : [d]))]) {
  const ext = extname(file).toLowerCase();
  if (REJECT_EXT.has(ext)) {
    rejected.push(file);
    console.error(`FAIL: ${file} — HEIC/HEIF images are not accepted in this repo (iPhone default format). Convert to JPEG first.`);
    continue;
  }
  try {
    const meta = await sharp(file).metadata();
    // Any EXIF block (incl. GPS) or other metadata segments counts.
    if (meta.exif || meta.iptc || meta.xmp || meta.tifftagPhotoshop) {
      withExif.push(file);
      if (checkOnly) continue;
      // Strip + orient: .rotate() physically applies the EXIF Orientation tag
      // to the pixels (so portrait photos stay portrait after the tag is gone),
      // then we re-encode with NO metadata (withMetadata() is never called, so
      // EXIF/IPTC/XMP/GPS are all dropped). Re-encoded to sRGB so Display P3
      // phone photos keep their color; JPEG at quality 90 + mozjpeg; PNG/WebP
      // inputs re-encode lossless.
      const img = sharp(file).rotate();
      if (meta.space && meta.space !== 'srgb') img.toColorspace('srgb');
      const ext = extname(file).toLowerCase();
      let buf;
      if (ext === '.jpg' || ext === '.jpeg') buf = await img.jpeg({ quality: 90, mozjpeg: true }).toBuffer();
      else if (ext === '.png') buf = await img.png().toBuffer();
      else if (ext === '.webp') buf = await img.webp({ lossless: true }).toBuffer();
      else if (ext === '.avif') buf = await img.avif({ lossless: true }).toBuffer();
      else buf = await img.toBuffer();
      const before = statSync(file).size;
      const { writeFileSync } = await import('node:fs');
      writeFileSync(file, buf);
      console.log(`stripped EXIF (+oriented): ${file} (${before} → ${buf.length} bytes)`);
      // Verify
      const recheck = await sharp(file).metadata();
      if (recheck.exif || recheck.iptc || recheck.xmp) {
        residual.push(file);
      }
    }
    // No metadata → leave the file untouched, so repeated runs never
    // re-encode (and never degrade) an already-clean photo.
  } catch (err) {
    console.error(`WARN: could not read ${file}: ${err.message}`);
  }
}

if (checkOnly ? (withExif.length || rejected.length) > 0 : residual.length || rejected.length) {
  console.error(`FAIL: ${checkOnly ? withExif.length : residual.length} image(s) contain EXIF metadata (GPS/device data), ${rejected.length} rejected HEIC/HEIF:`);
  for (const f of [...(checkOnly ? withExif : residual), ...rejected]) console.error(`  - ${f}`);
  console.error('Run `npm run exif:strip` to strip them (or convert HEIC to JPEG), then re-commit.');
  process.exit(1);
}
if (!process.exitCode) console.log(`strip-exif OK — ${checkOnly ? 'no' : 'no remaining'} EXIF metadata in scope.`);
