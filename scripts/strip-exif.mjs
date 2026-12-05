#!/usr/bin/env node
/** Raster privacy guard. Default scope: src/assets/ and public/.
 * --check validates without writing. Without it, dirty images are sanitized
 * in their existing format; clean images are never re-encoded.
 */
import { closeSync, constants, fstatSync, lstatSync, mkdtempSync, openSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';

const formats = new Map([
  ['.jpg', 'jpeg'], ['.jpeg', 'jpeg'], ['.png', 'png'], ['.webp', 'webp'],
  ['.avif', 'heif'], ['.tif', 'tiff'], ['.tiff', 'tiff'],
]);
const rejected = new Set([
  '.heic', '.heif', '.hif', '.heics', '.heifs', '.avifs', '.gif', '.apng', '.bmp', '.dib', '.ico', '.cur',
  '.jxl', '.jp2', '.j2k', '.jpf', '.jpm', '.jpx', '.jxr', '.psd', '.xcf', '.dng', '.raw', '.cr2', '.cr3',
  '.nef', '.arw', '.raf', '.orf', '.rw2', '.ppm', '.pgm', '.pbm', '.pnm', '.pcx', '.tga', '.dds', '.exr',
]);
const extension = (name) => extname(name).toLowerCase();
export const isRaster = (name) => formats.has(extension(name)) || rejected.has(extension(name));
export const isPublishedPath = (name) => /^(?:src\/assets|public)(?:\/|$)/.test(name);

export function readRegularFile(name) {
  const fd = openSync(name, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile()) throw new Error('expected a regular file');
    return { bytes: readFileSync(fd), mode: stat.mode };
  } finally {
    closeSync(fd);
  }
}

// Sharp exposes EXIF, ICC, IPTC, XMP and TIFF Photoshop tags, but not JPEG
// comments or arbitrary application segments. Scan JPEG markers (including
// between progressive scans); allow the structural JFIF and Adobe markers.
function jpegHasMetadata(bytes) {
  let dirty = false;
  let scan = false;
  let offset = 2; // Sharp has already identified the SOI as JPEG.
  while (offset < bytes.length) {
    if (scan) offset = bytes.indexOf(0xff, offset);
    if (offset < 0 || bytes[offset++] !== 0xff) break;
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (scan && (marker === 0 || (marker >= 0xd0 && marker <= 0xd7))) continue;
    if (marker === 0xd9) return dirty || offset !== bytes.length;
    if (offset + 2 > bytes.length) break;
    const size = bytes.readUInt16BE(offset);
    if (size < 2 || offset + size > bytes.length) break;
    if (marker === 0xfe || (marker >= 0xe0 && marker <= 0xef)) {
      const payload = bytes.subarray(offset + 2, offset + size);
      const jfif = marker === 0xe0 && size === 16 && payload.subarray(0, 5).equals(Buffer.from('JFIF\0')) && payload[12] === 0 && payload[13] === 0;
      const adobe = marker === 0xee && size === 14 && payload.subarray(0, 5).equals(Buffer.from('Adobe'));
      if (!jfif && !adobe) dirty = true;
    }
    offset += size;
    scan = marker === 0xda;
  }
  throw new Error('incomplete or invalid JPEG marker stream');
}

function pngHasMetadata(bytes) {
  let dirty = false;
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const size = bytes.readUInt32BE(offset);
    const type = bytes.toString('ascii', offset + 4, offset + 8);
    offset += size + 12;
    if (offset > bytes.length) break;
    if (type === 'acTL') throw new Error('animated PNG is not accepted');
    if (['tEXt', 'zTXt', 'iTXt', 'tIME', 'eXIf', 'iCCP'].includes(type)) dirty = true;
    if (type === 'IEND') return dirty || offset !== bytes.length;
  }
  throw new Error('incomplete or invalid PNG chunk stream');
}

export function requireRasterFormat(name, { intake = false } = {}) {
  const ext = extension(name);
  if (['.heic', '.heif', '.hif', '.heics', '.heifs'].includes(ext)) {
    throw new Error('HEIC/HEIF is not accepted. Convert to JPEG first.');
  }
  if (!formats.has(ext)) throw new Error(`unsupported raster format ${ext || '(no extension)'}. Convert to JPEG or PNG first.`);
  const format = formats.get(ext);
  if (format === 'tiff' && !intake) throw new Error('TIFF originals must be converted through the inbox before publication');
  return format;
}

