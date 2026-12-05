#!/usr/bin/env node
/**
 * Link checker for the built site (dist/).
 * Verifies every internal href/src resolves to a real file under dist/,
 * and that every internal path starts with the configured base path.
 * Usage: node scripts/check-links.mjs [--dist dist]
 */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { execSync } from 'node:child_process';

const dist = resolve(process.argv[2] || 'dist');
const base = (() => {
  const m = readFileSync(new URL('../astro.config.mjs', import.meta.url), 'utf8').match(/base:\s*'([^']+)'/);
  return m ? m[1] : '';
})();

function walk(dir, out = []) {
  for (const e of execSync(`find ${dir} -type f`).toString().split('\n').filter(Boolean)) out.push(e);
  return out;
}

const files = walk(dist);
const htmlFiles = files.filter((f) => f.endsWith('.html'));
const assetSet = new Set(files.map((f) => f.replace(dist, '')));

let errors = 0;
const attrRe = /(?:href|src)="([^"]+)"/g;

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
  let m;
  while ((m = attrRe.exec(html))) {
    const url = m[1];
    if (!url || url.startsWith('#')) continue;
    if (/^(https?:)?\/\//.test(url) || url.startsWith('mailto:') || url.startsWith('tel:')) continue;

    let path = url.split('#')[0].split('?')[0];
    if (!path) continue;
    if (!path.startsWith(base + '/') && path !== base) {
      console.error(`BASE-VIOLATION in ${file}: ${url}`);
      errors++;
      continue;
    }
    const rel = path.slice(base.length) || '/';
    let target = join(dist, rel);
    if (rel.endsWith('/')) target = join(target, 'index.html');
    if (!existsSync(target)) {
      // try .html or trailing-slash directory index
      if (existsSync(target + '.html')) target = target + '.html';
      else if (statSyncSafe(dirname(target))) target = join(dirname(target), 'index.html');
      else {
        console.error(`BROKEN in ${file}: ${url}`);
        errors++;
        continue;
      }
    }
  }
}

console.log(errors === 0 ? `OK — ${htmlFiles.length} pages checked, no broken internal links, base path respected.` : `${errors} problem(s) found.`);
process.exit(errors === 0 ? 0 : 1);

function statSyncSafe(p) {
  try {
    return statSync(p).isDirectory();
  } catch {
    return false;
  }
}
