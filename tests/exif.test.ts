import { afterAll, describe, expect, it } from 'vitest';
import { execFileSync, execFileSync as run } from 'node:child_process';
import { mkdtempSync, rmSync, copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const REPO = new URL('..', import.meta.url).pathname;
let dir = '';

function fixtureWithExif(dest: string) {
  // Build a JPEG with an EXIF GPS-ish description using the repo's sharp.
  execFileSync('node', [
    '-e',
    `require('sharp')({create:{width:8,height:8,channels:3,background:'#345'}})
       .jpeg()
       .withExif({IFD0:{ImageDescription:'GPS TEST FIXTURE'}})
       .toFile(${JSON.stringify(dest)})`,
  ], { cwd: REPO });
}

afterAll(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

describe('EXIF guard (strip-exif.mjs)', () => {
  it('fails --check on a fixture JPEG with EXIF, then passes after stripping', () => {
    dir = mkdtempSync(join(tmpdir(), 'exif-test-'));
    const img = join(dir, 'fixture.jpg');
    fixtureWithExif(img);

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
