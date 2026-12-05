#!/usr/bin/env node
/**
 * Photo intake: the one path photos take from your machine into the repo.
 *
 * Inbox: /home/hermes/wo/trinity-photos-inbox/ (OUTSIDE the repo — originals
 * stay there and are never committed).
 *
 * Usage:
 *   npm run photos:import                          # import everything in the
 *                                                  # inbox, slug = file base name
 *   npm run photos:import -- chapel.jpg chapel     # file → slug, repeatable:
 *   npm run photos:import -- a.jpg great-room b.png kitchen
 *
 * What it does per file:
 *   1. rejects HEIC/HEIF with a convert message (or converts via sharp if
 *      libheif is available),
 *   2. strips EXIF/GPS/device metadata and auto-orients (via strip-exif's
 *      strip routine),
 *   3. renames to the given slug (slug.jpg) and writes it into
 *      src/assets/photos/,
 *   4. reports exactly what it did.
 * The original in the inbox is never modified and never committed.
 * Next step (always): write the alt text on the page that shows the photo
 * (MAINTAINING.md → "Add a photo") — the build fails without it.
 */
import { readdirSync, readFileSync, statSync, writeFileSync, copyFileSync } from 'node:fs';
import { join, extname, basename } from 'node:path';
import sharp from 'sharp';

// Inbox location: the default is Cody's CT 103 machine. Override with
// PHOTOS_INBOX=<dir> (tests and CI use a temp dir; the inbox is OUTSIDE the
// repo and its originals are never committed).
const INBOX = process.env.PHOTOS_INBOX || '/home/hermes/wo/trinity-photos-inbox';
const DEST = 'src/assets/photos';
const REJECT_EXT = new Set(['.heic', '.heif']);
const IMG_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.tif', '.tiff']);

const argv = process.argv.slice(2);
const pairs = [];
if (argv.length === 0) {
  for (const f of readdirSync(INBOX)) {
    if (IMG_EXT.has(extname(f).toLowerCase()) || REJECT_EXT.has(extname(f).toLowerCase())) {
      pairs.push([f, basename(f, extname(f)).toLowerCase().replace(/[^a-z0-9-]+/g, '-')]);
    }
  }
} else {
  for (let i = 0; i + 1 < argv.length; i += 2) pairs.push([argv[i], argv[i + 1]]);
}
if (!pairs.length) {
  console.log(`Nothing to import — put photos in ${INBOX}/ first.`);
  process.exit(0);
}

const report = [];
for (const [file, slug] of pairs) {
  const src = join(INBOX, file);
  const ext = extname(file).toLowerCase();
  if (!statSync(src, { throwIfNoEntry: false })) {
    report.push(`SKIP (not found): ${file}`);
    continue;
  }
  if (REJECT_EXT.has(ext)) {
    report.push(`REJECTED (HEIC/HEIF): ${file} — convert to JPEG first (iPhone: Settings → Camera → Formats → Most Compatible), or re-run after installing libheif so sharp can convert it.`);
    continue;
  }
  if (!IMG_EXT.has(ext)) {
    report.push(`SKIP (not an image): ${file}`);
    continue;
  }
  // Strip metadata + auto-orient (same rules as strip-exif.mjs).
  // Output policy: photos are JPEG q90 (mozjpeg). A PNG keeps its .png name
  // ONLY when it actually has transparency (a logo/diagram, not a photo);
  // everything else becomes JPEG so the file extension always matches the
  // bytes and the site's photo=<slug>.jpg convention stays simple.
  const meta = await sharp(src).metadata();
  const img = sharp(src).rotate();
  if (meta.space && meta.space !== 'srgb') img.toColorspace('srgb');
  let buf;
  let outExt;
  if (ext === '.png' && meta.hasAlpha) {
    buf = await img.png().toBuffer();
    outExt = '.png';
  } else {
    buf = await img.jpeg({ quality: 90, mozjpeg: true }).toBuffer();
    outExt = '.jpg';
  }
  const check = await sharp(buf).metadata();
  if (check.exif || check.iptc || check.xmp) {
    report.push(`ERROR: ${file} still has metadata after stripping — not imported.`);
    continue;
  }
  const dest = join(DEST, `${slug}${outExt}`);
  writeFileSync(dest, buf);
  report.push(`imported: ${file} → ${dest} (${check.width}×${check.height}, ${buf.length} bytes, no metadata)`);
  if (ext !== outExt) report.push(`  note: ${ext} was saved as ${outExt} — pages reference the slug "${slug}", no page change needed`);
}
console.log('\n=== photos:import report ===');
for (const line of report) console.log(line);
console.log('\nOriginals remain untouched in the inbox and are never committed.');
console.log('NEXT STEP: write the alt text on the page that shows each photo — the build fails without it.');
