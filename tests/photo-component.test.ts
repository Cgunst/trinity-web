import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const REPO = fileURLToPath(new URL('..', import.meta.url));
let root: string;
let photos: string;
const description = 'White clapboard church with two steps leading to the front doors';

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'photo-component-'));
  photos = join(root, 'src/assets/photos');
  mkdirSync(photos, { recursive: true });
  mkdirSync(join(root, 'src/pages'));
  symlinkSync(join(REPO, 'node_modules'), join(root, 'node_modules'), 'dir');
  copyFileSync(join(REPO, 'src/components/PhotoPlaceholder.astro'), join(root, 'src/PhotoPlaceholder.astro'));
  copyFileSync(join(REPO, 'src/components/Icon.astro'), join(root, 'src/Icon.astro'));
  writeFileSync(join(root, 'package.json'), '{"name":"photo-fixture","type":"module"}');
  // Vite dependencies and Astro image cache stay outside the original checkout.
  writeFileSync(join(root, 'astro.config.mjs'), 'export default { cacheDir: "./cache/astro", vite: { cacheDir: "./cache/vite" } };');
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

function render(props: Record<string, string>) {
  writeFileSync(join(root, 'src/pages/index.astro'), `---\nimport Photo from '../PhotoPlaceholder.astro';\n---\n<Photo caption="Approved chapel photo" photo="chapel" {...${JSON.stringify(props)}} />\n`);
  return spawnSync(process.execPath, [join(REPO, 'node_modules/astro/astro.js'), 'build'], {
    cwd: root, encoding: 'utf8', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' }, timeout: 50_000,
  });
}
const html = () => readFileSync(join(root, 'dist/index.html'), 'utf8');
async function photo(width: number, name = 'chapel.jpg') {
  await sharp({ create: { width, height: Math.floor(width / 2), channels: 3, background: '#345' } }).toFile(join(photos, name));
}

describe('PhotoPlaceholder rendered by Astro', () => {
  it('renders placeholder copy without needing to invent final alt text', () => {
    const result = render({ placeholder: 'Chapel exterior photo pending' });
    expect(result.status, result.stderr).toBe(0);
    expect(html()).toContain('Chapel exterior photo pending');
    expect(html()).toContain('[[PHOTO: Approved chapel photo');
    expect(html()).not.toContain('<img');
  }, 60_000);

  it('leaves optional media out of the layout but still requires alt text for a real image', async () => {
    const before = render({ fallback: 'omit' });
    expect(before.status, before.stderr).toBe(0);
    expect(html()).not.toContain('<figure');
    await photo(320);
    const missingAlt = render({ fallback: 'omit' });
    expect(missingAlt.status).toBe(1);
    expect(missingAlt.stderr).toMatch(/meaningful alt/i);
    const approved = render({ fallback: 'omit', alt: description });
    expect(approved.status, approved.stderr).toBe(0);
    expect(html()).toContain(`alt="${description}"`);
  }, 60_000);

  it.each(['', 'Placeholder: photo of the chapel', '[[TODO: describe photo]]', 'chapel.jpg'])('refuses placeholder alt %j when the photo exists', async (alt) => {
    await photo(100);
    const result = render({ alt });
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/meaningful alt/i);
  }, 60_000);

  it('replaces a placeholder with Picture using the supplied reviewed slug alt text', async () => {
    await photo(500);
    writeFileSync(join(photos, 'chapel.alt.txt'), description + '\n');
    const result = render({});
    expect(result.status, result.stderr).toBe(0);
    expect(html()).toMatch(/<picture\b/);
    expect(html()).toContain(`alt="${description}"`);
    expect(html()).not.toContain('[[PHOTO:');
  }, 60_000);

  it('refuses ambiguous slugs with differently formatted files', async () => {
    await photo(100);
    await photo(100, 'chapel.png');
    const result = render({ alt: description });
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/ambiguous.*chapel/i);
  }, 60_000);

  it('outputs sized AVIF, WebP and fallback candidates without publishing camera-width derivatives', async () => {
    await photo(1800);
    const result = render({ alt: description });
    expect(result.status, result.stderr).toBe(0);
    const tags = [...html().matchAll(/<(source|img)\b[^>]+>/g)].map(([tag]) => tag);
    expect(tags).toHaveLength(3);
    expect(tags[0]).toContain('type="image/avif"');
    expect(tags[1]).toContain('type="image/webp"');
    expect(tags[2]).toContain(`alt="${description}"`);
    expect(tags[2]).toContain('width="1600"');
    expect(tags[2]).toContain('height="800"');
    for (const tag of tags) {
      expect(tag).toContain('sizes=');
      const srcset = tag.match(/srcset="([^"]+)"/)?.[1] ?? '';
      const widths = [...srcset.matchAll(/\s(\d+)w/g)].map(([, width]) => Number(width));
      expect(widths).toEqual([320, 480, 640, 960, 1280, 1600]);
    }
  }, 60_000);

  it('never upscales a small original to the smallest preset', async () => {
    await photo(120);
    const result = render({ alt: description });
    expect(result.status, result.stderr).toBe(0);
    expect(html()).toContain('width="120"');
    expect(html()).not.toMatch(/\b320w\b/);
  }, 60_000);
});
