import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { execFileSync as run, execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, readFileSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const REPO = fileURLToPath(new URL('..', import.meta.url));
const GUARD = join(REPO, 'scripts/strip-exif.mjs');
const HOOK = join(REPO, 'scripts/pre-commit-exif.mjs');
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

beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'exif-test-')); });
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('EXIF guard (strip-exif.mjs)', () => {
  it('fails --check on a fixture JPEG with EXIF, then passes after stripping', () => {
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
    const img = join(dir, 'portrait.jpg');
    makeExifJpeg(img, 60, 40, 6); // landscape pixels, tagged "rotate 90 CW"
    // sanity: sharp sees the orientation tag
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
    const img = join(dir, 'clean.jpg');
    makeExifJpeg(img, 8, 8, 1);
    run('node', ['scripts/strip-exif.mjs', img], { cwd: REPO, stdio: 'pipe' }); // first strip
    const a = readFileSync(img);
    run('node', ['scripts/strip-exif.mjs', img], { cwd: REPO, stdio: 'pipe' }); // second run
    const b = readFileSync(img);
    expect(b.equals(a)).toBe(true);
  });

  it('rejects HEIC files outright', () => {
    const fake = join(dir, 'photo.heic');
    writeFileSync(fake, 'synthetic unsupported photo');
    let failed = false;
    try {
      run('node', ['scripts/strip-exif.mjs', '--check', fake], { cwd: REPO, stdio: 'pipe' });
    } catch (e: unknown) {
      failed = true;
      expect(String(e)).toContain('HEIC');
    }
    expect(failed).toBe(true);
  });

  it.each(['--check', '--strip'])('fails closed on undecodable photos under public/ (%s)', (mode) => {
    mkdirSync(join(dir, 'src/assets'), { recursive: true });
    mkdirSync(join(dir, 'public'));
    writeFileSync(join(dir, 'public', 'broken.jpg'), 'not a JPEG');
    const result = spawnSync(process.execPath, [GUARD, ...(mode === '--check' ? [mode] : [])], { cwd: dir, encoding: 'utf8' });
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/public\/broken\.jpg/);
  });

  it('rejects a JPEG that exposes metadata but cannot fully decode', async () => {
    const img = join(dir, 'truncated.jpg');
    makeExifJpeg(img, 60, 40, 1);
    const original = readFileSync(img);
    const truncated = original.subarray(0, original.length - 8);
    expect((await sharp(truncated).metadata()).format).toBe('jpeg');
    writeFileSync(img, truncated);
    const result = spawnSync(process.execPath, [GUARD, img], { cwd: dir, encoding: 'utf8' });
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/truncated\.jpg/);
    expect(readFileSync(img)).toEqual(truncated);
  });

  it.each(['.heif', '.gif', '.bmp'])('rejects unsupported raster files in public/ (%s)', (ext) => {
    mkdirSync(join(dir, 'src/assets'), { recursive: true });
    mkdirSync(join(dir, 'public'));
    writeFileSync(join(dir, `public/photo${ext}`), 'synthetic unsupported photo');
    const result = spawnSync(process.execPath, [GUARD, '--check'], { cwd: dir, encoding: 'utf8' });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(`public/photo${ext}`);
  });

  it('refuses a mislabeled SVG before passing it to a raster decoder', () => {
    const image = join(dir, 'mislabeled.jpg');
    writeFileSync(image, '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>');
    const result = spawnSync(process.execPath, [GUARD, '--check', image], { cwd: dir, encoding: 'utf8' });
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/file signature does not match/i);
  });

  it('requires TIFF originals to be converted through the inbox rather than published directly', async () => {
    const image = join(dir, 'photo.tiff');
    await sharp({ create: { width: 10, height: 10, channels: 3, background: '#345' } }).tiff().toFile(image);
    const result = spawnSync(process.execPath, [GUARD, '--check', image], { cwd: dir, encoding: 'utf8' });
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/TIFF.*inbox/i);
  });

  it('rejects a symlink instead of inspecting its working-tree target', () => {
    const link = join(dir, 'link.jpg');
    makeExifJpeg(join(dir, 'target.jpg'), 8, 8, 1);
    symlinkSync('target.jpg', link);
    const result = spawnSync(process.execPath, [GUARD, '--check', link], { cwd: dir, encoding: 'utf8' });
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/link\.jpg.*symbolic link/i);
  });

  it('strips JPEG comments and ICC metadata using the same policy as --check', async () => {
    const img = join(dir, 'commented.jpg');
    const raw = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#345' } })
      .jpeg().toBuffer();
    const comment = Buffer.from('private test comment');
    writeFileSync(img, Buffer.concat([raw.subarray(0, 2), Buffer.from([255, 254, 0, comment.length + 2]), comment, raw.subarray(2)]));
    const check = () => spawnSync(process.execPath, [GUARD, '--check', img], { cwd: dir, encoding: 'utf8' });
    expect(check().status).toBe(1);
    run(process.execPath, [GUARD, img], { cwd: dir, stdio: 'pipe' });
    expect(readFileSync(img).includes(comment)).toBe(false);
    expect(check().status).toBe(0);

    await sharp(raw).jpeg().withIccProfile('p3').toFile(img);
    expect((await sharp(img).metadata()).icc).toBeDefined();
    expect(check().status).toBe(1);
    run(process.execPath, [GUARD, img], { cwd: dir, stdio: 'pipe' });
    expect((await sharp(img).metadata()).icc).toBeUndefined();
    expect(check().status).toBe(0);
  });
});

