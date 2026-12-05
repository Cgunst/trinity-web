#!/usr/bin/env node
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import config from '../astro.config.mjs';
const folder = process.argv[2] ?? 'dist';
const manifest = process.argv[3] ?? '.pa11y.generated.json';
const base = (config.base ?? '').replace(/\/$/, '');
const urls = readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.html')).sort()
  .map((page) => `http://127.0.0.1:4321${base}/${page.replace(/(^|\/)index\.html$/, '$1')}`);
if (!urls.length) throw new Error('Cannot audit an empty artifact');
const defaults = JSON.parse(readFileSync(new URL('../.pa11yci.json', import.meta.url), 'utf8')).defaults;
if (process.env.CHROME_PATH) defaults.chromeLaunchConfig.executablePath = process.env.CHROME_PATH;
writeFileSync(manifest, JSON.stringify({ defaults, urls }));
console.log(`Generated pa11y config for ${urls.length} pages.`);
