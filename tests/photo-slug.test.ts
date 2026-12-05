import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const IMPORT = fileURLToPath(new URL('../scripts/photos-import.mjs', import.meta.url));
let dir: string;
let inbox: string;
let dest: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'photo-intake-'));
  inbox = join(dir, 'inbox');
  dest = join(dir, 'output');
  mkdirSync(inbox);
  mkdirSync(dest);
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function importPhotos(...args: string[]) {
  // Both directories and cwd are isolated even if a path override regresses.
  return spawnSync(process.execPath, [IMPORT, ...args], {
    cwd: dir, encoding: 'utf8', env: { ...process.env, PHOTOS_INBOX: inbox, PHOTOS_DEST: dest },
  });
}

function image(background = { r: 51, g: 68, b: 85, alpha: 1 }) {
  return sharp({ create: { width: 60, height: 40, channels: 4, background } });
}

describe('photo intake', () => {
  it('keeps the original byte-identical and produces an upright, metadata-free sRGB JPEG', async () => {
    const file = join(inbox, 'camera.jpg');
    await image().jpeg().withMetadata({ orientation: 6 }).toFile(file);
    const original = readFileSync(file);
    expect((await sharp(original).metadata()).orientation).toBe(6);

    const run = importPhotos('camera.jpg', 'chapel');
    expect(run.status, run.stderr).toBe(0);
    expect(readdirSync(dest)).toEqual(['chapel.jpg']);
    const output = await sharp(join(dest, 'chapel.jpg')).metadata();
    expect(output).toMatchObject({ width: 40, height: 60, format: 'jpeg', space: 'srgb' });
    expect(output.exif ?? output.icc ?? output.orientation).toBeUndefined();
    expect(readFileSync(file)).toEqual(original);
  });

  it.each([{ alpha: 0.5, ext: 'png', format: 'png' }, { alpha: 1, ext: 'jpg', format: 'jpeg' }])(
    'uses $ext for PNG input with alpha $alpha', async ({ alpha, ext, format }) => {
      await image({ r: 51, g: 68, b: 85, alpha }).png().toFile(join(inbox, 'camera.png'));
      const run = importPhotos('camera.png', 'chapel');
      expect(run.status, run.stderr).toBe(0);
      expect(readdirSync(dest)).toEqual([`chapel.${ext}`]);
      const output = sharp(join(dest, `chapel.${ext}`));
      expect(await output.metadata()).toMatchObject({ format, hasAlpha: alpha < 1 });
      if (alpha < 1) expect((await output.stats()).channels[3].min).toBe(128);
    },
  );

  it('converts a single-page TIFF original to a verified JPEG', async () => {
    await image().tiff().toFile(join(inbox, 'camera.tiff'));
    const run = importPhotos('camera.tiff', 'chapel');
    expect(run.status, run.stderr).toBe(0);
    expect(readdirSync(dest)).toEqual(['chapel.jpg']);
    expect((await sharp(join(dest, 'chapel.jpg')).metadata()).format).toBe('jpeg');
  });

  it.each(['chapel.jpg', 'chapel.png', 'CHAPEL.WEBP'])('refuses a collision with %s without changing the existing photo', async (existing) => {
    await image().jpeg().toFile(join(inbox, 'camera.jpg'));
    const original = Buffer.from('existing image sentinel');
    writeFileSync(join(dest, existing), original);
    const run = importPhotos('camera.jpg', 'chapel');
    expect(run.status).toBe(1);
    expect(run.stderr).toMatch(/slug.*exists/i);
    expect(readdirSync(dest)).toEqual([existing]);
    expect(readFileSync(join(dest, existing))).toEqual(original);
  });

  it('rejects duplicate slugs within a batch without importing any photos', async () => {
    await image().jpeg().toFile(join(inbox, 'camera.jpg'));
    await image().png().toFile(join(inbox, 'camera.png'));
    const run = importPhotos('camera.jpg', 'chapel', 'camera.png', 'chapel');
    expect(run.status).toBe(1);
    expect(run.stderr).toMatch(/duplicate slug/i);
    expect(readdirSync(dest)).toEqual([]);
  });

  it.each([
    { args: ['camera.jpg'], error: /FILE SLUG/i },
    { args: ['camera.jpg', '../escape'], error: /invalid slug/i },
    { args: ['../escape.jpg', 'chapel'], error: /inbox filename/i },
    { args: ['unknown.jpg', 'chapel'], error: /unknown\.jpg.*ENOENT/i },
    { args: ['broken.jpg', 'chapel'], error: /broken\.jpg/i },
    { args: ['mislabeled.png', 'chapel'], error: /format/i },
    { args: ['phone.heif', 'chapel'], error: /HEIC\/HEIF/i },
    { args: ['linked.jpg', 'chapel'], error: /regular file/i },
  ])('fails closed on $args', async ({ args, error }) => {
    await image().jpeg().toFile(join(inbox, 'camera.jpg'));
    writeFileSync(join(inbox, 'broken.jpg'), 'not a photo');
    writeFileSync(join(inbox, 'phone.heif'), 'unsupported');
    writeFileSync(join(inbox, 'mislabeled.png'), readFileSync(join(inbox, 'camera.jpg')));
    symlinkSync('camera.jpg', join(inbox, 'linked.jpg'));
    const run = importPhotos(...args);
    expect(run.status).toBe(1);
    expect(run.stderr).toMatch(error);
    expect(readdirSync(dest)).toEqual([]);
  });
});
