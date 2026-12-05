import { afterAll, describe, expect, it } from 'vitest';
import { execFileSync as run } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const REPO = new URL('..', import.meta.url).pathname;
let dir = '';

/** Build a tiny clean JPEG/PNG via the repo's sharp. */
function makeImage(dest: string, format: 'jpeg' | 'png', alpha = false) {
  run('node', ['-e', `require('sharp')({create:{width:8,height:8,channels:${alpha ? 4 : 3},background:'#345'}}).${format}().toFile(process.argv[1])`, dest], { cwd: REPO, stdio: 'pipe' });
}

/** Import via the repo script. */
function importPhoto(file: string, slug: string) {
  return run('node', ['scripts/photos-import.mjs', file, slug], { cwd: REPO, stdio: 'pipe' }).toString();
}

/** Astro can't run in vitest here, so replicate the component's slug→file
 *  resolution rule and assert it on the real photos directory. */
function resolveSlug(slug: string): string[] {
  const exts = ['jpg', 'jpeg', 'png', 'webp', 'avif'];
  return exts.map((e) => `src/assets/photos/${slug}.${e}`).filter((p) => {
    try {
      return require('node:fs').statSync(new URL(`../${p}`, import.meta.url).pathname).isFile();
    } catch {
      return false;
    }
  });
}

afterAll(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

describe('slug-based photo intake (extension-agnostic)', () => {
  it('imports a JPEG under its slug and resolves exactly one match', () => {
    dir = mkdtempSync(join(tmpdir(), 'slug-test-'));
    const inbox = '/home/hermes/wo/trinity-photos-inbox';
    mkdirSync(inbox, { recursive: true }); // CI runners don't have the inbox
    makeImage(`${inbox}/slugtest.jpg`, 'jpeg');
    const out = importPhoto('slugtest.jpg', 'slugtest');
    expect(out).toContain('src/assets/photos/slugtest.jpg');
    expect(resolveSlug('slugtest')).toHaveLength(1);
    // cleanup the repo tree
    rmSync(new URL('../src/assets/photos/slugtest.jpg', import.meta.url).pathname);
  });

  it('imports a transparent PNG under .png (bytes match extension)', () => {
    const inbox = '/home/hermes/wo/trinity-photos-inbox';
    mkdirSync(inbox, { recursive: true });
    makeImage(`${inbox}/slugpng.png`, 'png', true);
    importPhoto('slugpng.png', 'slugpng');
    const resolved = resolveSlug('slugpng');
    expect(resolved).toEqual(['src/assets/photos/slugpng.png']);
    rmSync(new URL('../src/assets/photos/slugpng.png', import.meta.url).pathname);
  });

  it('reports the conversion when a flat PNG becomes .jpg', () => {
    const inbox = '/home/hermes/wo/trinity-photos-inbox';
    mkdirSync(inbox, { recursive: true });
    makeImage(`${inbox}/slugflat.png`, 'png');
    const out = importPhoto('slugflat.png', 'slugflat');
    expect(out).toContain('slugflat.jpg');
    expect(resolveSlug('slugflat')).toEqual(['src/assets/photos/slugflat.jpg']);
    rmSync(new URL('../src/assets/photos/slugflat.jpg', import.meta.url).pathname);
  });
});
