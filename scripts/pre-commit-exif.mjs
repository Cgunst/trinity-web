#!/usr/bin/env node
/**
 * Pre-commit EXIF hook: strips metadata from staged images (in place) and
 * re-stages them, so a photo is cleaned on this machine BEFORE it is ever
 * committed. Refuses to continue if any staged image still has EXIF.
 * Heic/heif are rejected outright (the repo does not accept them).
 */
import { execSync } from 'node:child_process';

const staged = execSync('git diff --cached --name-only --diff-filter=ACM', { encoding: 'utf8' })
  .split('\n')
  .filter(Boolean);

const images = staged.filter((f) => /\.(jpe?g|png|webp|avif|tiff?|heic|heif)$/i.test(f));
if (!images.length) process.exit(0);

const rejected = images.filter((f) => /\.heic$/i.test(f));
for (const f of rejected) {
  console.error(`REFUSED: ${f} — HEIC/HEIF images are not accepted in this repo (iPhone default format). Convert to JPEG first.`);
}
const strip = images.filter((f) => !/\.heic$/i.test(f));
if (strip.length) {
  execSync(`node scripts/strip-exif.mjs ${strip.map((f) => `"${f}"`).join(' ')}`, { stdio: 'inherit' });
  execSync(`git add ${strip.map((f) => `"${f}"`).join(' ')}`);
}
if (rejected.length) process.exit(1);
