import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
let root: string;
beforeEach(() => { root = mkdtempSync(join(tmpdir(), 'trinity-gates-')); });
afterEach(() => rmSync(root, { recursive: true, force: true }));
const run = (...args: string[]) => execFileSync(process.execPath, ['scripts/check-links.mjs', '--dist', root, ...args], { stdio: 'pipe' });
const page = (body = '') => writeFileSync(join(root, 'index.html'), `<!doctype html><html lang="en"><head><title>Fixture</title></head><body>${body}</body></html>`);
it('rejects an empty build', () => expect(() => run()).toThrow());
it('rejects missing root files and images from srcset', () => {
  page(`<a href='/trinity-web/missing.pdf'>Missing</a>`);
  expect(() => run()).toThrow();
  page(`<img srcset="/trinity-web/existing.png 1x, /trinity-web/not-there.png 2x" src="/trinity-web/existing.png" alt="Fixture">`);
  writeFileSync(join(root, 'existing.png'), 'fixture');
  expect(() => run()).toThrow();
});
it('rejects broken same-origin absolute URLs, but accepts directory indexes', () => {
  mkdirSync(join(root, 'visit'));
  writeFileSync(join(root, 'visit', 'index.html'), '<title>Visit</title>');
  page('<a href="https://cgunst.github.io/trinity-web/visit/">Visit</a>');
  expect(() => run()).not.toThrow();
  page('<a href="https://cgunst.github.io/visit/">Visit</a>');
  expect(() => run()).toThrow();
});
it('requires the preview tag and an actual visible notice when asked', () => {
  page('Preview — not yet the official Trinity website');
  expect(() => run('--preview')).toThrow();
  writeFileSync(join(root, 'index.html'), '<meta name="robots" content="noindex, nofollow"><div class="preview-note" role="note">Preview — not yet the official Trinity website.</div>');
  expect(() => run('--preview')).not.toThrow();
});
