#!/usr/bin/env node
/** Read-only pre-commit check: inspect Git's staged blobs, never the worktree. */
import { execFileSync } from 'node:child_process';
import { assertClean, isPublishedPath, isRaster, requireRasterFormat } from './strip-exif.mjs';

const git = (...args) => execFileSync('git', ['--no-replace-objects', ...args], { maxBuffer: 128 * 1024 * 1024 });

try {
  // NUL-separated raw records pair each path with the exact staged object ID
  // and mode. Disabling rename detection gives one path per record, including
  // the destination when a non-image is renamed to an image extension.
  const staged = git('diff', '--cached', '--raw', '--no-abbrev', '-z', '--no-renames', '--no-ext-diff', '--diff-filter=AMTU', '--')
    .toString('utf8').split('\0');
  if (staged.pop() !== '' || staged.length % 2 !== 0) throw new Error('could not parse the staged Git diff');
  for (let i = 0; i < staged.length; i += 2) {
    const [, mode, oid] = /^:\d{6} (\d{6}) [a-f0-9]+ ([a-f0-9]+) [AMTU]$/.exec(staged[i]) ?? [];
    if (!mode) throw new Error('could not parse a staged Git record');
    const name = staged[i + 1];
    const raster = isRaster(name);
    const regular = mode === '100644' || mode === '100755';
    if (!raster && (regular || !isPublishedPath(name))) continue;
    try {
      if (!regular) throw new Error('must be a regular file');
      requireRasterFormat(name);
      await assertClean(name, git('cat-file', 'blob', oid));
    } catch (err) {
      console.error(`FAIL: staged ${JSON.stringify(name)} — ${err.message}`);
      process.exitCode = 1;
    }
  }
} catch (err) {
  console.error(`FAIL: could not inspect the Git index — ${err.message}`);
  process.exitCode = 1;
}
if (process.exitCode) console.error('Prepare a clean photo, review the exact changes, and stage it explicitly. This hook does not change the index or worktree.');