describe('staged raster guard', () => {
  function repo() {
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));
    const git = (args: string[], input?: Buffer) => run('git', args, { cwd: dir, env, input, stdio: 'pipe' });
    git(['init', '--quiet', '--template=']);
    const stage = (path: string, bytes: Buffer, mode = '100644') => {
      const hash = git(['hash-object', '-w', '--stdin'], bytes).toString().trim();
      git(['update-index', '--add', '--cacheinfo', `${mode},${hash},${path}`]);
      return hash;
    };
    const index = () => readFileSync(join(dir, '.git', 'index'));
    const hook = () => spawnSync(process.execPath, [HOOK], { cwd: dir, env, encoding: 'utf8' });
    return { git, stage, index, hook };
  }

  async function fixturePair() {
    const scratch = join(dir, 'source.jpg');
    makeExifJpeg(scratch, 8, 8, 6);
    const clean = await sharp(scratch).autoOrient().jpeg().toBuffer();
    return { clean, dirty: readFileSync(scratch) };
  }

  it('rejects metadata in a staged blob even if the working copy is clean', async () => {
    const { stage, index, hook } = repo();
    const { clean, dirty } = await fixturePair();
    mkdirSync(join(dir, 'public'));
    const name = 'public/staged "photo"\nline.jpg';
    stage(name, dirty);
    writeFileSync(join(dir, name), clean);
    const before = index();
    const result = hook();
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/staged.*metadata/i);
    expect(index()).toEqual(before);
    expect(readFileSync(join(dir, name))).toEqual(clean);
  });

  it('accepts clean staged bytes without touching a dirty or missing working copy', async () => {
    const { stage, index, hook } = repo();
    const { clean, dirty } = await fixturePair();
    const name = 'file with spaces.jpg';
    stage(name, clean);
    stage('missing.jpeg', clean);
    stage('notes.txt', Buffer.from('staged notes'));
    writeFileSync(join(dir, name), dirty);
    writeFileSync(join(dir, 'notes.txt'), 'unstaged notes');
    const before = index();
    const result = hook();
    expect(result.status, result.stderr).toBe(0);
    expect(index()).toEqual(before);
    expect(readFileSync(join(dir, name))).toEqual(dirty);
    expect(readFileSync(join(dir, 'notes.txt'), 'utf8')).toBe('unstaged notes');
  });

  it('ignores Git replacement refs when reading staged object IDs', async () => {
    const { git, stage, hook } = repo();
    const { clean, dirty } = await fixturePair();
    const original = stage('original.jpg', dirty);
    const replacement = git(['hash-object', '-w', '--stdin'], clean).toString().trim();
    git(['replace', original, replacement]);
    const result = hook();
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/original\.jpg.*metadata/);
  });

  it.each(['broken.jpg', 'phone.HEIF', 'public/misplaced.gif'])('refuses an uninspectable staged blob %s', (name) => {
    const { stage, hook } = repo();
    stage(name, Buffer.from('not publishable'));
    const result = hook();
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/FAIL: staged/);
    expect(result.stderr).toContain(name);
  });

  it('rejects a staged symlink under public/', () => {
    const { stage, hook } = repo();
    stage('public/linked', Buffer.from('elsewhere'), '120000');
    const result = hook();
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/public\/linked.*regular file/i);
  });
});

