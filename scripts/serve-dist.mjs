#!/usr/bin/env node
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import config from '../astro.config.mjs';
const dist = resolve(process.argv[2] ?? 'dist');
const port = Number(process.env.PORT ?? 4321);
const base = (config.base ?? '').replace(/\/$/, '');
const mime = new Map(Object.entries({ '.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.avif':'image/avif','.svg':'image/svg+xml','.woff2':'font/woff2','.xml':'application/xml','.ics':'text/calendar','.vcf':'text/vcard; charset=utf-8','.txt':'text/plain' }));
function localFile(pathname) {
  const target = resolve(dist, `.${pathname}`);
  if (target !== dist && !target.startsWith(dist + sep)) return null;
  try {
    const file = statSync(target).isDirectory() ? resolve(target, 'index.html') : target;
    return statSync(file).isFile() ? file : null;
  } catch { return null; }
}
createServer((req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url ?? '/', 'http://127.0.0.1').pathname);
    const inBase = !base || path === base || path.startsWith(`${base}/`);
    const file = inBase ? localFile(path.slice(base.length) || '/') : null;
    const body = file ?? localFile('/404.html');
    const contentType = body ? mime.get(extname(body)) : undefined;
    res.writeHead(file ? 200 : 404, { 'Content-Type': contentType ?? 'application/octet-stream' });
    if (!body || req.method === 'HEAD') res.end();
    else createReadStream(body).on('error', () => res.destroy()).pipe(res);
  } catch { res.writeHead(400).end(); }
}).listen(port, '127.0.0.1', () => console.log(`Serving build on port ${port}${base}/`));