// Reject mislabeled files before invoking libvips' format auto-detection.
function hasSignature(bytes, format) {
  const text = (start, end) => bytes.toString('latin1', start, end);
  switch (format) {
    case 'jpeg': return text(0, 3) === '\xff\xd8\xff';
    case 'png': return text(0, 8) === '\x89PNG\r\n\x1a\n';
    case 'webp': return text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP';
    case 'heif': return text(4, 12) === 'ftypavif';
    case 'tiff': return ['II*\0', 'MM\0*'].includes(text(0, 4));
    default: return false;
  }
}

/** Inspect the same bytes for every caller. Metadata alone doesn't decode pixels. */
export async function inspectRaster(name, bytes, options) {
  const format = requireRasterFormat(name, options);
  if (!hasSignature(bytes, format)) throw new Error(`file signature does not match image format ${extension(name)}`);
  const image = sharp(bytes, { failOn: 'warning' });
  const meta = await image.metadata();
  if (meta.format !== format || (format === 'heif' && meta.compression !== 'av1')) {
    throw new Error(`image format does not match ${extension(name)} (detected ${meta.format})`);
  }
  if ((meta.pages ?? 1) !== 1) throw new Error('animated or multi-page images are not accepted');
  const containerMetadata = format === 'jpeg' ? jpegHasMetadata(bytes) : format === 'png' ? pngHasMetadata(bytes) : false;
  const { isOpaque } = await image.stats();
  const dirty = Boolean(containerMetadata || meta.exif || meta.orientation || meta.iptc || meta.xmp || meta.icc ||
    meta.tifftagPhotoshop || meta.comments?.length);
  return { meta, dirty, isOpaque };
}

export async function sanitizeRaster(bytes, name) {
  const image = sharp(bytes, { failOn: 'warning' }).autoOrient().toColourspace('srgb');
  switch (requireRasterFormat(name)) {
    case 'jpeg': return image.jpeg({ quality: 90, mozjpeg: true }).toBuffer();
    case 'png': return image.png().toBuffer();
    case 'webp': return image.webp({ lossless: true }).toBuffer();
    case 'heif': return image.avif({ lossless: true }).toBuffer();
  }
}

export async function assertClean(name, bytes) {
  const result = await inspectRaster(name, bytes);
  if (result.dirty) throw new Error('contains photo metadata; strip or re-import before staging');
  return result.meta;
}

function* walk(path, explicit = false) {
  const stat = lstatSync(path);
  if (stat.isSymbolicLink()) throw new Error(`${path} — symbolic links are not accepted`);
  if (stat.isDirectory()) {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      if (entry.isDirectory() || entry.isSymbolicLink() || isRaster(entry.name)) yield* walk(join(path, entry.name));
    }
  } else if (explicit || isRaster(path)) {
    yield path;
  }
}

async function main() {
  const argv = process.argv.slice(2);
  const checkOnly = argv[0] === '--check';
  if (checkOnly) argv.shift();
  if (argv[0] === '--') argv.shift();
  const scope = argv.length ? argv : ['src/assets', 'public'];
  for (const root of scope) {
    try {
      for (const name of walk(root, true)) {
        try {
          requireRasterFormat(name);
          const { bytes, mode } = readRegularFile(name);
          if (checkOnly) {
            await assertClean(name, bytes);
          } else if ((await inspectRaster(name, bytes)).dirty) {
            const clean = await sanitizeRaster(bytes, name);
            await assertClean(name, clean);
            const tmp = mkdtempSync(join(dirname(name), '.photo-strip-'));
            try {
              const output = join(tmp, 'clean');
              writeFileSync(output, clean, { mode: mode & 0o777 });
              renameSync(output, name);
            } finally {
              rmSync(tmp, { recursive: true, force: true });
            }
            console.log(`stripped and auto-oriented: ${name} (${bytes.length} → ${clean.length} bytes)`);
          }
        } catch (err) {
          process.exitCode = 1;
          console.error(`FAIL: ${name} — ${err.message}`);
        }
      }
    } catch (err) {
      process.exitCode = 1;
      console.error(`FAIL: ${err.message}`);
    }
  }
  if (!process.exitCode) console.log('strip-exif OK — no photo metadata in scope.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();
