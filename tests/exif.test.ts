import { afterAll, describe, expect, it } from 'vitest';
import { execFileSync as run, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, copyFileSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const REPO = new URL('..', import.meta.url).pathname;
let dir = '';

/** Build a minimal JPEG with a binary EXIF APP1 (Orientation + GPS-ish description). */
function makeExifJpeg(dest: string, width: number, height: number, orientation: number) {
  execFileSync('node', [
    '-e',
    `require('sharp')({create:{width:${width},height:${height},channels:3,background:'#345'}}).jpeg().toFile(process.argv[1])`,
    dest,
  ], { cwd: REPO });
  // TIFF (little-endian) IFD0 with ImageDescription + Orientation entries.
  const desc = 'GPS TEST FIXTURE\0';
  const entries = 2;
  const ifdOff = 8;
  const ifdSize = 2 + entries * 12 + 4;
  const descDataOff = ifdOff + ifdSize;
  const buf = Buffer.alloc(descDataOff + desc.length);
  buf.write('II', 0); buf.writeUInt16LE(42, 2); buf.writeUInt32LE(ifdOff, 4);
  buf.writeUInt16LE(entries, ifdOff);
  // ImageDescription (0x010E, ASCII, count=desc.length, offset)
  let e = ifdOff + 2;
  buf.writeUInt16LE(0x010e, e); buf.writeUInt16LE(2, e + 2);
  buf.writeUInt32LE(desc.length, e + 4); buf.writeUInt32LE(descDataOff, e + 8);
  // Orientation (0x0112, SHORT, count=1, value inline)
  e += 12;
  buf.writeUInt16LE(0x0112, e); buf.writeUInt16LE(3, e + 2);
  buf.writeUInt32LE(1, e + 4); buf.writeUInt16LE(orientation, e + 8); buf.writeUInt16LE(0, e + 10);
  buf.write(desc, descDataOff);
  // Splice APP1 into the JPEG right after SOI.
  const jpeg = readFileSync(dest);
  const app1 = Buffer.concat([
    Buffer.from([0xff, 0xe1]),
    Buffer.alloc(2),
    Buffer.from('Exif\0\0', 'binary'),
    buf,
  ]);
  app1.writeUInt16BE(app1.length - 2, 2);
  const out = Buffer.concat([jpeg.subarray(0, 2), app1, jpeg.subarray(2)]);
  writeFileSync(dest, out);
}

afterAll(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

describe('EXIF guard (strip-exif.mjs)', () => {
  it('fails --check on a fixture JPEG with EXIF, then passes after stripping', () => {
    dir = mkdtempSync(join(tmpdir(), 'exif-test-'));
    const img = join(dir, 'fixture.jpg');
    makeExifJpeg(img, 8, 8, 1);

    // 1. --check must FAIL while metadata is present.
    let failed = false;
    try {
      run('node', ['scripts/strip-exif.mjs', '--check', img], { cwd: REPO, stdio: 'pipe' });
    } catch {
      failed = true;
    }
    expect(failed).toBe(true);

    // 2. Stripping must remove the metadata.
    run('node', ['scripts/strip-exif.mjs', img], { cwd: REPO, stdio: 'pipe' });

    // 3. --check must now PASS on the same file.
    const out = run('node', ['scripts/strip-exif.mjs', '--check', img], { cwd: REPO, stdio: 'pipe' }).toString();
    expect(out).toContain('OK');
  });

  it('auto-orients an Orientation=6 (portrait) fixture: width < height and no metadata', async () => {
    dir = dir || mkdtempSync(join(tmpdir(), 'exif-test-'));
    const img = join(dir, 'portrait.jpg');
    makeExifJpeg(img, 60, 40, 6); // landscape pixels, tagged "rotate 90 CW"
    // sanity: sharp sees the orientation tag
    const sharp = (await import('sharp')).default;
    const before = await sharp(img).metadata();
    expect(before.width).toBe(60);
    expect(before.height).toBe(40);
    run('node', ['scripts/strip-exif.mjs', img], { cwd: REPO, stdio: 'pipe' });
    const after = await sharp(img).metadata();
    expect(after.exif).toBeUndefined();
    expect(after.width).toBeLessThan(after.height); // physically rotated to portrait
    expect(after.orientation).toBeUndefined();
  });

  it('leaves an already-clean file byte-identical (no re-encode on repeat runs)', async () => {
    dir = dir || mkdtempSync(join(tmpdir(), 'exif-test-'));
    const img = join(dir, 'clean.jpg');
    makeExifJpeg(img, 8, 8, 1);
    run('node', ['scripts/strip-exif.mjs', img], { cwd: REPO, stdio: 'pipe' }); // first strip
    const a = readFileSync(img);
    run('node', ['scripts/strip-exif.mjs', img], { cwd: REPO, stdio: 'pipe' }); // second run
    const b = readFileSync(img);
    expect(b.equals(a)).toBe(true);
  });

  it('rejects HEIC files outright', () => {
    dir = dir || mkdtempSync(join(tmpdir(), 'exif-test-'));
    const fake = join(dir, 'photo.heic');
    copyFileSync(new URL('../src/assets/photos/.gitkeep', import.meta.url).pathname, fake);
    let failed = false;
    try {
      run('node', ['scripts/strip-exif.mjs', '--check', fake], { cwd: REPO, stdio: 'pipe' });
    } catch (e: unknown) {
      failed = true;
      expect(String(e)).toContain('HEIC');
    }
    expect(failed).toBe(true);
  });
});

